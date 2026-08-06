import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import {
  ListAccessRolesResponse,
  ListAiAuditEntriesResponse,
  ListAuditEventsResponse,
  ListProductRulesResponse,
} from "@workspace/api-zod";
import { aiAuditEntriesTable, auditEventsTable, db } from "@workspace/db";
import { ACCESS_ROLES, PRODUCT_RULES } from "../lib/clarity/world";

const router: IRouter = Router();

router.get("/admin/product-rules", (_req, res) => {
  res.json(ListProductRulesResponse.parse(PRODUCT_RULES));
});

router.get("/admin/ai-audit", async (_req, res) => {
  const rows = await db
    .select()
    .from(aiAuditEntriesTable)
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

router.get("/admin/audit-log", async (_req, res) => {
  const rows = await db
    .select()
    .from(auditEventsTable)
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

router.get("/admin/access", (_req, res) => {
  res.json(ListAccessRolesResponse.parse(ACCESS_ROLES));
});

export default router;
