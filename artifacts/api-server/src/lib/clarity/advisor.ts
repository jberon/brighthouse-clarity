/**
 * Robert Chen's workspace: dashboard, client 360, and the client
 * explanation generator. Live demo state (Linda's requests, scenarios,
 * conversations, handoffs) is blended into the static book of business.
 */
import type {
  ComprehensionRecordRow,
  ConversationRow,
  HandoffRow,
  InteractionEventRow,
  ScenarioRow,
  ServiceRequestRow,
  SharedExplainerRow,
} from "@workspace/db";
import type { ChatMessage, ScenarioResultPayload, SourceRef } from "./types";
import {
  beneficiaryGapClosed,
  daysSinceShared,
  summarizeSharedExplainers,
  UNREAD_EXPLAINER_THRESHOLD_DAYS,
} from "./customer";

export { UNREAD_EXPLAINER_THRESHOLD_DAYS };
import {
  ADVISOR,
  CLIENTS,
  CONTRACT,
  CUSTOMER_ID,
  REFS,
  TRANSITION,
  usd,
} from "./world";

export interface AdvisorLiveState {
  requests: ServiceRequestRow[];
  scenarios: ScenarioRow[];
  conversations: ConversationRow[];
  handoffs: HandoffRow[];
  events: InteractionEventRow[];
  comprehension: ComprehensionRecordRow[];
  sharedExplainers: SharedExplainerRow[];
}

const SIMULATED = "Simulated demonstration data — all clients synthetic";

const daysSince = daysSinceShared;

/**
 * Shared explainers whose read receipt is still null past the threshold —
 * silence as a signal, mirroring the read-receipt alert on the positive side.
 */
export function unreadExplainerNudges(sharedExplainers: SharedExplainerRow[]) {
  return sharedExplainers
    .filter((sx) => sx.firstReadAt === null && daysSince(sx.sharedAt) >= UNREAD_EXPLAINER_THRESHOLD_DAYS)
    .map((sx) => {
      const days = daysSince(sx.sharedAt);
      return {
        clientId: sx.customerId,
        clientName: "Linda Walker",
        reason: `"${sx.title}" shared ${days} days ago — still unread`,
        category: "Unread explainer",
        severity: "warning" as const,
        detail:
          "No read receipt yet on the explainer you sent. Silence is a signal — a short nudge or a call confirms the message landed.",
        date: shortDate(sx.sharedAt),
      };
    });
}

function shortDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function scenarioTitle(row: ScenarioRow): string {
  const r = row.result as ScenarioResultPayload;
  return r?.title ?? row.scenarioTypeId;
}

function lastUserQuestions(
  conversations: ConversationRow[],
): { question: string; date: string; answerId: string | null }[] {
  const out: { question: string; date: string; answerId: string | null }[] = [];
  for (const conv of conversations) {
    const msgs = (conv.messages as ChatMessage[]) ?? [];
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      if (m.role === "user") {
        // The assistant reply that follows the question — handoffs store its
        // id as sourceMessageId, giving an exact join key for notes.
        const next = msgs[i + 1];
        out.push({
          question: m.content,
          date: m.createdAt.slice(0, 10),
          answerId: next && next.role === "assistant" ? next.id : null,
        });
      }
    }
  }
  return out.reverse().slice(0, 4);
}

/* ------------------------------------------------------------------ */
/* Client activity alerts (derived from interaction_events)            */
/* ------------------------------------------------------------------ */

interface ActivityAlert {
  clientId: string;
  clientName: string;
  event: string;
  detail: string;
  tone: "positive" | "neutral" | "attention";
  date: string;
}

function describeEvent(e: InteractionEventRow): Omit<ActivityAlert, "clientId" | "clientName" | "date"> | null {
  const meta = (e.metadata ?? {}) as Record<string, string>;
  switch (e.eventType) {
    case "page_view": {
      const r = e.route ?? "";
      if (r.startsWith("/today"))
        return { event: "Viewed her change summary", detail: "Opened the Today view — she is reading what changed before calling.", tone: "positive" };
      if (r.startsWith("/statements"))
        return { event: "Opened a statement explainer", detail: "Reviewed the plain-language statement story, including 'show me the math'.", tone: "positive" };
      if (r.startsWith("/documents"))
        return { event: "Read a cited contract document", detail: "Followed a citation into the source document — verifying, not guessing.", tone: "positive" };
      if (r.startsWith("/contract"))
        return { event: "Reviewed contract details", detail: "Looked over product, values, and protections.", tone: "neutral" };
      return null;
    }
    case "scenario_run":
      return { event: "Ran a what-if scenario", detail: "Generated a deterministic estimate in the scenario explorer.", tone: "positive" };
    case "scenario_shared":
      return { event: "Shared a scenario with you", detail: "Consented context transfer — she wants to talk it through.", tone: "attention" };
    case "message_sent":
      return { event: "Asked the assistant a question", detail: "Received a cited, educational-only answer.", tone: "neutral" };
    case "assistant_refusal":
      return { event: "Assistant declined a question (out of scope)", detail: "She asked for advice the tool won't give — the human path points to you.", tone: "attention" };
    case "handoff_created":
      return { event: "Requested a human conversation", detail: "A full context brief was generated so she won't have to repeat herself.", tone: "attention" };
    case "request_submitted":
      return { event: "Submitted a service request", detail: "Guided digital workflow completed with confirmation.", tone: "positive" };
    case "comprehension_recorded":
      return {
        event: "Clarity check-in recorded",
        detail: meta.score
          ? `Rated her own understanding ${meta.score}/5${meta.context ? ` after "${meta.context}"` : ""}.`
          : "Before/after comprehension self-rating captured.",
        tone: "positive",
      };
    case "explainer_opened":
      return {
        event: "Read your explainer",
        detail: meta.title
          ? `Opened "${meta.title}" — the plain-language walkthrough you sent her.`
          : "Opened the plain-language explainer you shared.",
        tone: "positive",
      };
    default:
      return null;
  }
}

const STATIC_ACTIVITY: ActivityAlert[] = [
  {
    clientId: "harold-simmons",
    clientName: "Harold Simmons",
    event: "Read a cited contract document",
    detail: "Opened the outcome-period section after his October question.",
    tone: "positive",
    date: "2026-08-04",
  },
  {
    clientId: "patricia-nguyen",
    clientName: "Patricia Nguyen",
    event: "Viewed her change summary",
    detail: "Checked the rate-renewal notice; no follow-up question yet.",
    tone: "neutral",
    date: "2026-08-02",
  },
];

export function buildClientActivity(events: InteractionEventRow[]): ActivityAlert[] {
  const live: ActivityAlert[] = [];
  const seen = new Set<string>();
  for (const e of events) {
    const described = describeEvent(e);
    if (!described) continue;
    // Collapse repeats of the same event type on the same day to the newest.
    const key = `${e.eventType}:${e.route ?? ""}:${shortDate(e.createdAt)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    live.push({
      clientId: e.customerId ?? CUSTOMER_ID,
      clientName: "Linda Walker",
      date: shortDate(e.createdAt),
      ...described,
    });
    if (live.length >= 6) break;
  }
  return [...live, ...STATIC_ACTIVITY].slice(0, 8);
}

/* ------------------------------------------------------------------ */
/* Book-level comprehension / friction signals                         */
/* ------------------------------------------------------------------ */

interface BookSignal {
  clientId: string;
  clientName: string;
  standing: "clear" | "watch" | "confused";
  clarityScore: number; // 0-100, higher = clearer
  headline: string;
  signals: string[];
  suggestedAction: string;
  lastSignal: string;
}

export function buildBookSignals(
  events: InteractionEventRow[],
  comprehension: ComprehensionRecordRow[],
  state: AdvisorLiveState,
): BookSignal[] {
  // Linda: live signals.
  const refusals = events.filter((e) => e.eventType === "assistant_refusal").length;
  const handoffs = state.handoffs.length;
  const latestScores = comprehension.slice(0, 3).map((c) => c.score);
  const avgScore = latestScores.length
    ? latestScores.reduce((a, b) => a + b, 0) / latestScores.length
    : null;

  const lindaSignals: string[] = [];
  let lindaScore = 78;
  if (avgScore !== null) {
    lindaScore = Math.round((avgScore / 5) * 100);
    lindaSignals.push(`Self-rated understanding ${avgScore.toFixed(1)}/5 across her last ${latestScores.length} clarity check-in${latestScores.length === 1 ? "" : "s"}`);
  } else {
    lindaSignals.push("No clarity check-in yet this week — score carried from her statement review (5/5)");
    lindaScore = 88;
  }
  if (refusals > 0) {
    lindaScore -= Math.min(20, refusals * 8);
    lindaSignals.push(`${refusals} assistant refusal${refusals === 1 ? "" : "s"} — she asked for advice the tool routes to you`);
  }
  if (handoffs > 0) {
    lindaSignals.push("Requested a human conversation — context brief waiting in your queue");
  }
  if (state.scenarios.some((s) => s.sharedWithAdvisor)) {
    lindaSignals.push("Shared a scenario and is waiting on your read of the numbers");
  }
  lindaScore = Math.max(0, Math.min(100, lindaScore));
  const lindaStanding: BookSignal["standing"] = lindaScore >= 75 ? "clear" : lindaScore >= 50 ? "watch" : "confused";

  const linda: BookSignal = {
    clientId: CUSTOMER_ID,
    clientName: "Linda Walker",
    standing: lindaStanding,
    clarityScore: lindaScore,
    headline:
      lindaStanding === "clear"
        ? "Engaged and understanding what she reads"
        : lindaStanding === "watch"
          ? "Engaged, but recent signals suggest a wobble"
          : "Actively confused — call before she calls the 800 line",
    signals: lindaSignals,
    suggestedAction:
      handoffs > 0
        ? "Open her handoff brief and call today — the context is already assembled."
        : lindaStanding === "clear"
          ? "No call needed; a short note acknowledging her digital progress lands well."
          : "A five-minute call on the topic she last explored would prevent a service call.",
    lastSignal: events[0] ? shortDate(events[0].createdAt) : shortDate(new Date()),
  };

  const staticSignals: BookSignal[] = [
    {
      clientId: "harold-simmons",
      clientName: "Harold Simmons",
      standing: "confused",
      clarityScore: 42,
      headline: "Doesn't yet understand what happens at his October period end",
      signals: [
        'Asked "what happens to my money in October" — the classic renewal-mechanics confusion',
        "Re-read the outcome-period document twice without a follow-up question",
        "No scenario run — he hasn't seen his renewal options in numbers",
      ],
      suggestedAction: "Call before renewal rates publish (~Aug 13) — walk the mechanics once, plainly.",
      lastSignal: "2026-08-04",
    },
    {
      clientId: "denise-carter",
      clientName: "Denise Carter",
      standing: "watch",
      clarityScore: 55,
      headline: "Disengaged — no reads means no comprehension signal at all",
      signals: [
        "Statements unopened since June 2025; 14 months without a login",
        "Silence is a risk signal, not a comfort signal, ahead of her September anniversary",
      ],
      suggestedAction: "Re-engagement check-in this month; lead with one plain-language statement highlight.",
      lastSignal: "2026-07-30",
    },
    {
      clientId: "james-carol-ortiz",
      clientName: "James & Carol Ortiz",
      standing: "watch",
      clarityScore: 63,
      headline: "Understand the product; beneficiary paperwork is the gap",
      signals: ["Shares still list a deceased sibling at 10% — flagged at last review, not yet fixed"],
      suggestedAction: "Five-minute designation fix — offer to do it together on your next call.",
      lastSignal: "2026-07-18",
    },
    {
      clientId: "patricia-nguyen",
      clientName: "Patricia Nguyen",
      standing: "clear",
      clarityScore: 84,
      headline: "Comfortable; reading her renewal notices without friction",
      signals: ["Opened the rate-renewal notice and closed it without a question"],
      suggestedAction: "Prepare the rate comparison sheet before December; no urgency.",
      lastSignal: "2026-08-02",
    },
  ];

  return [linda, ...staticSignals].sort((a, b) => a.clarityScore - b.clarityScore);
}

export function buildAdvisorDashboard(state: AdvisorLiveState) {
  const gapClosed = beneficiaryGapClosed(state.requests);
  const sharedScenarios = state.scenarios.filter((s) => s.sharedWithAdvisor);
  const openReqs = state.requests.filter((r) => !["completed", "cancelled"].includes(r.status));
  const lindaQuestions = lastUserQuestions(state.conversations);
  const unreadNudges = unreadExplainerNudges(state.sharedExplainers);

  const attentionQueue = [
    ...unreadNudges,
    ...(gapClosed
      ? [
          {
            clientId: CUSTOMER_ID,
            clientName: "Linda Walker",
            reason: "Closed her beneficiary gap today — a good moment to reach out",
            category: "Protection win",
            severity: "info" as const,
            detail:
              "Linda added a contingent beneficiary through the guided flow. A short congratulatory note reinforces the behavior.",
            date: shortDate(new Date()),
          },
        ]
      : [
          {
            clientId: CUSTOMER_ID,
            clientName: "Linda Walker",
            reason: "No contingent beneficiary — $421,850 exposed to probate risk",
            category: "Beneficiary gap",
            severity: "urgent" as const,
            detail:
              "Only one primary beneficiary on file (son, Michael). She has seen the prompt; a nudge from you would likely close it.",
            date: "2026-08-01",
          },
        ]),
    ...(sharedScenarios.length > 0
      ? [
          {
            clientId: CUSTOMER_ID,
            clientName: "Linda Walker",
            reason: `Shared a ${scenarioTitle(sharedScenarios[0]!).toLowerCase()} scenario with you`,
            category: "Shared scenario",
            severity: "warning" as const,
            detail:
              sharedScenarios[0]!.sharedNote ??
              "She wants to talk through the numbers before deciding anything.",
            date: shortDate(sharedScenarios[0]!.createdAt),
          },
        ]
      : []),
    {
      clientId: "harold-simmons",
      clientName: "Harold Simmons",
      reason: "Outcome period ends October 12 — renewal conversation due",
      category: "Renewal window",
      severity: "warning" as const,
      detail: "New cap rates arrive 60 days out. Harold historically decides slowly; start early.",
      date: "2026-08-04",
    },
    {
      clientId: "denise-carter",
      clientName: "Denise Carter",
      reason: "No engagement in 14 months",
      category: "Engagement risk",
      severity: "info" as const,
      detail: "Statements unopened since June 2025. Consider a check-in before her September anniversary.",
      date: "2026-07-30",
    },
  ];

  return {
    advisor: { name: ADVISOR.name, firm: ADVISOR.firm, roleLabel: ADVISOR.roleLabel },
    summary: [
      { label: "Households", value: "140" },
      { label: "Need attention", value: String(attentionQueue.length) },
      { label: "Open service requests", value: String(openReqs.length) },
      { label: "Shared scenarios this week", value: String(sharedScenarios.length) },
    ],
    attentionQueue,
    expirations: [
      {
        clientId: "harold-simmons",
        clientName: "Harold Simmons",
        product: "Shield Level Select, 6-Year",
        date: "2026-10-12",
        detail: "Outcome period ends; renewal rates published ~August 13.",
      },
      {
        clientId: "patricia-nguyen",
        clientName: "Patricia Nguyen",
        product: "Fixed Rate Annuity, 5-Year",
        date: "2026-12-01",
        detail: "Rate guarantee renews; comparison sheet worth preparing.",
      },
    ],
    openRequests: openReqs.map((r) => ({
      clientId: r.customerId,
      clientName: "Linda Walker",
      requestId: r.id,
      intentTitle: r.intentTitle,
      status: r.status,
      ageDays: Math.max(
        0,
        Math.round((Date.now() - r.createdAt.getTime()) / 86_400_000),
      ),
    })),
    scenarioActivity: state.scenarios.map((s) => ({
      clientId: s.customerId,
      clientName: "Linda Walker",
      scenarioTitle: scenarioTitle(s),
      date: shortDate(s.createdAt),
      shared: s.sharedWithAdvisor,
      materiality:
        s.scenarioTypeId === "withdrawal"
          ? "Moderate — first withdrawal exploration this year"
          : s.scenarioTypeId === "income_start_age"
            ? "High — income timing affects lifetime payout"
            : "Informational",
    })),
    beneficiaryGaps: [
      ...(gapClosed
        ? []
        : [
            {
              clientId: CUSTOMER_ID,
              clientName: "Linda Walker",
              detail: "Primary only (son). No contingent on file. Death benefit $421,850.",
            },
          ]),
      {
        clientId: "james-carol-ortiz",
        clientName: "James & Carol Ortiz",
        detail: "Shares still list a deceased sibling at 10% (flagged at last review).",
      },
    ],
    recentQuestions: [
      ...lindaQuestions.map((q) => {
        // Surface the customer's personal note next to the question — the
        // note lives on the handoff row, joined by sourceMessageId (the
        // assistant reply the handoff was created from) so two identically
        // worded questions can never borrow each other's notes.
        const handoff = q.answerId
          ? state.handoffs.find((h) => h.sourceMessageId === q.answerId)
          : undefined;
        return {
          clientId: CUSTOMER_ID,
          clientName: "Linda Walker",
          question: q.question,
          sentiment: "Seeking reassurance",
          date: q.date,
          extraNote: (handoff?.data as { extraNote?: string | null } | undefined)?.extraNote ?? null,
        };
      }),
      {
        clientId: "harold-simmons",
        clientName: "Harold Simmons",
        question: "What happens to my money in October when the period ends?",
        sentiment: "Planning ahead",
        date: "2026-07-22",
      },
    ].slice(0, 5),
    meetings: [
      {
        clientId: CUSTOMER_ID,
        clientName: "Linda Walker",
        date: "2026-08-12",
        topic: "Semi-annual review — her Florida move, income timing, beneficiary follow-up",
        prepared: true,
      },
      {
        clientId: "harold-simmons",
        clientName: "Harold Simmons",
        date: "2026-08-19",
        topic: "Renewal options preview",
        prepared: false,
      },
    ],
    clientActivity: buildClientActivity(state.events),
    bookSignals: buildBookSignals(state.events, state.comprehension, state),
    misunderstoodConcepts: [
      {
        concept: "Ownership change (Aquarian) and guarantees",
        count: 4,
        note: "The August 7 press cycle is driving calls across the book. Talking points are on every client brief: guarantees are obligations of the issuing insurer and do not change with a change of owner.",
      },
      {
        concept: "Benefit base vs. contract value",
        count: 3,
        note: "Linda and two other clients looked this up recently — worth a plain-words explainer in your next newsletter.",
      },
      {
        concept: "Shield timing (applies at period end)",
        count: 2,
        note: "Recurring during decline weeks.",
      },
    ],
    simulatedLabel: SIMULATED,
  };
}

export function listClients(state: AdvisorLiveState) {
  const gapClosed = beneficiaryGapClosed(state.requests);
  return CLIENTS.map((c) =>
    c.clientId === CUSTOMER_ID
      ? {
          ...c,
          flags: [
            ...(gapClosed ? ["Contingent beneficiary added today"] : ["No contingent beneficiary"]),
            "Open address change",
            ...(state.scenarios.some((s) => s.sharedWithAdvisor) ? ["Shared a scenario"] : []),
          ],
        }
      : c,
  );
}

export function buildClientDetail(clientId: string, state: AdvisorLiveState) {
  const client = listClients(state).find((c) => c.clientId === clientId);
  if (!client) return null;

  if (clientId !== CUSTOMER_ID) {
    return buildStaticClientDetail(client);
  }

  const gapClosed = beneficiaryGapClosed(state.requests);
  const lindaQuestions = lastUserQuestions(state.conversations);

  return {
    client,
    contractFacts: [
      { label: "Product", value: CONTRACT.productName },
      { label: "Contract number", value: CONTRACT.contractNumber },
      { label: "Issued", value: "April 1, 2022" },
      { label: "Purchase payment", value: usd(CONTRACT.purchasePayment) },
      { label: "Contract value", value: usd(CONTRACT.contractValue) },
      { label: "Income benefit base", value: usd(CONTRACT.benefitBase) },
      { label: "Strategy", value: "S&P 500 — Shield 10 / Cap 18" },
      { label: "Outcome period ends", value: "March 31, 2028" },
      { label: "Penalty-free available", value: usd(CONTRACT.freeWithdrawalAvailable) },
      { label: "Current withdrawal charge", value: "4% (year 5)" },
    ],
    strategyNarrative:
      "Index sits -7.4% from period start — fully inside her 10% shield. Interim value has held near purchase-plus; no market loss would apply if the period ended today. Fixed account ($82,410) earns 3%. Rider charge $1,345/quarter against a $468,000 base.",
    recentQuestions: [
      ...lindaQuestions.map((q) => ({
        question: q.question,
        date: q.date,
        sentiment: "Seeking reassurance",
        answered: true,
      })),
    ],
    statementSummary:
      "Q2 2026: value essentially flat ($421,840 → $421,850) despite index decline — the statement story she saw framed this as protection working. She opened 'show me the math' and rated clarity 5/5 afterward.",
    scenarioHistory: state.scenarios.map((s) => {
      const r = s.result as ScenarioResultPayload;
      return {
        scenarioId: s.id,
        title: r?.title ?? s.scenarioTypeId,
        date: shortDate(s.createdAt),
        shared: s.sharedWithAdvisor,
        headline: r?.narrative?.split(". ")[0] ?? "Scenario explored",
      };
    }),
    openRequests: state.requests
      .filter((r) => !["completed", "cancelled"].includes(r.status))
      .map((r) => ({
        requestId: r.id,
        intentTitle: r.intentTitle,
        status: r.status,
        nextAction: r.nextAction,
        date: shortDate(r.createdAt),
      })),
    sharedContext: [
      ...state.scenarios
        .filter((s) => s.sharedWithAdvisor)
        .map((s) => ({
          label: `Shared scenario: ${scenarioTitle(s)}`,
          detail:
            s.sharedNote ??
            "Shared with consent from the scenario explorer.",
          sharedAt: shortDate(s.createdAt),
        })),
      ...state.handoffs.map((h) => {
        const d = h.data as { question?: string; summary?: string };
        return {
          label: `Handoff brief: ${d.question ?? "question"}`,
          detail: d.summary ?? "Full context brief generated.",
          sharedAt: shortDate(h.createdAt),
        };
      }),
    ],
    productRules: [
      { rule: "Free withdrawals: 5% of anniversary value per contract year ($21,092 available now).", source: REFS.freeWithdrawal() },
      { rule: "Excess withdrawals carry a 4% charge in year 5; charges end after March 2028.", source: REFS.surrender() },
      { rule: "Any withdrawal reduces the benefit base proportionally — permanent.", source: REFS.excessWithdrawals() },
      { rule: "Income at 67 pays 5.40% of base; 5.55% at 68; 5.85% at 70+.", source: REFS.payoutRates() },
    ],
    meetingBrief: {
      agenda: [
        "Acknowledge what she's already done digitally (statement review, withdrawal scenario" +
          (gapClosed ? ", beneficiary fix)" : ")"),
        "Florida move: state tax withholding + paperwork timing",
        "Granddaughter's tuition: withdrawal vs. waiting for March 2028 (no charge)",
        "Income timing: she's 67 — walk the 67/68/70 comparison she hasn't run yet",
        ...(gapClosed ? [] : ["Beneficiary gap: five-minute fix, do it together in the meeting"]),
      ],
      talkingPoints: [
        "Her shield is doing exactly what she bought it for — the -7.4% index sits fully inside it.",
        "Her withdrawal scenario showed a $356 charge on $30k-level amounts; waiting 20 months makes any withdrawal charge-free.",
        "A tuition gift after March 2028 also avoids the benefit-base haircut landing on top of a charge.",
        "She rates her own understanding much higher after the explainers — lean on the same plain-language framing.",
        ...TRANSITION.advisorTalkingPoints,
      ],
      sensitivities: [
        "Widowed 2019; sole financial decision-maker and carries that weight.",
        "News-cycle anxiety spikes — reassure with contract facts, not market predictions.",
        "Strong relationship with daughter Sarah (Sarasota) — the move is about family.",
      ],
      preparedAt: new Date().toISOString(),
    },
    serviceCaseBrief: {
      summary:
        "Address change to Sarasota, FL (BH-2026-084213) submitted July 28; awaiting identity verification. All other servicing normal.",
      verificationStatus: "Pending — one step remaining (state-change policy AC-114)",
      history: [
        "Jul 28 — submitted online with effective date Aug 15",
        "Jul 29 — verification requested automatically",
      ],
      openItems: [
        "Identity verification (online or phone)",
        "State tax withholding forms will regenerate after the change",
      ],
    },
    suggestedTopics: [
      "Does her Florida residency change anything for state tax withholding?",
      "Pre-book the income-timing conversation for early 2027",
      "Renewal strategy preferences ahead of March 2028",
    ],
    sharedExplainers: summarizeSharedExplainers(state.sharedExplainers),
  };
}

function buildStaticClientDetail(client: (typeof CLIENTS)[number]) {
  const isHarold = client.clientId === "harold-simmons";
  return {
    client,
    contractFacts: [
      { label: "Product", value: client.product },
      { label: "Contract value", value: client.contractValue },
      { label: "Status", value: client.status },
    ],
    strategyNarrative: isHarold
      ? "Six-year outcome period concludes October 12, 2026. Index return currently +11.2% from his period start; on track to credit near his 14% cap if levels hold."
      : "No unusual activity. Standard servicing posture.",
    recentQuestions: isHarold
      ? [
          {
            question: "What happens to my money in October when the period ends?",
            date: "2026-07-22",
            sentiment: "Planning ahead",
            answered: true,
          },
        ]
      : [],
    statementSummary: "Latest statement delivered on schedule; no explainer views recorded.",
    scenarioHistory: [],
    openRequests: [],
    sharedContext: [],
    productRules: [
      {
        rule: "Renewal elections must be received before the outcome period end date.",
        source: REFS.outcomePeriod(),
      },
    ],
    meetingBrief: {
      agenda: isHarold
        ? ["Renewal options preview", "Compare new cap rates when published (~Aug 13)", "Income needs check-in"]
        : ["Annual review scheduling"],
      talkingPoints: isHarold
        ? [
            "He is positioned to lock in a gain; frame renewal as a fresh six-year decision, not a rollover default.",
            ...TRANSITION.advisorTalkingPoints,
          ]
        : ["Re-engagement outreach; statements unopened.", ...TRANSITION.advisorTalkingPoints],
      sensitivities: isHarold ? ["Decides slowly; dislikes feeling rushed near deadlines."] : [],
      preparedAt: new Date().toISOString(),
    },
    serviceCaseBrief: {
      summary: "No open service cases.",
      verificationStatus: "n/a",
      history: [],
      openItems: [],
    },
    suggestedTopics: isHarold
      ? ["Renewal rate expectations", "Partial income start at 73?"]
      : ["Re-engagement", "Beneficiary review"],
    sharedExplainers: [],
  };
}

/* ------------------------------------------------------------------ */
/* Client explanation generator                                        */
/* ------------------------------------------------------------------ */

const DISCLOSURES = [
  "For educational purposes only — not financial, tax, or legal advice.",
  "Guarantees are backed by the claims-paying ability of the issuing company.",
  "Withdrawals may reduce living and death benefits and may be taxable; consult a tax professional.",
  "This explanation is based on synthetic demonstration data and the client's contract documents as cited.",
  "Review for accuracy and suitability before sending. You remain responsible for all client communications.",
];

export function buildClientExplanation(topic: string, audienceNote: string | undefined) {
  const t = topic.toLowerCase();
  let plainExplanation: string;
  let sources: SourceRef[];
  let agenda: string[];

  if (/withdraw|tuition|cash|money out/.test(t)) {
    plainExplanation =
      "Linda, you asked what taking money out would actually mean, so here it is in plain terms. Every contract year you can withdraw up to $21,092 with no charge at all — that's your penalty-free amount, and you haven't used any of it. If you take more than that this year, only the portion above $21,092 would carry a 4% charge, and that charge disappears completely after March 2028. One thing most people don't realize: any withdrawal also lowers the base your future lifetime income would be calculated from, by the same percentage. None of this is a recommendation either way — it means you get to decide with the full picture in front of you.";
    sources = [REFS.freeWithdrawal(), REFS.surrender(), REFS.excessWithdrawals()];
    agenda = [
      "What the penalty-free amount covers ($21,092 this year)",
      "Exactly what a larger withdrawal would cost today vs. after March 2028",
      "The effect on your future income base, in dollars",
      "Timing options that fit the tuition schedule",
    ];
  } else if (/income|start payments|retire/.test(t)) {
    plainExplanation =
      "Linda, here's how your lifetime income works, without the jargon. Your contract tracks a number called the benefit base — it's $468,000 today, it grows every April, and market drops can't shrink it. Whenever you decide to start income, your yearly payment is that base multiplied by a rate set by your age at the time: 5.40% now at 67 (about $25,270 a year), 5.55% at 68, or 5.85% at 70. Waiting means a bigger check but fewer years of checks — there's no universally right answer, which is exactly why this is a conversation and not a form.";
    sources = [REFS.benefitBase(), REFS.payoutRates(), REFS.incomeStart()];
    agenda = [
      "Benefit base vs. contract value — the two-numbers confusion, settled",
      "Your actual income at 67 / 68 / 70, side by side",
      "What starting income changes (and what it doesn't)",
      "How this coordinates with Social Security and the Florida move",
    ];
  } else if (/beneficiar|estate|probate|family/.test(t)) {
    plainExplanation =
      "Linda, one housekeeping item worth five minutes. Right now Michael is your only beneficiary. If anything ever prevented him from receiving the benefit, your annuity would be paid to your estate — which usually means probate: months of delay and legal costs your family would have to manage. Naming a contingent (backup) beneficiary closes that gap entirely, and it can be done online in about five minutes. It doesn't change anything for Michael — he remains first in line, exactly as you set it up.";
    sources = [REFS.beneficiary(), REFS.deathBenefit()];
    agenda = [
      "How the death benefit passes today",
      "What probate would mean in practice",
      "Adding Sarah as contingent — the five-minute version",
      "A yearly designations check-in",
    ];
  } else if (/shield|market|protect|drop|decline/.test(t)) {
    plainExplanation =
      "Linda, you asked whether the market news affects you, so let me put your protection in plain words. Your contract measures the market exactly once — on March 31, 2028 — not every day in between. On that date, if the index is down 10% or less from where you started, you lose nothing to the market. It's currently down 7.4%, which is inside that protection. And if the index finishes up instead, you're credited the gain, up to 18%. The daily headlines are noise for your contract; the only date that counts is already on your calendar.";
    sources = [REFS.shield(), REFS.cap(), REFS.outcomePeriod()];
    agenda = [
      "The one date that matters: March 31, 2028",
      "How the 10% shield absorbs the current decline",
      "What different market finishes would mean, in dollars",
      "Why daily statements move even when you're protected",
    ];
  } else {
    plainExplanation =
      "Linda, here's the one-page picture of what you own. In April 2022 you put $400,000 into an annuity designed for one job: protecting retirement savings. Today it's worth $421,850. It shields you from the first 10% of any market loss (measured once, in March 2028), it can credit growth up to 18%, and it carries a guarantee that can pay you income for life — calculated from a protected base of $468,000 that market drops can't touch. You can take up to $21,092 out each year with no charge. That's the whole machine; everything else is detail we can walk through whenever you like.";
    sources = [REFS.shield(), REFS.cap(), REFS.benefitBase(), REFS.freeWithdrawal()];
    agenda = [
      "What you own and why you bought it",
      "The protection, the growth potential, the income guarantee",
      "What's available to you each year",
      "Questions you want answered before March 2028",
    ];
  }

  const audienceLine = audienceNote ? ` (Tailored: ${audienceNote})` : "";

  return {
    id: `expl-${Date.now()}`,
    topic,
    plainExplanation,
    emailDraft: `Subject: The plain-English version, as promised\n\nHi Linda,\n\nAfter our last conversation I wrote up the explanation you asked about, in normal words.${audienceLine}\n\n${plainExplanation}\n\nIf anything in there raises a question, reply here or call me directly — and we can go through it together at your review on August 12.\n\nWarmly,\n${ADVISOR.name}\n${ADVISOR.firm}\n${ADVISOR.phone}`,
    meetingAgenda: agenda,
    onePageSummary: plainExplanation,
    shareableTitle: `In plain words: ${topic}`,
    preparedBy: {
      name: ADVISOR.name,
      firm: ADVISOR.firm,
      phone: ADVISOR.phone,
      roleLabel: ADVISOR.roleLabel,
    },
    disclosures: DISCLOSURES,
    sources,
    generatedAt: new Date().toISOString(),
    approvalNote:
      "Draft generated from cited contract sections. Review every figure and the framing for suitability before sending — this tool never sends anything on your behalf.",
  };
}
