/**
 * Advisor signals test — Task: confusion rankings must keep updating after a
 * demo reset.
 *
 * What it guards:
 *   1. Baseline after a demo reset: Linda's clarity score falls back to 88
 *      ("clear") when no clarity check-ins exist, with the carried-forward
 *      signal line.
 *   2. A low clarity check-in (2/5) drops her to 40 and flips her standing to
 *      "confused" — the ranking the advisor sees.
 *   3. Assistant refusals subtract min(20, n×8) on top, and surface both as a
 *      book signal and as activity alerts.
 *   4. A demo reset wipes the live signals and restores the exact baseline —
 *      no stale carryover.
 *   5. New signals recorded AFTER the reset move the rankings again (the
 *      regression this test exists for), including the latest-3 averaging.
 *
 * The state is loaded through advisorLiveState — the same function the
 * advisor routes use — so there is no parallel query logic to drift.
 *
 * Run: pnpm --filter @workspace/api-server run test:advisor-signals
 */
import { eq } from "drizzle-orm";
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
  sharedExplainersTable,
  transitionUpdatesTable,
} from "@workspace/db";
import { advisorLiveState } from "../routes/advisors";
import { buildAdvisorDashboard } from "../lib/clarity/advisor";
import { resetDemo } from "../lib/clarity/seed";
import { deleteAnchor } from "../lib/clarity/anchorStore";
import { CUSTOMER_ID } from "../lib/clarity/world";

const OWNER = `advisor-signals-test-${Date.now()}`;
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function dashboard() {
  const state = await advisorLiveState(OWNER);
  return buildAdvisorDashboard(state);
}

function linda(dash: Awaited<ReturnType<typeof dashboard>>) {
  const row = dash.bookSignals.find((b) => b.clientId === CUSTOMER_ID);
  if (!row) throw new Error("Linda missing from bookSignals");
  return row;
}

async function recordCheckIn(score: number, context: string, at?: Date) {
  await db.insert(comprehensionRecordsTable).values({
    ownerId: OWNER,
    customerId: CUSTOMER_ID,
    context,
    stage: "after",
    score,
    // Explicit timestamps where ordering matters — same-ms inserts would make
    // "latest three" ambiguous.
    createdAt: at ?? new Date(),
  });
}

async function recordRefusal() {
  await db.insert(interactionEventsTable).values({
    ownerId: OWNER,
    customerId: CUSTOMER_ID,
    eventType: "assistant_refusal",
    route: "/assistant",
    metadata: { reason: "advice_request" },
  });
}

async function cleanup() {
  await db.delete(interactionEventsTable).where(eq(interactionEventsTable.ownerId, OWNER));
  await db.delete(comprehensionRecordsTable).where(eq(comprehensionRecordsTable.ownerId, OWNER));
  await db.delete(handoffsTable).where(eq(handoffsTable.ownerId, OWNER));
  await db.delete(conversationsTable).where(eq(conversationsTable.ownerId, OWNER));
  await db.delete(scenariosTable).where(eq(scenariosTable.ownerId, OWNER));
  await db.delete(serviceRequestsTable).where(eq(serviceRequestsTable.ownerId, OWNER));
  await db.delete(consentsTable).where(eq(consentsTable.ownerId, OWNER));
  await db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, OWNER));
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await db.delete(sharedExplainersTable).where(eq(sharedExplainersTable.ownerId, OWNER));
  await db.delete(transitionUpdatesTable).where(eq(transitionUpdatesTable.ownerId, OWNER));
  await deleteAnchor(OWNER, "audit_log");
  await deleteAnchor(OWNER, "ai_audit");
}

async function main() {
  // ---- 1. Baseline after reset -------------------------------------------
  await resetDemo(OWNER);
  let dash = await dashboard();
  let l = linda(dash);
  check("baseline clarity score is 88", l.clarityScore === 88, `got ${l.clarityScore}`);
  check("baseline standing is clear", l.standing === "clear", l.standing);
  check(
    "baseline shows carried-forward signal",
    l.signals.some((s) => s.includes("No clarity check-in yet")),
    JSON.stringify(l.signals),
  );
  check("baseline has no refusal signal", !l.signals.some((s) => s.includes("assistant refusal")));
  // The activity feed always carries a static tail; what matters is that no
  // LIVE alerts (e.g. refusals) exist at baseline.
  const baselineActivity = dash.clientActivity.length;
  const baselineRefusals = dash.clientActivity.filter(
    (a) => a.event === "Assistant declined a question (out of scope)",
  ).length;
  check("baseline activity has no refusal alerts", baselineRefusals === 0, `got ${baselineRefusals}`);

  // ---- 2. Low check-in flips the ranking ---------------------------------
  await recordCheckIn(2, "statement-review");
  dash = await dashboard();
  l = linda(dash);
  check("2/5 check-in drops score to 40", l.clarityScore === 40, `got ${l.clarityScore}`);
  check("standing flips to confused", l.standing === "confused", l.standing);
  check(
    "signal cites the self-rating",
    l.signals.some((s) => s.includes("Self-rated understanding 2.0/5")),
    JSON.stringify(l.signals),
  );
  check(
    "confused headline urges a call",
    l.headline.includes("Actively confused"),
    l.headline,
  );

  // ---- 3. Refusals stack a capped penalty and raise alerts ---------------
  await recordRefusal();
  await recordRefusal();
  dash = await dashboard();
  l = linda(dash);
  check("two refusals subtract 16 (40 -> 24)", l.clarityScore === 24, `got ${l.clarityScore}`);
  check(
    "signal counts the refusals",
    l.signals.some((s) => s.includes("2 assistant refusals")),
    JSON.stringify(l.signals),
  );
  // Same event type + route + day collapses to the newest alert by design,
  // so two refusals surface as ONE alert (while the signal still counts 2).
  const refusalAlerts = dash.clientActivity.filter(
    (a) => a.event === "Assistant declined a question (out of scope)",
  );
  check("refusals collapse to one same-day alert", refusalAlerts.length === 1, `got ${refusalAlerts.length}`);

  // A third refusal would be -24 uncapped; the penalty must cap at 20.
  await recordRefusal();
  dash = await dashboard();
  l = linda(dash);
  check("third refusal hits the 20-point cap (40 -> 20, not 16)", l.clarityScore === 20, `got ${l.clarityScore}`);
  check(
    "signal counts all three refusals",
    l.signals.some((s) => s.includes("3 assistant refusals")),
    JSON.stringify(l.signals),
  );

  // ---- 4. Demo reset restores the exact baseline -------------------------
  await resetDemo(OWNER);
  dash = await dashboard();
  l = linda(dash);
  check("post-reset score returns to 88", l.clarityScore === 88, `got ${l.clarityScore}`);
  check("post-reset standing is clear", l.standing === "clear", l.standing);
  check(
    "post-reset refusal signal is gone",
    !l.signals.some((s) => s.includes("assistant refusal")),
    JSON.stringify(l.signals),
  );
  const postResetRefusals = dash.clientActivity.filter(
    (a) => a.event === "Assistant declined a question (out of scope)",
  ).length;
  check("post-reset refusal alerts are gone", postResetRefusals === 0, `got ${postResetRefusals}`);
  check(
    "post-reset activity returns to baseline",
    dash.clientActivity.length === baselineActivity,
    `got ${dash.clientActivity.length}, baseline ${baselineActivity}`,
  );

  // ---- 5. Rankings still update after the reset --------------------------
  await recordCheckIn(3, "scenario-review");
  dash = await dashboard();
  l = linda(dash);
  check("post-reset 3/5 check-in moves score to 60", l.clarityScore === 60, `got ${l.clarityScore}`);
  check("post-reset standing is watch", l.standing === "watch", l.standing);

  await recordCheckIn(5, "statement-review");
  dash = await dashboard();
  l = linda(dash);
  check(
    "latest check-ins average (3+5)/2 -> 80",
    l.clarityScore === 80,
    `got ${l.clarityScore}`,
  );
  check("averaged standing is clear again", l.standing === "clear", l.standing);

  // ---- 6. Standing boundaries: 75 is inclusive for "clear" ---------------
  await resetDemo(OWNER);
  let t = Date.now();
  await recordCheckIn(4, "boundary-a", new Date(t));
  await recordCheckIn(4, "boundary-a", new Date(t + 1000));
  await recordCheckIn(4, "boundary-a", new Date(t + 2000));
  dash = await dashboard();
  l = linda(dash);
  check("avg 4/5 -> 80 stays clear (>= 75)", l.clarityScore === 80 && l.standing === "clear", `${l.clarityScore}/${l.standing}`);
  await recordRefusal();
  dash = await dashboard();
  l = linda(dash);
  check("one refusal crosses the 75 line (72 -> watch)", l.clarityScore === 72 && l.standing === "watch", `${l.clarityScore}/${l.standing}`);

  // ---- 7. Standing boundaries: 50 is inclusive for "watch" ---------------
  await resetDemo(OWNER);
  t = Date.now();
  await recordCheckIn(3, "boundary-b", new Date(t));
  await recordCheckIn(2, "boundary-b", new Date(t + 1000));
  dash = await dashboard();
  l = linda(dash);
  check("avg 2.5/5 -> exactly 50 is watch (inclusive)", l.clarityScore === 50 && l.standing === "watch", `${l.clarityScore}/${l.standing}`);
  await recordCheckIn(2, "boundary-b", new Date(t + 2000));
  dash = await dashboard();
  l = linda(dash);
  check("avg 7/3 -> 47 falls to confused (< 50)", l.clarityScore === 47 && l.standing === "confused", `${l.clarityScore}/${l.standing}`);

  // ---- 8. Only the latest three check-ins count ---------------------------
  await resetDemo(OWNER);
  t = Date.now();
  for (const [i, score] of [1, 1, 1, 5, 5, 5].entries()) {
    await recordCheckIn(score, "latest-three", new Date(t + i * 1000));
  }
  dash = await dashboard();
  l = linda(dash);
  check(
    "six records: only latest three count (100, not the all-six 60)",
    l.clarityScore === 100 && l.standing === "clear",
    `${l.clarityScore}/${l.standing}`,
  );

  // ---- 9. Explainer read receipt reaches the live activity feed ----------
  await resetDemo(OWNER);
  await db.insert(interactionEventsTable).values({
    ownerId: OWNER,
    customerId: CUSTOMER_ID,
    eventType: "explainer_opened",
    route: "/explainers/test-shx",
    metadata: { title: "How your Shield protection works", topic: "shield-mechanics" },
  });
  dash = await dashboard();
  const readAlert = dash.clientActivity.find((a) => a.event === "Read your explainer");
  check("explainer read surfaces on the activity feed", !!readAlert);
  check("read alert tone is positive", readAlert?.tone === "positive", readAlert?.tone);
  check(
    "read alert deep-links to Linda's client page",
    readAlert?.clientId === CUSTOMER_ID,
    readAlert?.clientId,
  );
  check(
    "read alert cites the explainer title",
    !!readAlert?.detail.includes("How your Shield protection works"),
    readAlert?.detail,
  );
  await resetDemo(OWNER);
  dash = await dashboard();
  check(
    "demo reset clears the read alert",
    !dash.clientActivity.some((a) => a.event === "Read your explainer"),
  );

  // ---- 10. Unread explainer past threshold surfaces in attention queue ----
  await resetDemo(OWNER);
  const fourDaysAgo = new Date(Date.now() - 4 * 86_400_000);
  const [staleShare] = await db
    .insert(sharedExplainersTable)
    .values({
      id: `${OWNER}-shx-stale`,
      ownerId: OWNER,
      advisorId: "robert-chen",
      customerId: CUSTOMER_ID,
      topic: "shield-mechanics",
      title: "How your Shield protection works",
      body: "test body",
      preparedBy: { name: "Robert Chen" },
      disclosures: [],
      sources: [],
      sharedAt: fourDaysAgo,
    })
    .returning();
  dash = await dashboard();
  let nudge = dash.attentionQueue.find((a) => a.category === "Unread explainer");
  check("unread explainer past threshold raises an attention item", !!nudge);
  check(
    "nudge cites the title and age in days",
    !!nudge?.reason.includes("How your Shield protection works") && !!nudge?.reason.includes("4 days ago"),
    nudge?.reason,
  );
  check("nudge deep-links to Linda's client page", nudge?.clientId === CUSTOMER_ID, nudge?.clientId);
  check("nudge severity is warning", nudge?.severity === "warning", nudge?.severity);

  // A fresh share (under the threshold) must NOT raise a nudge.
  await db.insert(sharedExplainersTable).values({
    id: `${OWNER}-shx-fresh`,
    ownerId: OWNER,
    advisorId: "robert-chen",
    customerId: CUSTOMER_ID,
    topic: "benefit-base",
    title: "Benefit base vs. contract value",
    body: "test body",
    preparedBy: { name: "Robert Chen" },
    disclosures: [],
    sources: [],
  });
  dash = await dashboard();
  const nudges = dash.attentionQueue.filter((a) => a.category === "Unread explainer");
  check("fresh share stays out of the queue", nudges.length === 1, `got ${nudges.length}`);

  // The nudge disappears the moment the client reads it.
  await db
    .update(sharedExplainersTable)
    .set({ firstReadAt: new Date() })
    .where(eq(sharedExplainersTable.id, staleShare!.id));
  dash = await dashboard();
  nudge = dash.attentionQueue.find((a) => a.category === "Unread explainer");
  check("read receipt clears the nudge", !nudge);

  // Demo reset wipes it like every other live signal.
  await db
    .update(sharedExplainersTable)
    .set({ firstReadAt: null })
    .where(eq(sharedExplainersTable.id, staleShare!.id));
  await resetDemo(OWNER);
  dash = await dashboard();
  check(
    "demo reset clears unread-explainer nudges",
    !dash.attentionQueue.some((a) => a.category === "Unread explainer"),
  );

  await cleanup();
  if (failures > 0) {
    console.error(`${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("All advisor signal checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
