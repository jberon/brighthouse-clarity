import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  GetModelRiskReportResponse,
  ListAccessRolesResponse,
  ListAccessUsersResponse,
  SetAccessUserRoleBody,
  SetAccessUserRoleResponse,
  ListAiAuditEntriesResponse,
  ListAuditEventsResponse,
  ListContentReviewsResponse,
  ListProductRulesResponse,
  ListTransitionUpdatesResponse,
  PublishTransitionUpdateBody,
  PublishTransitionUpdateResponse,
  RestoreEvidenceTamperResponse,
  SimulateEvidenceTamperResponse,
  VerifyEvidenceChainsResponse,
} from "@workspace/api-zod";
import { aiAuditEntriesTable, auditEventsTable, db, transitionUpdatesTable, usersTable } from "@workspace/db";
import type { TransitionUpdateRow, User } from "@workspace/db";
import { lookupRole, requirePresenter } from "../lib/presenter";
import { ACCESS_ROLES, PRODUCT_RULES, longDate, todayIso } from "../lib/clarity/world";
import { reviewEducationalCopy } from "../lib/clarity/copyGuard";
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

router.get("/admin/product-rules", async (req, res) => {
  if (!(await requirePresenter(req, res))) return;
  res.json(ListProductRulesResponse.parse(PRODUCT_RULES));
});

function toTransitionUpdate(row: TransitionUpdateRow) {
  return {
    id: row.id,
    dateLabel: row.dateLabel,
    title: row.title,
    detail: row.detail,
    tone: row.tone as "positive" | "neutral" | "caution",
    publishedBy: row.publishedBy,
    publishedAt: row.publishedAt.toISOString(),
  };
}

router.get("/admin/transition-updates", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const rows = await db
    .select()
    .from(transitionUpdatesTable)
    .where(eq(transitionUpdatesTable.ownerId, ownerId))
    .orderBy(desc(transitionUpdatesTable.publishedAt));
  res.json(ListTransitionUpdatesResponse.parse({ items: rows.map(toTransitionUpdate) }));
});

router.post("/admin/transition-updates", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const body = PublishTransitionUpdateBody.parse(req.body);
  // The publish gate, not a suggestion: advice or pressure language stops the
  // update here, with the exact phrase and reason echoed back to the author.
  const issues = reviewEducationalCopy({ title: body.title, detail: body.detail });
  if (issues.length > 0) {
    res.status(422).json({
      error:
        "Educational-copy review found language that reads as advice or pressure. Nothing was published.",
      issues,
    });
    return;
  }
  const [row] = await db
    .insert(transitionUpdatesTable)
    .values({
      id: `${ownerId}-tru-${Date.now()}`,
      ownerId,
      // Stamped from the frozen world clock so the feed reads coherently.
      dateLabel: longDate(todayIso()),
      title: body.title,
      detail: body.detail,
      tone: body.tone,
      publishedBy: "Demo presenter",
    })
    .returning();
  await db.insert(auditEventsTable).values({
    ownerId,
    timestamp: new Date(),
    actor: "Demo presenter",
    role: "admin",
    action: "Transition update published",
    target: "Customer transition center",
    detail: `Published "${body.title}" to the change feed and Today page after automated educational-copy review (no advice language, no urgency pressure).`,
    channel: "admin-console",
  });
  res.status(201).json(PublishTransitionUpdateResponse.parse(toTransitionUpdate(row)));
});

router.get("/admin/ai-audit", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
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
  const ownerId = await requirePresenter(req, res);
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
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const { rows } = await sealAiAuditChain(ownerId);
  res
    .type("text/csv")
    .setHeader("Content-Disposition", 'attachment; filename="clarity-ai-audit-trail.csv"')
    .send(aiAuditCsv(rows));
});

router.get("/admin/audit-log/export", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const { rows } = await sealAuditLogChain(ownerId);
  res
    .type("text/csv")
    .setHeader("Content-Disposition", 'attachment; filename="clarity-audit-log.csv"')
    .send(auditLogCsv(rows));
});

router.get("/admin/evidence/pack", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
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
  const ownerId = await requirePresenter(req, res);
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
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const wasActive = await isTamperDemoActive(ownerId);
  const tampered = await simulateTamper(ownerId);
  // Every governance action lands in the change log — including deliberately
  // breaking the demo chain. Guard on wasActive so an idempotent re-click
  // doesn't write a duplicate entry.
  if (tampered && !wasActive) {
    await db.insert(auditEventsTable).values({
      ownerId,
      timestamp: new Date(),
      actor: "Demo presenter",
      role: "admin",
      action: "Tamper simulation started",
      target: "AI answer audit trail",
      detail:
        "Deliberately edited one sealed AI-audit entry in place — in this synthetic world only — to demonstrate that re-verification detects a broken hash chain.",
      channel: "admin-console",
    });
  }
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
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  const wasActive = await isTamperDemoActive(ownerId);
  await restoreTamper(ownerId);
  // Only log a restore that actually undid an active tamper simulation.
  if (wasActive) {
    await db.insert(auditEventsTable).values({
      ownerId,
      timestamp: new Date(),
      actor: "Demo presenter",
      role: "admin",
      action: "Tamper simulation restored",
      target: "AI answer audit trail",
      detail:
        "Restored the edited entry to its sealed content. Re-verification recomputes the original hashes and the chain verifies end to end again.",
      channel: "admin-console",
    });
  }
  res.json(
    RestoreEvidenceTamperResponse.parse({
      ok: true,
      active: false,
      message: "The edited entry was restored to its sealed content. Re-verification recomputes the original hashes and the chain verifies again.",
    }),
  );
});

router.get("/admin/content-reviews", async (req, res) => {
  if (!(await requirePresenter(req, res))) return;
  res.json(ListContentReviewsResponse.parse(listContentReviews()));
});

router.get("/admin/model-risk", async (req, res) => {
  if (!(await requirePresenter(req, res))) return;
  res.json(GetModelRiskReportResponse.parse(MODEL_RISK_REPORT));
});

router.get("/admin/access", async (req, res) => {
  if (!(await requirePresenter(req, res))) return;
  res.json(ListAccessRolesResponse.parse(ACCESS_ROLES));
});

function accessUserName(u: User): string {
  const full = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
  return full || u.email || u.id;
}

function toAccessUser(u: User, actingUserId: string) {
  return {
    id: u.id,
    email: u.email ?? null,
    name: accessUserName(u),
    role: u.role === "presenter" ? ("presenter" as const) : ("viewer" as const),
    createdAt: u.createdAt.toISOString(),
    isSelf: u.id === actingUserId,
  };
}

router.get("/admin/access/users", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  // The open demo lets every visitor through requirePresenter, but the users
  // table is shared, so only a real presenter may see other accounts.
  const rows =
    (await lookupRole(ownerId)) === "presenter"
      ? await db.select().from(usersTable).orderBy(desc(usersTable.createdAt))
      : await db.select().from(usersTable).where(eq(usersTable.id, ownerId));
  res.json(
    ListAccessUsersResponse.parse({ items: rows.map((u) => toAccessUser(u, ownerId)) }),
  );
});

router.post("/admin/access/users/:userId/role", async (req, res) => {
  const ownerId = await requirePresenter(req, res);
  if (!ownerId) return;
  if ((await lookupRole(ownerId)) !== "presenter") {
    res.status(403).json({
      error:
        "Changing account roles needs the presenter role on your own account. The open demo doesn't grant it.",
    });
    return;
  }
  const { role } = SetAccessUserRoleBody.parse(req.body);
  const userId = req.params.userId;
  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!target) {
    res.status(404).json({ error: "No user account with that id." });
    return;
  }
  if (userId === ownerId && role !== "presenter") {
    res.status(409).json({
      error:
        "You can't revoke your own presenter role — ask another presenter to do it, so the console is never left without a presenter by accident.",
    });
    return;
  }
  const [updated] = await db
    .update(usersTable)
    .set({ role })
    .where(eq(usersTable.id, userId))
    .returning();
  const [actor] = await db.select().from(usersTable).where(eq(usersTable.id, ownerId));
  const actorName = actor ? accessUserName(actor) : "Demo presenter";
  const targetName = accessUserName(updated);
  await db.insert(auditEventsTable).values({
    ownerId,
    timestamp: new Date(),
    actor: actorName,
    role: "admin",
    action: role === "presenter" ? "Presenter role granted" : "Presenter role revoked",
    target: `User account ${targetName}`,
    detail:
      role === "presenter"
        ? `Granted the presenter role to ${targetName}${updated.email ? ` (${updated.email})` : ""}. The governance console unlocks on their next request — roles are checked fresh on every call.`
        : `Revoked the presenter role from ${targetName}${updated.email ? ` (${updated.email})` : ""}. Their access to the governance console ends on their next request.`,
    channel: "admin-console",
  });
  res.json(SetAccessUserRoleResponse.parse(toAccessUser(updated, ownerId)));
});

export default router;
