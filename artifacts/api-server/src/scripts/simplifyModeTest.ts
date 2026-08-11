/**
 * Easy-reading (simplify) mode regression test.
 *
 * What it guards:
 *   1. POST /conversations/:id/messages with `simplify: true` reaches the
 *      answer composer with the flag set — the system prompt sent to the
 *      model contains the EASY-READING MODE rule.
 *   2. `simplify` omitted (and explicit `false`) defaults to normal mode —
 *      the prompt carries the 150-word rule instead.
 *   3. Citations are still enforced in easy-reading mode: a model reply with
 *      no valid citation is discarded and the curated fallback (with intact
 *      citations) is served.
 *   4. The advice guardrail still applies: a decision question with
 *      simplify:true is refused deterministically — the model is never called.
 *   5. Advice language in the model's own output is caught in easy-reading
 *      mode too, falling back to the curated engine.
 *   6. Audit entries note easy-reading mode only when it was actually on.
 *   7. Request validation: MessageInput.simplify must be a boolean.
 *
 * The OpenAI client resolves its base URL from the environment at import
 * time, so this test points AI_INTEGRATIONS_OPENAI_BASE_URL at a local stub
 * BEFORE importing the assistant, then inspects the exact prompts the
 * composer produced.
 *
 * Run: pnpm --filter @workspace/api-server run test:simplify
 */
import express, { type Request, type Response, type NextFunction } from "express";
import type { Server } from "http";
import type { AddressInfo } from "net";

const OWNER = `simplify-test-${Date.now()}`;
let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/* ------------------------- OpenAI stub server -------------------------- */

interface CapturedCall {
  systemPrompt: string;
  userContent: string;
}

const calls: CapturedCall[] = [];
// Each element is consumed for one completion; when empty the stub serves a
// well-formed grounded answer using `validKey`.
let cannedReplies: string[] = [];
let validKey = "";

function stubReply(): string {
  if (cannedReplies.length > 0) return cannedReplies.shift()!;
  return JSON.stringify({
    answer: "The buffer absorbs the first part of a loss. Your contract spells this out.",
    citedSectionIds: [validKey],
    keyFacts: ["The buffer absorbs the first part of a loss."],
    confidence: "high",
  });
}

async function startStub(): Promise<Server> {
  const app = express();
  app.use(express.json({ limit: "2mb" }));
  app.post("/chat/completions", (req, res) => {
    const messages = (req.body?.messages ?? []) as { role: string; content: string }[];
    calls.push({
      systemPrompt: messages.find((m) => m.role === "system")?.content ?? "",
      userContent: messages.filter((m) => m.role === "user").at(-1)?.content ?? "",
    });
    res.json({
      id: "cmpl-stub",
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: req.body?.model ?? "stub",
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: stubReply() },
          finish_reason: "stop",
        },
      ],
    });
  });
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
}

/* ------------------------------- main ---------------------------------- */

async function main() {
  const stub = await startStub();
  const port = (stub.address() as AddressInfo).port;
  process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = `http://127.0.0.1:${port}`;
  process.env.AI_INTEGRATIONS_OPENAI_API_KEY ||= "stub-key";

  // Import AFTER the base URL points at the stub — the OpenAI client is
  // constructed at module load.
  const [{ default: conversationsRouter }, { DOCUMENTS, CUSTOMER_ID }, zodMod, dbMod, drizzle] =
    await Promise.all([
      import("../routes/conversations"),
      import("../lib/clarity/world"),
      import("@workspace/api-zod"),
      import("@workspace/db"),
      import("drizzle-orm"),
    ]);
  const { SendMessageBody } = zodMod;
  const { db, conversationsTable, aiAuditEntriesTable, interactionEventsTable } = dbMod;
  const { and, desc, eq } = drizzle;

  const doc = DOCUMENTS[0]!;
  validKey = `${doc.id}/${doc.sections[0]!.id}`;

  // API app: real conversations router behind a fake authenticated session.
  const api = express();
  api.use(express.json());
  api.use((req: Request, _res: Response, next: NextFunction) => {
    (req as unknown as { isAuthenticated: () => boolean }).isAuthenticated = () => true;
    (req as unknown as { user: { id: string } }).user = { id: OWNER };
    next();
  });
  api.use(conversationsRouter);
  api.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(400).json({ error: err instanceof Error ? err.message : "bad request" });
  });
  const apiServer: Server = await new Promise((resolve) => {
    const s = api.listen(0, "127.0.0.1", () => resolve(s));
  });
  const apiPort = (apiServer.address() as AddressInfo).port;

  const [conv] = await db
    .insert(conversationsTable)
    .values({ id: `conv-simplify-${Date.now()}`, ownerId: OWNER, customerId: CUSTOMER_ID, messages: [] })
    .returning();

  async function send(body: unknown) {
    const res = await fetch(
      `http://127.0.0.1:${apiPort}/conversations/${conv!.id}/messages`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    return { status: res.status, json: (await res.json()) as { assistantMessage?: { content: string; citations: unknown[]; refused: boolean } } };
  }

  async function latestAudit() {
    const [row] = await db
      .select()
      .from(aiAuditEntriesTable)
      .where(eq(aiAuditEntriesTable.ownerId, OWNER))
      .orderBy(desc(aiAuditEntriesTable.timestamp))
      .limit(1);
    return row;
  }

  const easyNote = (notes: unknown) =>
    Array.isArray(notes) && notes.some((n) => typeof n === "string" && n.includes("Easy-reading mode"));

  try {
    // ---- 1. simplify:true reaches the composer -----------------------------
    {
      const before = calls.length;
      const { status, json } = await send({ content: "How does the buffer work?", simplify: true });
      const call = calls[calls.length - 1];
      check("simplify:true returns 201", status === 201, `status=${status}`);
      check("model was called once", calls.length === before + 1);
      check(
        "system prompt carries EASY-READING MODE rule",
        Boolean(call && call.systemPrompt.includes("EASY-READING MODE is on")),
      );
      check(
        "easy-reading prompt drops the normal 150-word rule",
        Boolean(call && !call.systemPrompt.includes("under 150 words")),
      );
      check(
        "answer still carries verified citations",
        (json.assistantMessage?.citations?.length ?? 0) > 0,
      );
      const audit = await latestAudit();
      check("audit notes easy-reading composition", easyNote(audit?.validationNotes));
    }

    // ---- 2. simplify omitted → normal mode ---------------------------------
    {
      await send({ content: "How does the buffer work?" });
      const call = calls[calls.length - 1]!;
      check("omitted simplify uses normal 150-word rule", call.systemPrompt.includes("under 150 words"));
      check("omitted simplify has no easy-reading rule", !call.systemPrompt.includes("EASY-READING MODE"));
      const audit = await latestAudit();
      check("normal-mode audit has no easy-reading note", !easyNote(audit?.validationNotes));
    }

    // ---- 3. simplify:false → normal mode ----------------------------------
    {
      await send({ content: "What is the cap rate?", simplify: false });
      const call = calls[calls.length - 1]!;
      check("explicit simplify:false uses normal rule", call.systemPrompt.includes("under 150 words"));
    }

    // ---- 4. advice guardrail fires before the model, even simplified ------
    {
      const before = calls.length;
      const { status, json } = await send({ content: "Should I withdraw everything now?", simplify: true });
      check("advice question is refused", status === 201 && json.assistantMessage?.refused === true);
      check("advice question never reaches the model", calls.length === before);
    }

    // ---- 5. advice language in output is still caught ----------------------
    {
      cannedReplies = [
        JSON.stringify({
          answer: "I recommend you take the withdrawal now.",
          citedSectionIds: [validKey],
          keyFacts: [],
          confidence: "high",
        }),
      ];
      const { json } = await send({ content: "Tell me about withdrawals", simplify: true });
      check(
        "advice-laced model output falls back to curated answer",
        Boolean(json.assistantMessage && !/i recommend/i.test(json.assistantMessage.content)),
      );
      const audit = await latestAudit();
      const declined =
        Array.isArray(audit?.validationNotes) &&
        (audit!.validationNotes as string[]).some((n) => n.includes("Generative path declined"));
      check("audit records the declined generative path", declined);
    }

    // ---- 6. missing citations discarded in easy-reading mode ---------------
    {
      cannedReplies = [
        JSON.stringify({ answer: "Something uncited.", citedSectionIds: [], keyFacts: [], confidence: "high" }),
      ];
      const { json } = await send({
        content: "How does the shield absorb a market drop?",
        simplify: true,
      });
      check(
        "uncited simplified answer falls back with citations intact",
        (json.assistantMessage?.citations?.length ?? 0) > 0 &&
          json.assistantMessage?.content !== "Something uncited.",
      );
    }

    // ---- 7. schema rejects a non-boolean simplify --------------------------
    {
      const parsed = SendMessageBody.safeParse({ content: "hi", simplify: "yes" });
      check("MessageInput.simplify must be a boolean", !parsed.success);
      const { status } = await send({ content: "hi", simplify: "yes" });
      check("route rejects non-boolean simplify", status === 400, `status=${status}`);
    }
  } finally {
    await Promise.all([
      db.delete(conversationsTable).where(eq(conversationsTable.id, conv!.id)),
      db.delete(aiAuditEntriesTable).where(eq(aiAuditEntriesTable.ownerId, OWNER)),
      db
        .delete(interactionEventsTable)
        .where(and(eq(interactionEventsTable.ownerId, OWNER))),
    ]);
    apiServer.close();
    stub.close();
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nAll easy-reading mode checks passed.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Test crashed:", err);
  process.exit(1);
});
