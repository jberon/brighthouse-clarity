import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  GetContractStoryResponse,
  GetDocumentResponse,
  GetProfileResponse,
  GetSharedExplainerResponse,
  GetStatementExplanationResponse,
  GetTodaySummaryResponse,
  GetTransitionCenterResponse,
  ListDocumentsResponse,
  ListSharedExplainersResponse,
  ListStatementsResponse,
  UpdateConsentBody,
  UpdateConsentResponse,
} from "@workspace/api-zod";
import {
  auditEventsTable,
  consentsTable,
  db,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
  sharedExplainersTable,
  transitionUpdatesTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import {
  buildContractStory,
  buildProfile,
  buildStatementExplanation,
  buildTodaySummary,
  buildTransitionCenter,
  summarizeSharedExplainers,
} from "../lib/clarity/customer";
import { CUSTOMER_ID, DOCUMENTS, STATEMENTS, longDate } from "../lib/clarity/world";

const router: IRouter = Router();

const SYNTHETIC_DOC_LABEL =
  "Synthetic document created for this independent concept demonstration. Not an actual Brighthouse Financial document.";

function withSyntheticLabel<T extends object>(doc: T): T & { syntheticLabel: string } {
  return { ...doc, syntheticLabel: SYNTHETIC_DOC_LABEL };
}

export async function customerLiveState(ownerId: string, customerId: string) {
  return liveState(ownerId, customerId);
}

async function liveState(ownerId: string, customerId: string) {
  const [requests, scenarios, sharedExplainers, transitionUpdates] = await Promise.all([
    db
      .select()
      .from(serviceRequestsTable)
      .where(and(eq(serviceRequestsTable.ownerId, ownerId), eq(serviceRequestsTable.customerId, customerId)))
      .orderBy(desc(serviceRequestsTable.createdAt)),
    db
      .select()
      .from(scenariosTable)
      .where(and(eq(scenariosTable.ownerId, ownerId), eq(scenariosTable.customerId, customerId)))
      .orderBy(desc(scenariosTable.createdAt)),
    db
      .select()
      .from(sharedExplainersTable)
      .where(and(eq(sharedExplainersTable.ownerId, ownerId), eq(sharedExplainersTable.customerId, customerId)))
      .orderBy(desc(sharedExplainersTable.sharedAt)),
    // Per-owner, not per-customer: transition updates address every customer
    // in this owner's world.
    db
      .select()
      .from(transitionUpdatesTable)
      .where(eq(transitionUpdatesTable.ownerId, ownerId))
      .orderBy(desc(transitionUpdatesTable.publishedAt)),
  ]);
  return { requests, scenarios, sharedExplainers, transitionUpdates };
}

function knownCustomer(customerId: string): boolean {
  return customerId === CUSTOMER_ID;
}

router.get("/customers/:customerId/today", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const state = await liveState(ownerId, customerId);
  res.json(GetTodaySummaryResponse.parse(buildTodaySummary(state)));
});

router.get("/customers/:customerId/transition", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  if (!knownCustomer(req.params.customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const updates = await db
    .select()
    .from(transitionUpdatesTable)
    .where(eq(transitionUpdatesTable.ownerId, ownerId))
    .orderBy(desc(transitionUpdatesTable.publishedAt));
  res.json(GetTransitionCenterResponse.parse(buildTransitionCenter(updates)));
});

router.get("/customers/:customerId/shared-explainers", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const rows = await db
    .select()
    .from(sharedExplainersTable)
    .where(and(eq(sharedExplainersTable.ownerId, ownerId), eq(sharedExplainersTable.customerId, customerId)))
    .orderBy(desc(sharedExplainersTable.sharedAt));
  res.json(ListSharedExplainersResponse.parse({ items: summarizeSharedExplainers(rows) }));
});

router.get("/customers/:customerId/shared-explainers/:explainerId", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId, explainerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  // Opening IS the read receipt: recorded server-side in the same statement
  // that fetches the content, so the signal can't be faked or skipped by the
  // client. First read is sticky; later opens only bump the counter.
  const [row] = await db
    .update(sharedExplainersTable)
    .set({
      readCount: sql`${sharedExplainersTable.readCount} + 1`,
      firstReadAt: sql`COALESCE(${sharedExplainersTable.firstReadAt}, now())`,
    })
    .where(
      and(
        eq(sharedExplainersTable.id, explainerId),
        eq(sharedExplainersTable.ownerId, ownerId),
        eq(sharedExplainersTable.customerId, customerId),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "Explainer not found" });
    return;
  }
  // Surfaces as "Read your explainer" on the advisor's live activity feed.
  // Only the FIRST read emits the event: readCount === 1 exactly when this
  // update set firstReadAt, so the advisor gets one closing-the-loop alert
  // rather than a new one per re-open.
  if (row.readCount === 1) {
    await db.insert(interactionEventsTable).values({
      ownerId,
      customerId,
      eventType: "explainer_opened",
      route: `/explainers/${row.id}`,
      metadata: { title: row.title, topic: row.topic },
    });
  }
  res.json(
    GetSharedExplainerResponse.parse({
      id: row.id,
      topic: row.topic,
      title: row.title,
      body: row.body,
      preparedBy: row.preparedBy,
      disclosures: row.disclosures,
      sources: row.sources,
      sharedAtLabel: longDate(row.sharedAt.toISOString().slice(0, 10)),
      syntheticLabel: SYNTHETIC_DOC_LABEL,
    }),
  );
});

router.get("/customers/:customerId/contract", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const state = await liveState(ownerId, customerId);
  res.json(GetContractStoryResponse.parse(buildContractStory(state)));
});

router.get("/customers/:customerId/statements", (req, res) => {
  if (!requireOwner(req, res)) return;
  if (!knownCustomer(req.params.customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  res.json(ListStatementsResponse.parse(STATEMENTS));
});

router.get("/customers/:customerId/statements/:statementId", (req, res) => {
  if (!requireOwner(req, res)) return;
  const explanation = buildStatementExplanation(req.params.statementId);
  if (!knownCustomer(req.params.customerId) || !explanation) {
    res.status(404).json({ error: "Statement not found" });
    return;
  }
  res.json(GetStatementExplanationResponse.parse(explanation));
});

router.get("/customers/:customerId/documents", (req, res) => {
  if (!requireOwner(req, res)) return;
  if (!knownCustomer(req.params.customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  res.json(ListDocumentsResponse.parse(DOCUMENTS.map(withSyntheticLabel)));
});

router.get("/documents/:documentId", (req, res) => {
  if (!requireOwner(req, res)) return;
  const doc = DOCUMENTS.find((d) => d.id === req.params.documentId);
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.json(GetDocumentResponse.parse(withSyntheticLabel(doc)));
});

router.get("/customers/:customerId/profile", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const [state, consents] = await Promise.all([
    liveState(ownerId, customerId),
    db
      .select()
      .from(consentsTable)
      .where(and(eq(consentsTable.ownerId, ownerId), eq(consentsTable.customerId, customerId))),
  ]);
  res.json(GetProfileResponse.parse(buildProfile(state, consents)));
});

// POST (not PATCH) — must match the generated api-client, which both web and
// mobile consume; the OpenAPI spec declares this operation as POST.
router.post("/customers/:customerId/consents", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { customerId } = req.params;
  if (!knownCustomer(customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  const body = UpdateConsentBody.parse(req.body);
  const rowId = `${ownerId}:${body.consentId}`;
  const [updated] = await db
    .update(consentsTable)
    .set({ granted: body.granted, updatedAt: new Date() })
    .where(eq(consentsTable.id, rowId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Unknown consent" });
    return;
  }
  await db.insert(auditEventsTable).values({
    ownerId,
    timestamp: new Date(),
    actor: "Linda Walker",
    role: "customer",
    action: body.granted ? "Granted consent" : "Withdrew consent",
    target: updated.label,
    detail: `Preference "${updated.label}" set to ${body.granted ? "on" : "off"} from the profile screen.`,
    channel: "digital",
  });
  res.json(
    UpdateConsentResponse.parse({
      id: updated.consentId,
      label: updated.label,
      description: updated.description,
      granted: updated.granted,
      updatedAt: updated.updatedAt.toISOString(),
    }),
  );
});

export default router;
