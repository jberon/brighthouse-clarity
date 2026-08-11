/**
 * Handoff dedupe test — Task: prevent duplicate "Connect me to a person"
 * requests after a page refresh.
 *
 * What it guards:
 *   1. Creating a handoff with a sourceMessageId persists it in the stored
 *      brief (so the client can restore "Request sent" after a refresh).
 *   2. A second create with the SAME sourceMessageId does NOT create a
 *      duplicate row — it returns the existing handoff (200, same id).
 *   3. A create with a DIFFERENT sourceMessageId still creates a new handoff.
 *   4. Handoffs without a sourceMessageId are never deduped against each
 *      other (legacy/scenario-share behavior unchanged).
 *   5. The list endpoint exposes sourceMessageId so the client can match
 *      messages to sent requests.
 *
 * Run: pnpm --filter @workspace/api-server run test:handoff-dedupe
 */
import express from "express";
import type { Server } from "http";
import { and, eq } from "drizzle-orm";
import {
  auditEventsTable,
  db,
  handoffsTable,
  interactionEventsTable,
} from "@workspace/db";
import conversationsRouter from "../routes/conversations";
import { deleteAnchor } from "../lib/clarity/anchorStore";

const OWNER = `handoff-dedupe-test-${Date.now()}`;
const CUSTOMER = "cust-linda";
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) console.log(`PASS  ${name}`);
  else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function cleanup() {
  await db.delete(handoffsTable).where(eq(handoffsTable.ownerId, OWNER));
  await db.delete(interactionEventsTable).where(eq(interactionEventsTable.ownerId, OWNER));
  await db.delete(auditEventsTable).where(eq(auditEventsTable.ownerId, OWNER));
  await deleteAnchor(OWNER, "audit_log");
}

async function main() {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as unknown as { isAuthenticated: () => boolean }).isAuthenticated = () => true;
    (req as unknown as { user: { id: string } }).user = { id: OWNER };
    next();
  });
  app.use(conversationsRouter);

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address();
  const base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;

  const createHandoff = (body: Record<string, unknown>) =>
    fetch(`${base}/customers/${CUSTOMER}/handoffs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "I need human assistance following a bot conversation.",
        kind: "service_case",
        consent: true,
        ...body,
      }),
    });

  const countRows = async () => {
    const rows = await db
      .select()
      .from(handoffsTable)
      .where(and(eq(handoffsTable.ownerId, OWNER), eq(handoffsTable.customerId, CUSTOMER)));
    return rows.length;
  };

  try {
    // ---- 1. First handoff persists sourceMessageId ------------------------
    const msgId = "msg-refusal-1";
    const r1 = await createHandoff({ sourceMessageId: msgId });
    const h1 = (await r1.json()) as { id: string; sourceMessageId?: string | null };
    check("first create returns 201", r1.status === 201, `got ${r1.status}`);
    check("sourceMessageId persisted on the brief", h1.sourceMessageId === msgId, String(h1.sourceMessageId));
    check("one row exists", (await countRows()) === 1);

    // ---- 2. Same sourceMessageId does NOT duplicate ------------------------
    const r2 = await createHandoff({ sourceMessageId: msgId });
    const h2 = (await r2.json()) as { id: string };
    check("duplicate create returns 200 (not 201)", r2.status === 200, `got ${r2.status}`);
    check("duplicate returns the SAME handoff id", h2.id === h1.id, `${h2.id} vs ${h1.id}`);
    check("still one row after duplicate attempt", (await countRows()) === 1);

    // ---- 3. Different message still creates a new handoff ------------------
    const r3 = await createHandoff({ sourceMessageId: "msg-refusal-2" });
    const h3 = (await r3.json()) as { id: string };
    check("different message creates a new handoff (201)", r3.status === 201, `got ${r3.status}`);
    check("new handoff has a new id", h3.id !== h1.id);
    check("two rows now exist", (await countRows()) === 2);

    // ---- 4. No sourceMessageId → no dedupe (legacy behavior) ---------------
    const r4 = await createHandoff({});
    const r5 = await createHandoff({});
    check("handoffs without sourceMessageId are never deduped",
      r4.status === 201 && r5.status === 201 && (await countRows()) === 4,
      `statuses ${r4.status}/${r5.status}, rows ${await countRows()}`);

    // ---- 4b. Concurrent duplicates: the race a refresh can cause ----------
    // Fire several creates for the same message at once. The DB unique index
    // must let exactly one insert win; every caller still gets that handoff.
    const raceMsg = "msg-refusal-race";
    const before = await countRows();
    const raceResponses = await Promise.all(
      Array.from({ length: 5 }, () => createHandoff({ sourceMessageId: raceMsg })),
    );
    const raceBodies = (await Promise.all(raceResponses.map((r) => r.json()))) as { id: string }[];
    const raceIds = new Set(raceBodies.map((b) => b.id));
    check("concurrent duplicates create exactly one row", (await countRows()) === before + 1);
    check("all concurrent callers get the same handoff id", raceIds.size === 1, [...raceIds].join(","));
    check(
      "exactly one concurrent caller gets 201, the rest 200",
      raceResponses.filter((r) => r.status === 201).length === 1 &&
        raceResponses.filter((r) => r.status === 200).length === 4,
      raceResponses.map((r) => r.status).join(","),
    );

    // ---- 5. List endpoint exposes sourceMessageId for refresh restore ------
    const rl = await fetch(`${base}/customers/${CUSTOMER}/handoffs`);
    const list = (await rl.json()) as { id: string; sourceMessageId?: string | null }[];
    check("list returns all handoffs", rl.status === 200 && list.length === 5, `got ${list.length}`);
    check(
      "list carries sourceMessageId so the client can restore 'Request sent'",
      list.some((h) => h.sourceMessageId === msgId),
    );
    check(
      "legacy handoffs list with null sourceMessageId",
      list.filter((h) => h.sourceMessageId == null).length === 2,
    );
  } finally {
    server.close();
    await cleanup();
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("\nAll handoff dedupe checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
