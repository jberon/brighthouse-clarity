import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateClientExplanationBody,
  CreateClientExplanationResponse,
  GetAdvisorClientResponse,
  GetAdvisorDashboardResponse,
  ListAdvisorClientsResponse,
} from "@workspace/api-zod";
import {
  aiAuditEntriesTable,
  comprehensionRecordsTable,
  conversationsTable,
  db,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import {
  buildAdvisorDashboard,
  buildClientDetail,
  buildClientExplanation,
  listClients,
  type AdvisorLiveState,
} from "../lib/clarity/advisor";
import { CUSTOMER_ID } from "../lib/clarity/world";

const router: IRouter = Router();

async function advisorLiveState(ownerId: string): Promise<AdvisorLiveState> {
  const [requests, scenarios, conversations, handoffs, events, comprehension] = await Promise.all([
    db
      .select()
      .from(serviceRequestsTable)
      .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(serviceRequestsTable.createdAt)),
    db
      .select()
      .from(scenariosTable)
      .where(and(eq(scenariosTable.ownerId, ownerId), eq(scenariosTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(scenariosTable.createdAt)),
    db
      .select()
      .from(conversationsTable)
      .where(and(eq(conversationsTable.ownerId, ownerId), eq(conversationsTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(conversationsTable.createdAt)),
    db
      .select()
      .from(handoffsTable)
      .where(and(eq(handoffsTable.ownerId, ownerId), eq(handoffsTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(handoffsTable.createdAt)),
    db
      .select()
      .from(interactionEventsTable)
      .where(and(eq(interactionEventsTable.ownerId, ownerId), eq(interactionEventsTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(interactionEventsTable.createdAt))
      .limit(60),
    db
      .select()
      .from(comprehensionRecordsTable)
      .where(and(eq(comprehensionRecordsTable.ownerId, ownerId), eq(comprehensionRecordsTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(comprehensionRecordsTable.createdAt))
      .limit(20),
  ]);
  return { requests, scenarios, conversations, handoffs, events, comprehension };
}

router.get("/advisors/:advisorId/dashboard", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const state = await advisorLiveState(ownerId);
  res.json(GetAdvisorDashboardResponse.parse(buildAdvisorDashboard(state)));
});

router.get("/advisors/:advisorId/clients", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const state = await advisorLiveState(ownerId);
  res.json(ListAdvisorClientsResponse.parse(listClients(state)));
});

router.get("/advisors/:advisorId/clients/:customerId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const state = await advisorLiveState(ownerId);
  const detail = buildClientDetail(req.params.customerId, state);
  if (!detail) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(GetAdvisorClientResponse.parse(detail));
});

router.post(
  "/advisors/:advisorId/clients/:customerId/explanations",
  async (req, res) => {
    const ownerId = requireOwner(req, res);
    if (!ownerId) return;
    const body = CreateClientExplanationBody.parse(req.body);
    const explanation = buildClientExplanation(body.topic, body.audienceNote);
    await db.insert(aiAuditEntriesTable).values({
      ownerId,
      timestamp: new Date(),
      question: `Advisor explanation draft: ${body.topic}`,
      answerSummary:
        explanation.plainExplanation.length > 180
          ? `${explanation.plainExplanation.slice(0, 177)}...`
          : explanation.plainExplanation,
      citations: explanation.sources,
      confidence: "Draft — requires advisor review before sending",
      passedValidation: true,
      validationNotes: [
        "Deterministic template grounded in cited contract sections",
        "Educational framing enforced; required disclosures attached",
        "Nothing is sent to the client without advisor approval",
      ],
      flagged: false,
      model: "curated-template-v1 (no generative model)",
    });
    res.status(201).json(CreateClientExplanationResponse.parse(explanation));
  },
);

export default router;
