/**
 * DB row → API response serializers, plus the handoff brief builder.
 */
import type {
  ConversationRow,
  HandoffRow,
  ScenarioRow,
  ServiceRequestRow,
} from "@workspace/db";
import { answerQuestion } from "./assistant";
import type { ChatMessage, ScenarioResultPayload } from "./types";
import { CONTRACT, CONTRACT_LABEL, INTENTS, usd } from "./world";

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft — saved, not yet submitted",
  submitted: "Submitted — received",
  in_review: "In review",
  action_needed: "Action needed — one step remaining",
  processing: "Processing — nothing needed from you",
  completed: "Completed",
  cancelled: "Cancelled",
};

function prettifyKey(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

function labelForField(intentId: string, key: string): string {
  const intent = INTENTS.find((i) => i.id === intentId);
  const field = intent?.fields?.find((f) => f.name === key);
  return field?.label ?? prettifyKey(key);
}

export function serializeRequest(row: ServiceRequestRow) {
  const payload = (row.payload ?? {}) as Record<string, string>;
  return {
    id: row.id,
    confirmationNumber: row.confirmationNumber ?? null,
    intentId: row.intentId,
    intentTitle: row.intentTitle,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status] ?? row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    stages: (row.stages ?? []) as {
      stage: string;
      state: "complete" | "current" | "upcoming";
      date: string | null;
      detail: string | null;
    }[],
    payloadSummary: Object.entries(payload).map(([key, value]) => ({
      label: labelForField(row.intentId, key),
      value: String(value),
    })),
    nextAction: row.nextAction ?? "",
    requirements: (row.requirements ?? []) as {
      id: string;
      label: string;
      state: "met" | "missing" | "waived";
      explanation: string;
    }[],
    events: (row.events ?? []) as {
      id: string;
      timestamp: string;
      title: string;
      detail: string;
    }[],
    callReady: (row.callReady ?? null) as null | {
      department: string;
      phone: string;
      hours: string;
      verificationItems: string[];
      summary: string;
      questionsToAsk: string[];
      requestNumber: string | null;
    },
  };
}

export function serializeScenario(row: ScenarioRow) {
  const result = row.result as ScenarioResultPayload;
  return {
    ...result,
    id: row.id,
    scenarioTypeId: row.scenarioTypeId,
    createdAt: row.createdAt.toISOString(),
    sharedWithAdvisor: row.sharedWithAdvisor,
    saved: row.saved,
  };
}

export function serializeConversation(row: ConversationRow) {
  return {
    id: row.id,
    topic: row.topic ?? null,
    createdAt: row.createdAt.toISOString(),
    messages: ((row.messages ?? []) as ChatMessage[]),
  };
}

export function serializeHandoff(row: HandoffRow) {
  const data = row.data as Record<string, unknown>;
  return {
    ...data,
    id: row.id,
    createdAt: row.createdAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Handoff brief builder                                               */
/* ------------------------------------------------------------------ */

export function buildHandoffData(opts: {
  question: string;
  kind: "advisor_question" | "service_case";
  urgency: "low" | "normal" | "elevated";
  scenarios: ScenarioRow[];
  requests: ServiceRequestRow[];
  extraNote?: string | null;
  sourceMessageId?: string | null;
}) {
  // Probe the curated retriever purely to reuse its citations for context.
  const probe = answerQuestion(opts.question);
  const anxious = /worried|scared|nervous|afraid|losing|anxious|panic/i.test(opts.question);

  const scenarioTitles = opts.scenarios.map(
    (s) => (s.result as ScenarioResultPayload).title,
  );
  const actions = opts.requests.map(
    (r) =>
      `${r.intentTitle} — ${
        r.status === "completed"
          ? "completed"
          : r.status === "cancelled"
            ? "cancelled"
            : "in progress"
      }`,
  );

  return {
    kind: opts.kind,
    status:
      opts.kind === "advisor_question"
        ? "Sent — visible in Robert Chen's attention queue"
        : "Open with Contract Services",
    customerName: CONTRACT.ownerName,
    contractLabel: CONTRACT_LABEL,
    question: opts.question,
    // Stored as its own field (not only inside the summary prose) so the
    // client can echo the note back to the customer after a refresh.
    extraNote: opts.extraNote ?? null,
    summary: [
      `Linda asked: "${opts.question}"`,
      opts.extraNote ? `Her note: "${opts.extraNote}"` : null,
      scenarioTitles.length > 0 ? `She has explored: ${scenarioTitles.join("; ")}.` : null,
      actions.length > 0 ? `Recent service activity: ${actions.join("; ")}.` : null,
      "This brief carries her full context so she does not have to repeat herself.",
    ]
      .filter(Boolean)
      .join(" "),
    relevantFacts: [
      { label: "Contract value", value: usd(CONTRACT.contractValue) },
      { label: "Protected income base", value: usd(CONTRACT.benefitBase) },
      { label: "Penalty-free available this year", value: usd(CONTRACT.freeWithdrawalAvailable) },
      { label: "Withdrawal charge this year", value: "4% — ends after March 2028" },
      { label: "Index vs. period start", value: "−7.4% (inside her 10% shield)" },
    ],
    documentsReviewed: [
      "Contract Summary — Plain English Edition",
      "Quarterly Statement — Q2 2026",
    ],
    scenariosExplored: scenarioTitles,
    actionsAttempted: actions,
    sentiment: anxious
      ? "Anxious — reassurance matters as much as the answer"
      : "Calm — seeking clarity before deciding",
    urgency:
      opts.urgency === "elevated"
        ? "Elevated — respond within 1 business day"
        : opts.urgency === "low"
          ? "Low — whenever convenient"
          : "Normal — respond within 2 business days",
    citations: probe.citations,
    destinationTeam:
      opts.kind === "advisor_question"
        ? "Robert Chen — Meridian Wealth Partners"
        : "Contract Services",
    consentGiven: true,
    promise: "You won't have to explain this again. Whoever you reach starts from this brief.",
    sourceMessageId: opts.sourceMessageId ?? null,
  };
}
