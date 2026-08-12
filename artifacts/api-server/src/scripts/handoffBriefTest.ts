/**
 * Handoff brief question test — Task: catch it if the service brief ever
 * falls back to generic text again.
 *
 * What it guards:
 *   1. A conversation with a real customer question followed by a refusal
 *      exists (the "Connect me to a person" scenario).
 *   2. A handoff created from that refusal, carrying the customer's actual
 *      preceding question, stores that question — verbatim — in the brief's
 *      `question` field.
 *   3. The brief's `summary` quotes the customer's actual words.
 *   4. Neither field contains the generic fallback
 *      "I need human assistance following a bot conversation."
 *   5. The stored brief round-trips through the list endpoint the same way.
 *
 * Run: pnpm --filter @workspace/api-server run test:handoff-brief
 */
import express from "express";
import type { Server } from "http";
import { and, eq } from "drizzle-orm";
import {
  aiAuditEntriesTable,
  auditEventsTable,
  conversationsTable,
  db,
  handoffsTable,
  interactionEventsTable,
} from "@workspace/db";
import conversationsRouter from "../routes/conversations";
import { buildAdvisorDashboard } from "../lib/clarity/advisor";
import { deleteAnchor } from "../lib/clarity/anchorStore";

const OWNER = `handoff-brief-test-${Date.now()}`;
const CUSTOMER = "cust-linda";
const GENERIC = "I need human assistance following a bot conversation.";
// An off-topic question the curated assistant refuses to answer.
const REAL_QUESTION =
  "Should I move my annuity money into my nephew's crypto fund?";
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
  await db.delete(conversationsTable).where(eq(conversationsTable.ownerId, OWNER));
  await db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, OWNER));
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

  try {
    // ---- 1. Conversation: real question → refusal --------------------------
    const rc = await fetch(`${base}/customers/${CUSTOMER}/conversations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const conv = (await rc.json()) as { id: string };
    check("conversation created", rc.status === 201, `got ${rc.status}`);

    const rm = await fetch(`${base}/conversations/${conv.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: REAL_QUESTION }),
    });
    const msg = (await rm.json()) as {
      userMessage: { content: string };
      assistantMessage: { id: string; refused: boolean };
    };
    check("assistant refuses the off-topic question", msg.assistantMessage?.refused === true);
    check(
      "user message stores the customer's words",
      msg.userMessage?.content === REAL_QUESTION,
      msg.userMessage?.content,
    );

    // ---- 2. Handoff from the refusal carries the real question -------------
    const rh = await fetch(`${base}/customers/${CUSTOMER}/handoffs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: REAL_QUESTION,
        kind: "service_case",
        consent: true,
        sourceMessageId: msg.assistantMessage.id,
      }),
    });
    const handoff = (await rh.json()) as {
      id: string;
      question?: string;
      summary?: string;
    };
    check("handoff created (201)", rh.status === 201, `got ${rh.status}`);
    check(
      "brief question is the customer's actual words",
      handoff.question === REAL_QUESTION,
      String(handoff.question),
    );
    check(
      "brief summary quotes the customer's actual words",
      !!handoff.summary?.includes(REAL_QUESTION),
      String(handoff.summary),
    );
    check(
      "brief question is NOT the generic fallback",
      handoff.question !== GENERIC && !handoff.summary?.includes(GENERIC),
    );

    // ---- 3. Stored brief round-trips through the list endpoint -------------
    const rl = await fetch(`${base}/customers/${CUSTOMER}/handoffs`);
    const list = (await rl.json()) as { id: string; question?: string; summary?: string }[];
    const stored = list.find((h) => h.id === handoff.id);
    check("list returns the handoff", rl.status === 200 && !!stored);
    check(
      "stored brief keeps the real question (no generic fallback)",
      stored?.question === REAL_QUESTION &&
        !!stored?.summary?.includes(REAL_QUESTION) &&
        !stored?.summary?.includes(GENERIC),
      `question=${stored?.question}`,
    );

    // ---- 4. Personal note survives the API boundary ------------------------
    const NOTE = "Please call after 3pm — mornings are hard for me.";
    const postHandoff = async (extraNote: unknown, tag: string) => {
      const r = await fetch(`${base}/customers/${CUSTOMER}/handoffs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: REAL_QUESTION,
          kind: "service_case",
          consent: true,
          sourceMessageId: `note-test-${tag}-${Date.now()}`,
          ...(extraNote === undefined ? {} : { extraNote }),
        }),
      });
      return { status: r.status, body: (await r.json()) as { id: string; summary?: string } };
    };

    const withNote = await postHandoff(NOTE, "present");
    check("handoff with note created (201)", withNote.status === 201, `got ${withNote.status}`);
    check(
      "note present → summary quotes it verbatim",
      !!withNote.body.summary?.includes(`Her note: "${NOTE}"`),
      String(withNote.body.summary),
    );

    const noNote = await postHandoff(undefined, "absent");
    check(
      "note absent → summary has no 'Her note' line",
      noNote.status === 201 && !noNote.body.summary?.includes("Her note"),
      String(noNote.body.summary),
    );

    const blankNote = await postHandoff("", "blank");
    check(
      "blank note → summary has no 'Her note' line",
      blankNote.status === 201 && !blankNote.body.summary?.includes("Her note"),
      String(blankNote.body.summary),
    );

    const wsNote = await postHandoff("   \n\t ", "whitespace");
    check(
      "whitespace-only note treated as absent",
      wsNote.status === 201 && !wsNote.body.summary?.includes("Her note"),
      String(wsNote.body.summary),
    );

    // Stored note round-trips through the list endpoint.
    const rl2 = await fetch(`${base}/customers/${CUSTOMER}/handoffs`);
    const list2 = (await rl2.json()) as { id: string; summary?: string }[];
    const storedWithNote = list2.find((h) => h.id === withNote.body.id);
    check(
      "stored brief keeps the note verbatim",
      !!storedWithNote?.summary?.includes(`Her note: "${NOTE}"`),
      String(storedWithNote?.summary),
    );

    // ---- 5. Dashboard note association is exact for identical questions ----
    // Two handoffs with the SAME question text but different notes must each
    // keep their own note on the advisor dashboard (join is by
    // sourceMessageId, not question text).
    const Q_DUP = "Can I change my beneficiary before the ownership transfer?";
    const NOTE_A = "First ask — leave a voicemail if I miss you.";
    const NOTE_B = "Second ask — email is better this week.";

    const askAndHandoff = async (note: string) => {
      const r = await fetch(`${base}/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: Q_DUP }),
      });
      const m = (await r.json()) as { assistantMessage: { id: string } };
      const rh2 = await fetch(`${base}/customers/${CUSTOMER}/handoffs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: Q_DUP,
          kind: "service_case",
          consent: true,
          extraNote: note,
          sourceMessageId: m.assistantMessage.id,
        }),
      });
      check(`duplicate-question handoff created (${note.slice(0, 9)}…)`, rh2.status === 201, `got ${rh2.status}`);
    };
    await askAndHandoff(NOTE_A);
    await askAndHandoff(NOTE_B);

    const convRows = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.ownerId, OWNER));
    const handoffRows = await db
      .select()
      .from(handoffsTable)
      .where(eq(handoffsTable.ownerId, OWNER));
    const dashboard = buildAdvisorDashboard({
      requests: [],
      scenarios: [],
      conversations: convRows,
      handoffs: handoffRows,
      events: [],
      comprehension: [],
      sharedExplainers: [],
    });
    const dupRows = (
      dashboard.recentQuestions as { question: string; extraNote?: string | null }[]
    ).filter((r) => r.question === Q_DUP);
    check("dashboard lists both identical questions", dupRows.length === 2, `got ${dupRows.length}`);
    check(
      "newest duplicate keeps ITS note (not the other's)",
      dupRows[0]?.extraNote === NOTE_B,
      String(dupRows[0]?.extraNote),
    );
    check(
      "older duplicate keeps ITS note (not the other's)",
      dupRows[1]?.extraNote === NOTE_A,
      String(dupRows[1]?.extraNote),
    );
  } finally {
    server.close();
    await cleanup();
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("\nAll handoff brief checks passed");
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  try {
    await cleanup();
  } catch {}
  process.exit(1);
});
