/**
 * Integration test for the tamper-evident audit hash chains with
 * externally anchored (App Storage) chain heads.
 *
 * The "attacker" in every scenario is a database writer: they can edit or
 * delete audit rows and row hashes, but cannot touch the anchor bucket.
 *
 * Scenarios:
 *   1. Happy path: seal → verify intact, anchor created
 *   2. In-place edit of a sealed entry             → broken (then revert → intact)
 *   3. Deletion of the chain tail                  → broken
 *   4. Wholesale rewrite (delete all rows + hashes, insert plausible
 *      replacement history) — the DB-side "delete the checkpoint too"
 *      attack; the external anchor survives         → broken
 *   5. Anchor never advances while a chain is broken
 *   6. Epoch transition (demo-reset path) is recorded, and the new epoch
 *      seals cleanly afterwards
 *   7. Tamper demo helpers (the presenter-facing one-click controls):
 *      simulateTamper flips the AI-audit chain to broken with a firstBreakAt,
 *      is idempotent, restoreTamper returns the chain to verified, and a
 *      demo reset clears an active tamper
 *
 * Run: pnpm --filter @workspace/api-server run test:evidence
 */
import { eq, sql } from "drizzle-orm";
import {
  db,
  aiAuditEntriesTable,
  auditEventsTable,
  comprehensionRecordsTable,
  consentsTable,
  conversationsTable,
  handoffsTable,
  interactionEventsTable,
  scenariosTable,
  serviceRequestsTable,
} from "@workspace/db";
import {
  sealAuditLogChain,
  sealAiAuditChain,
  advanceEvidenceEpochs,
  simulateTamper,
  restoreTamper,
  isTamperDemoActive,
  TAMPER_DEMO_MARKER,
} from "../lib/clarity/evidence";
import { resetDemo } from "../lib/clarity/seed";
import { readAnchor, deleteAnchor } from "../lib/clarity/anchorStore";

const OWNER = `evidence-test-${Date.now()}`;
const CHAIN = "audit_log";
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function event(n: number) {
  return {
    ownerId: OWNER,
    timestamp: new Date(Date.UTC(2026, 7, 1, 10, n)),
    actor: `Actor ${n}`,
    role: "system",
    action: `Test action ${n}`,
    target: `target-${n}`,
    detail: `detail ${n}`,
    channel: "test",
  };
}

async function cleanup() {
  // The tamper-demo section runs a real demo reset for the test owner, which
  // reseeds a full synthetic world — remove everything it can leave behind.
  await db.delete(interactionEventsTable).where(eq(interactionEventsTable.ownerId, OWNER));
  await db.delete(comprehensionRecordsTable).where(eq(comprehensionRecordsTable.ownerId, OWNER));
  await db.delete(handoffsTable).where(eq(handoffsTable.ownerId, OWNER));
  await db.delete(conversationsTable).where(eq(conversationsTable.ownerId, OWNER));
  await db.delete(scenariosTable).where(eq(scenariosTable.ownerId, OWNER));
  await db.delete(serviceRequestsTable).where(eq(serviceRequestsTable.ownerId, OWNER));
  await db.delete(consentsTable).where(eq(consentsTable.ownerId, OWNER));
  await db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, OWNER));
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await deleteAnchor(OWNER, CHAIN);
  await deleteAnchor(OWNER, "ai_audit");
}

function aiEntry(n: number) {
  return {
    ownerId: OWNER,
    timestamp: new Date(Date.UTC(2026, 7, 1, 11, n)),
    question: `Test question ${n}`,
    answerSummary: `Test answer summary ${n}`,
    citations: [],
    confidence: "high",
    passedValidation: true,
    validationNotes: [],
    flagged: false,
    model: "test-model",
  };
}

async function markerCount(): Promise<number> {
  const rows = await db
    .select({ id: aiAuditEntriesTable.id })
    .from(aiAuditEntriesTable)
    .where(
      sql`${aiAuditEntriesTable.ownerId} = ${OWNER} AND ${aiAuditEntriesTable.answerSummary} LIKE ${`%${TAMPER_DEMO_MARKER}%`}`,
    );
  return rows.length;
}

async function main() {
  await cleanup();
  await db.insert(auditEventsTable).values([event(1), event(2), event(3)]);

  // 1. Happy path: seal + verify, anchor created outside the DB
  let r = await sealAuditLogChain(OWNER);
  check("sealed chain verifies intact", r.status.chainIntact && r.status.entries === 3);
  let anchor = await readAnchor(OWNER, CHAIN);
  check("external anchor created at head", anchor?.entries === 3 && anchor.headHash === r.status.headHash);
  const rows = r.rows;

  // 2. In-place edit
  await db
    .update(auditEventsTable)
    .set({ detail: "tampered detail" })
    .where(eq(auditEventsTable.id, rows[1]!.id));
  r = await sealAuditLogChain(OWNER);
  check("in-place edit detected", !r.status.chainIntact, JSON.stringify(r.status));
  await db
    .update(auditEventsTable)
    .set({ detail: "detail 2" })
    .where(eq(auditEventsTable.id, rows[1]!.id));
  r = await sealAuditLogChain(OWNER);
  check("chain intact again after revert", r.status.chainIntact, JSON.stringify(r.status));

  // 3. Tail deletion
  await db.delete(auditEventsTable).where(eq(auditEventsTable.id, rows[2]!.id));
  r = await sealAuditLogChain(OWNER);
  check(
    "tail deletion detected",
    !r.status.chainIntact && (r.status.issue ?? "").includes("truncated"),
    JSON.stringify(r.status),
  );

  // 4. Wholesale rewrite. The DB writer deletes ALL rows (including their
  // hashes — everything they control) and inserts a plausible replacement
  // history. There is no in-database checkpoint left to delete; the external
  // anchor still condemns the rewrite.
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await db.insert(auditEventsTable).values([event(7), event(8), event(9)]);
  r = await sealAuditLogChain(OWNER);
  check("chain rewrite detected despite full row/hash replacement", !r.status.chainIntact, JSON.stringify(r.status));

  // 5. Anchor must not have advanced while broken
  anchor = await readAnchor(OWNER, CHAIN);
  check(
    "anchor did not advance while broken",
    anchor?.entries === 3 && anchor.headHash !== r.status.headHash,
    JSON.stringify(anchor),
  );

  // 6. Legitimate epoch transition (the audited demo-reset path): recorded
  // in the anchor's epoch log, and the new epoch seals cleanly.
  await advanceEvidenceEpochs(OWNER, "test reset");
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await db.insert(auditEventsTable).values([event(11), event(12)]);
  r = await sealAuditLogChain(OWNER);
  anchor = await readAnchor(OWNER, CHAIN);
  check(
    "epoch transition recorded and new epoch seals cleanly",
    r.status.chainIntact && anchor?.epoch === 1 && anchor.epochLog.length === 1 && anchor.entries === 2,
    JSON.stringify({ status: r.status, anchor }),
  );

  // 7. Tamper demo helpers (presenter-facing one-click controls).
  await db.insert(aiAuditEntriesTable).values([aiEntry(1), aiEntry(2), aiEntry(3)]);
  let ai = await sealAiAuditChain(OWNER);
  check("AI audit chain seals intact before tamper demo", ai.status.chainIntact && ai.status.entries === 3);
  check("no tamper active initially", !(await isTamperDemoActive(OWNER)));

  let tampered = await simulateTamper(OWNER);
  ai = await sealAiAuditChain(OWNER);
  check(
    "simulateTamper flips chain to broken with firstBreakAt",
    tampered && !ai.status.chainIntact && ai.status.firstBreakAt !== null,
    JSON.stringify(ai.status),
  );
  check("tamper demo reported active", await isTamperDemoActive(OWNER));

  tampered = await simulateTamper(OWNER);
  check(
    "simulateTamper is idempotent (one marked row, still broken)",
    tampered && (await markerCount()) === 1,
    `markerCount=${await markerCount()}`,
  );

  await restoreTamper(OWNER);
  ai = await sealAiAuditChain(OWNER);
  check(
    "restoreTamper returns chain to verified",
    ai.status.chainIntact && ai.status.firstBreakAt === null && !(await isTamperDemoActive(OWNER)),
    JSON.stringify(ai.status),
  );

  // Demo reset while a tamper is active must clear it and leave a clean,
  // sealable new-epoch world.
  check("tamper re-armed before reset", await simulateTamper(OWNER));
  await resetDemo(OWNER);
  ai = await sealAiAuditChain(OWNER);
  check(
    "demo reset clears an active tamper and new epoch seals cleanly",
    !(await isTamperDemoActive(OWNER)) && ai.status.chainIntact && ai.status.entries > 0,
    JSON.stringify(ai.status),
  );

  await cleanup();
  if (failures > 0) {
    console.error(`${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("All evidence tamper checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
