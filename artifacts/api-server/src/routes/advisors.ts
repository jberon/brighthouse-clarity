import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateClientExplanationBody,
  CreateClientExplanationResponse,
  GetAdvisorClientResponse,
  GetAdvisorDashboardResponse,
  ListAdvisorClientsResponse,
  ShareClientExplanationBody,
  ShareClientExplanationResponse,
} from "@workspace/api-zod";
import {
  aiAuditEntriesTable,
  auditEventsTable,
  comprehensionRecordsTable,
  conversationsTable,
  db,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
  sharedExplainersTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import {
  buildAdvisorDashboard,
  buildClientDetail,
  buildClientExplanation,
  listClients,
  type AdvisorLiveState,
} from "../lib/clarity/advisor";
import { summarizeSharedExplainers } from "../lib/clarity/customer";
import { ADVISOR, ADVISOR_ID, CUSTOMER_ID } from "../lib/clarity/world";

const router: IRouter = Router();

// Exported so the advisor-signals test exercises the exact same state
// assembly the routes use — no parallel query logic to drift.
export async function advisorLiveState(ownerId: string): Promise<AdvisorLiveState> {
  const [requests, scenarios, conversations, handoffs, events, comprehension, sharedExplainers] = await Promise.all([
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
    db
      .select()
      .from(sharedExplainersTable)
      .where(and(eq(sharedExplainersTable.ownerId, ownerId), eq(sharedExplainersTable.customerId, CUSTOMER_ID)))
      .orderBy(desc(sharedExplainersTable.sharedAt)),
  ]);
  return { requests, scenarios, conversations, handoffs, events, comprehension, sharedExplainers };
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

router.post(
  "/advisors/:advisorId/clients/:customerId/explanations/share",
  async (req, res) => {
    const ownerId = requireOwner(req, res);
    if (!ownerId) return;
    // This route WRITES rows keyed by the path identities; unlike the
    // read-only advisor routes, unknown ids must be rejected or they'd
    // create orphaned explainers no view ever surfaces.
    if (req.params.advisorId !== ADVISOR_ID || req.params.customerId !== CUSTOMER_ID) {
      res.status(404).json({ error: "Unknown advisor or customer" });
      return;
    }
    const body = ShareClientExplanationBody.parse(req.body);
    // Regenerate deterministically server-side: the browser only names the
    // topic, so what lands in the client's view is exactly what the generator
    // produces — disclosures and citations can't be stripped in transit.
    const explanation = buildClientExplanation(body.topic, body.audienceNote);
    const [row] = await db
      .insert(sharedExplainersTable)
      .values({
        id: `${ownerId}-shx-${Date.now()}`,
        ownerId,
        advisorId: req.params.advisorId,
        customerId: req.params.customerId,
        topic: explanation.topic,
        title: explanation.shareableTitle,
        body: explanation.onePageSummary,
        preparedBy: explanation.preparedBy,
        disclosures: explanation.disclosures,
        sources: explanation.sources,
      })
      .returning();
    // The share is a governance-relevant action: it lands in the
    // tamper-evident audit log, not just the AI answer audit.
    await db.insert(auditEventsTable).values({
      ownerId,
      timestamp: new Date(),
      actor: ADVISOR.name,
      role: "advisor",
      action: "Explainer shared with client",
      target: `customer:${req.params.customerId}`,
      detail: `Shared "${explanation.shareableTitle}" (topic: ${explanation.topic}) after explicit review. Required disclosures and source citations attached; the client's first open will be recorded as a read receipt.`,
      channel: "advisor-portal",
    });
    res.status(201).json(ShareClientExplanationResponse.parse(summarizeSharedExplainers([row])[0]));
  },
);

export default router;
