import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  GetModelRiskReportResponse,
  ListAccessRolesResponse,
  ListAiAuditEntriesResponse,
  ListAuditEventsResponse,
  ListContentReviewsResponse,
  ListProductRulesResponse,
  RestoreEvidenceTamperResponse,
  SimulateEvidenceTamperResponse,
  VerifyEvidenceChainsResponse,
} from "@workspace/api-zod";
import { aiAuditEntriesTable, auditEventsTable, db } from "@workspace/db";
import { requireOwner } from "../lib/owner";
import { ACCESS_ROLES, PRODUCT_RULES } from "../lib/clarity/world";
import {
  aiAuditCsv,
  auditLogCsv,
  isTamperDemoActive,
  restoreTamper,
  sealAiAuditChain,
  sealAuditLogChain,
  simulateTamper,
} from "../lib/clarity/evidence";
import { listContentReviews } from "../lib/clarity/contentReview";
import { MODEL_RISK_REPORT } from "../lib/clarity/modelRisk";
import { buildEvidencePackEntries } from "../lib/clarity/evidencePack";
import { buildZip } from "../lib/zip";

const router: IRouter = Router();

router.get("/admin/product-rules", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListProductRulesResponse.parse(PRODUCT_RULES));
});

router.get("/admin/ai-audit", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  await sealAiAuditChain(ownerId);
  const rows = await db
    .select()
    .from(aiAuditEntriesTable)
    .where(eq(aiAuditEntriesTable.ownerId, ownerId))
    .orderBy(desc(aiAuditEntriesTable.timestamp))
    .limit(100);
  res.json(
    ListAiAuditEntriesResponse.parse(
      rows.map((r) => ({
        id: String(r.id),
        timestamp: r.timestamp.toISOString(),
        question: r.question,
        answerSummary: r.answerSummary,
        citations: r.citations ?? [],
        confidence: r.confidence,
        passedValidation: r.passedValidation,
        validationNotes: r.validationNotes ?? [],
        flagged: r.flagged,
        model: r.model,
        entryHash: r.entryHash ?? null,
      })),
    ),
  );
});

router.get("/admin/audit-log", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  await sealAuditLogChain(ownerId);
  const rows = await db
    .select()
    .from(auditEventsTable)
    .where(eq(auditEventsTable.ownerId, ownerId))
    .orderBy(desc(auditEventsTable.timestamp))
    .limit(200);
  res.json(
    ListAuditEventsResponse.parse(
      rows.map((r) => ({
        id: String(r.id),
        timestamp: r.timestamp.toISOString(),
        actor: r.actor,
        role: r.role,
        action: r.action,
        target: r.target,
        detail: r.detail,
        channel: r.channel,
        entryHash: r.entryHash ?? null,
      })),
    ),
  );
});

router.get("/admin/ai-audit/export", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { rows } = await sealAiAuditChain(ownerId);
  res
    .type("text/csv")
    .setHeader("Content-Disposition", 'attachment; filename="clarity-ai-audit-trail.csv"')
    .send(aiAuditCsv(rows));
});

router.get("/admin/audit-log/export", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const { rows } = await sealAuditLogChain(ownerId);
  res
    .type("text/csv")
    .setHeader("Content-Disposition", 'attachment; filename="clarity-audit-log.csv"')
    .send(auditLogCsv(rows));
});

router.get("/admin/evidence/pack", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const [ai, log] = await Promise.all([sealAiAuditChain(ownerId), sealAuditLogChain(ownerId)]);
  const verifiedAt = new Date().toISOString();
  const zip = buildZip(
    buildEvidencePackEntries({
      aiCsv: aiAuditCsv(ai.rows),
      logCsv: auditLogCsv(log.rows),
      aiStatus: ai.status,
      logStatus: log.status,
      verifiedAt,
    }),
  );
  res
    .type("application/zip")
    .setHeader("Content-Disposition", 'attachment; filename="clarity-evidence-pack.zip"')
    .send(zip);
});

router.get("/admin/evidence/verify", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const [ai, log, tamperDemoActive] = await Promise.all([
    sealAiAuditChain(ownerId),
    sealAuditLogChain(ownerId),
    isTamperDemoActive(ownerId),
  ]);
  res.json(
    VerifyEvidenceChainsResponse.parse({
      verifiedAt: new Date().toISOString(),
      tamperDemoActive,
      method:
        "Each entry's SHA-256 hash covers its canonical content plus the previous entry's hash. Any edit or deletion of a sealed entry breaks every hash after it.",
      aiAudit: ai.status,
      auditLog: log.status,
      disclaimer:
        "Synthetic demonstration of a tamper-evidence control — not a claim of regulatory compliance.",
    }),
  );
});

router.post("/admin/evidence/tamper", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  const tampered = await simulateTamper(ownerId);
  res.json(
    SimulateEvidenceTamperResponse.parse({
      ok: tampered,
      active: tampered,
      message: tampered
        ? "One sealed AI-audit entry in your synthetic world was edited in place. Re-verification now recomputes the hashes and flags the chain as broken."
        : "No sealed entries found to tamper with — open the AI answer audit tab first so entries get sealed.",
    }),
  );
});

router.post("/admin/evidence/restore", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
  await restoreTamper(ownerId);
  res.json(
    RestoreEvidenceTamperResponse.parse({
      ok: true,
      active: false,
      message: "The edited entry was restored to its sealed content. Re-verification recomputes the original hashes and the chain verifies again.",
    }),
  );
});

router.get("/admin/content-reviews", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListContentReviewsResponse.parse(listContentReviews()));
});

router.get("/admin/model-risk", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(GetModelRiskReportResponse.parse(MODEL_RISK_REPORT));
});

router.get("/admin/access", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListAccessRolesResponse.parse(ACCESS_ROLES));
});

export default router;
