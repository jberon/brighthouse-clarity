import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  CreateClientExplanationBody,
  CreateClientExplanationResponse,
  GetAdvisorClientResponse,
  GetAdvisorDashboardResponse,
  ListAdvisorClientsResponse,
} from "@workspace/api-zod";
import {
  aiAuditEntriesTable,
  conversationsTable,
  db,
  handoffsTable,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import {
  buildAdvisorDashboard,
  buildClientDetail,
  buildClientExplanation,
  listClients,
  type AdvisorLiveState,
} from "../lib/clarity/advisor";
import { CUSTOMER_ID } from "../lib/clarity/world";

const router: IRouter = Router();

async function advisorLiveState(): Promise<AdvisorLiveState> {
  const [requests, scenarios, conversations, handoffs] = await Promise.all([
    db
      .select()
      .from(serviceRequestsTable)
      .where(eq(serviceRequestsTable.customerId, CUSTOMER_ID))
      .orderBy(desc(serviceRequestsTable.createdAt)),
    db
      .select()
      .from(scenariosTable)
      .where(eq(scenariosTable.customerId, CUSTOMER_ID))
      .orderBy(desc(scenariosTable.createdAt)),
    db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.customerId, CUSTOMER_ID))
      .orderBy(desc(conversationsTable.createdAt)),
    db
      .select()
      .from(handoffsTable)
      .where(eq(handoffsTable.customerId, CUSTOMER_ID))
      .orderBy(desc(handoffsTable.createdAt)),
  ]);
  return { requests, scenarios, conversations, handoffs };
}

router.get("/advisors/:advisorId/dashboard", async (_req, res) => {
  const state = await advisorLiveState();
  res.json(GetAdvisorDashboardResponse.parse(buildAdvisorDashboard(state)));
});

router.get("/advisors/:advisorId/clients", async (_req, res) => {
  const state = await advisorLiveState();
  res.json(ListAdvisorClientsResponse.parse(listClients(state)));
});

router.get("/advisors/:advisorId/clients/:customerId", async (req, res) => {
  const state = await advisorLiveState();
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
    const body = CreateClientExplanationBody.parse(req.body);
    const explanation = buildClientExplanation(body.topic, body.audienceNote);
    await db.insert(aiAuditEntriesTable).values({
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
