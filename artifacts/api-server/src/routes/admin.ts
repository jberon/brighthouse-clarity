import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  ListAccessRolesResponse,
  ListAiAuditEntriesResponse,
  ListAuditEventsResponse,
  ListProductRulesResponse,
} from "@workspace/api-zod";
import { aiAuditEntriesTable, auditEventsTable, db } from "@workspace/db";
import { requireOwner } from "../lib/owner";
import { ACCESS_ROLES, PRODUCT_RULES } from "../lib/clarity/world";

const router: IRouter = Router();

router.get("/admin/product-rules", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListProductRulesResponse.parse(PRODUCT_RULES));
});

router.get("/admin/ai-audit", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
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
      })),
    ),
  );
});

router.get("/admin/audit-log", async (req, res) => {
  const ownerId = requireOwner(req, res);
  if (!ownerId) return;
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
      })),
    ),
  );
});

router.get("/admin/access", (req, res) => {
  if (!requireOwner(req, res)) return;
  res.json(ListAccessRolesResponse.parse(ACCESS_ROLES));
});

export default router;
