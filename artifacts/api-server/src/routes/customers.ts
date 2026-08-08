import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  GetContractStoryResponse,
  GetDocumentResponse,
  GetProfileResponse,
  GetStatementExplanationResponse,
  GetTodaySummaryResponse,
  GetTransitionCenterResponse,
  ListDocumentsResponse,
  ListStatementsResponse,
  UpdateConsentBody,
  UpdateConsentResponse,
} from "@workspace/api-zod";
import {
  auditEventsTable,
  consentsTable,
  db,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import { requireOwner } from "../lib/owner";
import {
  buildContractStory,
  buildProfile,
  buildStatementExplanation,
  buildTodaySummary,
  buildTransitionCenter,
} from "../lib/clarity/customer";
import { CUSTOMER_ID, DOCUMENTS, STATEMENTS } from "../lib/clarity/world";

const router: IRouter = Router();

const SYNTHETIC_DOC_LABEL =
  "Synthetic document created for this independent concept demonstration. Not an actual Brighthouse Financial document.";

function withSyntheticLabel<T extends object>(doc: T): T & { syntheticLabel: string } {
  return { ...doc, syntheticLabel: SYNTHETIC_DOC_LABEL };
}

async function liveState(ownerId: string, customerId: string) {
  const [requests, scenarios] = await Promise.all([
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
  ]);
  return { requests, scenarios };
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

router.get("/customers/:customerId/transition", (req, res) => {
  if (!requireOwner(req, res)) return;
  if (!knownCustomer(req.params.customerId)) {
    res.status(404).json({ error: "Unknown customer" });
    return;
  }
  res.json(GetTransitionCenterResponse.parse(buildTransitionCenter()));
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

router.patch("/customers/:customerId/consents", async (req, res) => {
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
