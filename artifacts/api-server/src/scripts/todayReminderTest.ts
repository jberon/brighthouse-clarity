/**
 * Today-view unread-explainer reminder test — Linda's counterpart to the
 * advisor's "Unread explainer" attention-queue nudge.
 *
 * What it guards:
 *   1. Baseline after a demo reset: no unread-explainer reminder on Today.
 *   2. A shared explainer still unread past UNREAD_EXPLAINER_THRESHOLD_DAYS
 *      raises an attention item citing the advisor and the age in days, with
 *      a deep link to the explainer.
 *   3. A fresh share (under the threshold) raises no reminder.
 *   4. The reminder disappears the moment firstReadAt is set.
 *   5. Demo reset wipes it like every other live signal.
 *
 * The state is loaded through customerLiveState — the same loader the
 * customer routes use — so there is no parallel query logic to drift.
 *
 * Run: pnpm --filter @workspace/api-server run test:today-reminder
 */
import { eq } from "drizzle-orm";
import { db, sharedExplainersTable } from "@workspace/db";
import { customerLiveState } from "../routes/customers";
import {
  buildTodaySummary,
  UNREAD_EXPLAINER_THRESHOLD_DAYS,
} from "../lib/clarity/customer";
import { resetDemo } from "../lib/clarity/seed";
import { CUSTOMER_ID } from "../lib/clarity/world";

const OWNER = `today-reminder-test-${Date.now()}`;
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function today() {
  const state = await customerLiveState(OWNER, CUSTOMER_ID);
  return buildTodaySummary(state);
}

function reminders(summary: Awaited<ReturnType<typeof today>>) {
  return summary.attentionItems.filter((a) => a.id.startsWith("att-explainer-unread-"));
}

async function share(id: string, title: string, sharedAt?: Date) {
  const [row] = await db
    .insert(sharedExplainersTable)
    .values({
      id,
      ownerId: OWNER,
      advisorId: "robert-chen",
      customerId: CUSTOMER_ID,
      topic: "shield-mechanics",
      title,
      body: "test body",
      preparedBy: { name: "Robert Chen" },
      disclosures: [],
      sources: [],
      ...(sharedAt ? { sharedAt } : {}),
    })
    .returning();
  return row!;
}

async function cleanup() {
  await db.delete(sharedExplainersTable).where(eq(sharedExplainersTable.ownerId, OWNER));
}

async function main() {
  // ---- 1. Baseline after reset -------------------------------------------
  await resetDemo(OWNER);
  let summary = await today();
  check("baseline has no unread-explainer reminder", reminders(summary).length === 0);

  // ---- 2. Stale unread share raises the reminder --------------------------
  const staleDays = UNREAD_EXPLAINER_THRESHOLD_DAYS + 1;
  const stale = await share(
    `${OWNER}-shx-stale`,
    "How your Shield protection works",
    new Date(Date.now() - staleDays * 86_400_000),
  );
  summary = await today();
  let items = reminders(summary);
  check("unread explainer past threshold raises a Today reminder", items.length === 1, `got ${items.length}`);
  const item = items[0];
  check(
    "reminder names the advisor and the age in days",
    !!item?.title.includes("Robert Chen") && !!item.title.includes(`${staleDays} days ago`),
    item?.title,
  );
  check(
    "reminder cites the explainer title",
    !!item?.detail.includes("How your Shield protection works"),
    item?.detail,
  );
  check(
    "reminder deep-links to the explainer",
    item?.actionTarget === `/explainers/${stale.id}`,
    item?.actionTarget,
  );
  check("reminder severity is a gentle info", item?.severity === "info", item?.severity);

  // ---- 3. Fresh share stays quiet ------------------------------------------
  await share(`${OWNER}-shx-fresh`, "Benefit base vs. contract value");
  summary = await today();
  items = reminders(summary);
  check("fresh share raises no reminder (still just one)", items.length === 1, `got ${items.length}`);

  // ---- 4. Reading it clears the reminder -----------------------------------
  await db
    .update(sharedExplainersTable)
    .set({ firstReadAt: new Date() })
    .where(eq(sharedExplainersTable.id, stale.id));
  summary = await today();
  check("read receipt clears the reminder", reminders(summary).length === 0);

  // ---- 5. Demo reset wipes it ----------------------------------------------
  await db
    .update(sharedExplainersTable)
    .set({ firstReadAt: null })
    .where(eq(sharedExplainersTable.id, stale.id));
  await resetDemo(OWNER);
  summary = await today();
  check("demo reset clears unread-explainer reminders", reminders(summary).length === 0);

  await cleanup();
  if (failures > 0) {
    console.error(`${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("All Today-reminder checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
