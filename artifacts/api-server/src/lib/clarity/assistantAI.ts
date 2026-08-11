/**
 * Generative assistant with deterministic guardrails.
 *
 * Layered design — each layer can only narrow what the model may say:
 *   1. Advice boundary (regex, deterministic) runs BEFORE the model. Decision
 *      questions never reach the LLM.
 *   2. Retrieval: the model only sees sections from the synthetic document
 *      library. The prompt forbids outside facts.
 *   3. Structured output: the model must return JSON with the section ids it
 *      used. Citations are verified against the library — an answer with no
 *      valid citation is discarded.
 *   4. Post-generation advice scan on the model's text.
 *   5. Any failure (timeout, parse, validation) falls back to the curated
 *      engine, so a live demo can never break or hallucinate.
 * Every answer — generative or fallback — lands in the AI audit log.
 */
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ADVICE_PATTERN,
  answerQuestion,
  auditFor,
} from "./assistant";
import { DOCUMENTS } from "./world";
import type { ChatMessage, SourceRef } from "./types";

const MODEL = "gpt-5.6-terra";
const TIMEOUT_MS = 20_000;

const HIGH = "High — every statement above is grounded in the cited sections";
const MEDIUM =
  "Medium — grounded in your documents, but your situation may involve details they don't cover";

/* ------------------------------ retrieval ------------------------------ */

interface IndexedSection {
  key: string; // documentId/sectionId
  documentId: string;
  documentTitle: string;
  sectionId: string;
  heading: string;
  page: string | null;
  content: string;
  tokens: Set<string>;
  headingTokens: Set<string>;
}

const STOP = new Set([
  "the", "and", "for", "you", "your", "what", "how", "why", "can", "does",
  "did", "will", "with", "that", "this", "are", "was", "when", "where",
  "about", "have", "has", "not", "get", "its", "into", "than", "then",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$%.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

const SECTION_INDEX: IndexedSection[] = DOCUMENTS.flatMap((doc) =>
  doc.sections.map((sec) => ({
    key: `${doc.id}/${sec.id}`,
    documentId: doc.id,
    documentTitle: doc.title,
    sectionId: sec.id,
    heading: sec.heading,
    page: sec.page ?? null,
    content: sec.content,
    tokens: new Set(tokenize(`${sec.heading} ${sec.content}`)),
    headingTokens: new Set(tokenize(sec.heading)),
  })),
);

const SECTION_BY_KEY = new Map(SECTION_INDEX.map((s) => [s.key, s]));

export function retrieveSections(question: string, limit = 6): IndexedSection[] {
  const qTokens = tokenize(question);
  const scored = SECTION_INDEX.map((sec) => {
    let score = 0;
    for (const t of qTokens) {
      if (sec.headingTokens.has(t)) score += 3;
      else if (sec.tokens.has(t)) score += 1;
    }
    return { sec, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  // Nothing matched at all — hand the model the core contract sections so it
  // can still explain fundamentals (or say the documents don't cover it).
  if (scored.length === 0) return SECTION_INDEX.slice(0, limit);
  return scored.map((s) => s.sec);
}

function toRef(sec: IndexedSection): SourceRef {
  return {
    documentId: sec.documentId,
    documentTitle: sec.documentTitle,
    sectionId: sec.sectionId,
    sectionTitle: sec.heading,
    page: sec.page,
  };
}

/* ------------------------------ generation ----------------------------- */

// Deliberately broader than the pre-check: catches advice phrasing the model
// itself might produce.
const OUTPUT_ADVICE_SCAN =
  /\byou should (buy|sell|move|switch|take|start|stop|invest|withdraw)\b|\bi (would )?recommend\b|\bmy advice\b|\bbest (choice|option|move) for you\b|\byou ought to\b/i;

let aiCounter = 0;

function buildSystemPrompt(context: IndexedSection[], simplify: boolean): string {
  const contextBlock = context
    .map(
      (s) =>
        `[${s.key}] ${s.documentTitle} — ${s.heading}${s.page ? ` (${s.page})` : ""}\n${s.content}`,
    )
    .join("\n\n");
  return `You are the Clarity assistant for a Brighthouse Financial annuity owner named Linda Walker (age 67, Shield Level II Annuity 6-Year, contract BH-448-2210-S2). Today is August 6, 2026.

You explain what her contract documents say, in plain English a smart 14-year-old could follow. You are educational only.

HARD RULES — no exceptions:
1. Use ONLY facts found in the CONTEXT sections below. Never use outside knowledge for numbers, dates, rates, or product features. If the context doesn't answer the question, say so plainly and suggest asking her financial professional, Robert Chen.
2. NEVER give advice or recommendations — no "you should", no opinions on what she ought to choose. If the question asks for a decision, explain the tradeoffs the documents describe and stop there.
3. ${
    simplify
      ? "EASY-READING MODE is on. Keep the answer under 80 words. Use short sentences — one idea per sentence, no more than about 12 words each. Use everyday words; avoid jargon entirely. Warm, direct, no filler, no greeting."
      : "Keep the answer under 150 words. Warm, direct, no filler, no greeting."
  }
4. Cite every section you actually drew from.

Respond with ONLY a JSON object, no markdown fences:
{
  "answer": "the answer text",
  "citedSectionIds": ["document-id/section-id", ...],
  "keyFacts": ["up to 4 short factual statements pulled from the answer", ...],
  "confidence": "high" | "medium"
}
Use "high" only when every statement is directly supported by the cited sections.

CONTEXT:
${contextBlock}`;
}

interface AiJson {
  answer?: unknown;
  citedSectionIds?: unknown;
  keyFacts?: unknown;
  confidence?: unknown;
}

async function generate(
  question: string,
  history: ChatMessage[],
  simplify: boolean,
): Promise<{ message: ChatMessage; audit: ReturnType<typeof auditFor> }> {
  const context = retrieveSections(question);
  const historyMsgs = history.slice(-6).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));

  const completion = await Promise.race([
    openai.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(context, simplify) },
        ...historyMsgs,
        { role: "user", content: question },
      ],
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("assistant model timeout")), TIMEOUT_MS),
    ),
  ]);

  const raw = completion.choices[0]?.message?.content ?? "";
  const parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim()) as AiJson;

  const answer = typeof parsed.answer === "string" ? parsed.answer.trim() : "";
  if (!answer) throw new Error("empty answer");

  const citedIds = Array.isArray(parsed.citedSectionIds)
    ? parsed.citedSectionIds.filter((x): x is string => typeof x === "string")
    : [];
  const citations = citedIds
    .map((id) => SECTION_BY_KEY.get(id))
    .filter((s): s is IndexedSection => Boolean(s))
    .map(toRef);
  if (citations.length === 0) throw new Error("no valid citations");

  if (OUTPUT_ADVICE_SCAN.test(answer)) throw new Error("advice language in output");

  const keyFacts = Array.isArray(parsed.keyFacts)
    ? parsed.keyFacts.filter((x): x is string => typeof x === "string").slice(0, 4)
    : [];
  const confidence = parsed.confidence === "high" ? HIGH : MEDIUM;

  aiCounter += 1;
  const message: ChatMessage = {
    id: `msg-${Date.now()}-ai${aiCounter}`,
    role: "assistant",
    content: answer,
    createdAt: new Date().toISOString(),
    citations,
    facts: keyFacts,
    estimates: [],
    nextAction: null,
    confidence,
    refused: false,
  };

  const audit = {
    question,
    answerSummary: answer.length > 180 ? `${answer.slice(0, 177)}...` : answer,
    citations,
    confidence,
    passedValidation: true,
    validationNotes: [
      "Advice-boundary pre-check passed before the model was called",
      `${citations.length} citation${citations.length === 1 ? "" : "s"} verified against the document library`,
      "Post-generation advice scan clean",
      "Grounding: model context restricted to retrieved document sections only",
      ...(simplify
        ? ["Easy-reading mode: answer composed with shorter, plainer sentences"]
        : []),
    ],
    flagged: false,
    model: `${MODEL} (grounded retrieval, JSON-validated)`,
  };

  return { message, audit };
}

/* ------------------------------ entry point ---------------------------- */

/**
 * Answer a customer question. Deterministic refusal for advice questions,
 * generative grounded answer for everything else, curated fallback on any
 * failure. Always returns an audit record describing what actually happened.
 */
export async function respondTo(
  question: string,
  history: ChatMessage[],
  opts: { simplify?: boolean } = {},
): Promise<{ message: ChatMessage; audit: ReturnType<typeof auditFor> }> {
  const simplify = opts.simplify === true;
  // Layer 1: the advice boundary is enforced before any model call.
  if (ADVICE_PATTERN.test(question)) {
    const message = answerQuestion(question);
    return { message, audit: auditFor(question, message) };
  }

  try {
    return await generate(question, history, simplify);
  } catch (err) {
    // Curated engine keeps the demo alive no matter what the model does.
    const message = answerQuestion(question);
    const audit = auditFor(question, message);
    audit.validationNotes = [
      `Generative path declined: ${err instanceof Error ? err.message : "unknown error"}`,
      "Served curated grounded answer instead — citations intact",
      ...audit.validationNotes,
    ];
    return { message, audit };
  }
}
