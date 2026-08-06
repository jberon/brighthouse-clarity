/**
 * Executive CX intelligence — synthetic baseline aggregates.
 * All figures are simulated. Live demo interactions (interaction_events)
 * are blended into the overview's live signals strip by the route.
 */

export const SIMULATED_LABEL = "Simulated data — illustrative, not actual results";

export const OVERVIEW_STATIC = {
  headline: {
    title: "Comprehension is the leading indicator this quarter",
    detail:
      "Customers who used a plain-English explainer before calling resolved issues in one contact 2.4x more often. The largest remaining friction: beneficiary updates started but abandoned at the verification step.",
  },
  metrics: [
    {
      id: "m-comprehension",
      label: "Comprehension lift (self-reported)",
      value: "+41 pts",
      change: "+6 pts vs. last quarter",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Average clarity rating moved from 2.1 to 4.2 (of 5) after explainer views.",
      category: "Understanding",
    },
    {
      id: "m-selfservice",
      label: "Digital self-service completion",
      value: "68%",
      change: "+19 pts",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Share of started service requests completed without a phone call.",
      category: "Effort",
    },
    {
      id: "m-repeat",
      label: "Repeat-contact rate",
      value: "11.4%",
      change: "−32% relative",
      trend: "down" as const,
      tone: "positive" as const,
      detail: "Customers needing a second contact for the same issue within 14 days.",
      category: "Effort",
    },
    {
      id: "m-handle",
      label: "Avg. call handle time (context-carried)",
      value: "8:10",
      change: "−3:40",
      trend: "down" as const,
      tone: "positive" as const,
      detail: "Calls that arrived with a handoff brief vs. 11:50 without.",
      category: "Cost",
    },
    {
      id: "m-trust",
      label: "Trust index (post-interaction)",
      value: "78",
      change: "+18",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Composite of confidence, fairness, and 'they know me' scores.",
      category: "Trust",
    },
    {
      id: "m-adoption",
      label: "Clarity layer adoption",
      value: "61%",
      change: "+9 pts",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Share of active owners using explainers, scenarios, or the assistant monthly.",
      category: "Adoption",
    },
    {
      id: "m-beneficiary",
      label: "Beneficiary gaps closed",
      value: "44%",
      change: "+44 pts from baseline",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Of owners shown a missing-designation prompt, share who completed the update.",
      category: "Protection",
    },
    {
      id: "m-anxiety",
      label: "Anxiety-driven call volume",
      value: "−27%",
      change: "during market decline weeks",
      trend: "down" as const,
      tone: "positive" as const,
      detail: "'Am I losing money?' call category vs. prior decline of similar depth.",
      category: "Cost",
    },
  ],
  topIntents: [
    { intent: "Understand statement change", count: 4210, completionRate: "91%", trend: "+12%" },
    { intent: "Withdrawal estimate", count: 2864, completionRate: "83%", trend: "+21%" },
    { intent: "Beneficiary review or update", count: 1922, completionRate: "64%", trend: "+44%" },
    { intent: "Income start exploration", count: 1738, completionRate: "77%", trend: "+9%" },
    { intent: "Address / contact change", count: 1503, completionRate: "72%", trend: "+3%" },
  ],
  misunderstoodTerms: [
    { term: "Benefit base vs. contract value", lookups: 3120, clarityGain: "+2.4 pts" },
    { term: "Interim value", lookups: 2287, clarityGain: "+1.9 pts" },
    { term: "Shield rate timing (period end)", lookups: 2051, clarityGain: "+2.1 pts" },
    { term: "Free withdrawal amount", lookups: 1544, clarityGain: "+1.7 pts" },
    { term: "Surrender charge schedule", lookups: 1210, clarityGain: "+1.6 pts" },
  ],
  escalationReasons: [
    { reason: "Verification required (identity / state change)", count: 341, share: "29%" },
    { reason: "Tax implications beyond documents", count: 264, share: "22%" },
    { reason: "Decision support requested (advice boundary)", count: 231, share: "20%" },
    { reason: "Trust-owned / legal review", count: 187, share: "16%" },
    { reason: "Complaint or dissatisfaction", count: 152, share: "13%" },
  ],
};

export const FUNNEL = {
  simulatedLabel: SIMULATED_LABEL,
  stages: [
    {
      stage: "visited",
      label: "Visited the clarity layer",
      count: 18240,
      conversionFromPrevious: "—",
      dropoffNote: "Monthly active contract owners in the simulated cohort.",
    },
    {
      stage: "understood",
      label: "Viewed a plain-English explainer",
      count: 13130,
      conversionFromPrevious: "72%",
      dropoffNote: "Strongest entry: statement explainer after quarterly email.",
    },
    {
      stage: "explored",
      label: "Ran a what-if scenario",
      count: 7090,
      conversionFromPrevious: "54%",
      dropoffNote: "Withdrawal and income-timing scenarios dominate.",
    },
    {
      stage: "started",
      label: "Started a service action",
      count: 4104,
      conversionFromPrevious: "58%",
      dropoffNote: "Biggest drop: users who wanted reassurance, not action — working as intended.",
    },
    {
      stage: "completed",
      label: "Completed digitally",
      count: 2791,
      conversionFromPrevious: "68%",
      dropoffNote: "Verification steps cause 61% of abandonment here.",
    },
    {
      stage: "confirmed",
      label: "Confirmed understanding afterward",
      count: 2456,
      conversionFromPrevious: "88%",
      dropoffNote: "Post-action clarity check averaged 4.3 of 5.",
    },
  ],
  segments: [
    { segment: "Age 70+", completionRate: "61%", note: "Higher call preference after step 2; Call Ready cards close the gap." },
    { segment: "Age 60–69", completionRate: "73%", note: "Highest scenario usage of any band." },
    { segment: "Under 60", completionRate: "78%", note: "Most likely to complete beneficiary updates end-to-end." },
    { segment: "Advisor-assisted", completionRate: "81%", note: "Shared scenarios correlate with completion." },
  ],
};

export const FRICTION = {
  simulatedLabel: SIMULATED_LABEL,
  dimensions: [
    {
      dimension: "By journey",
      rows: [
        {
          segment: "Beneficiary update",
          effortScore: "3.1 / 5",
          repeatContactRate: "14%",
          completionRate: "64%",
          note: "Verification step abandonment; spousal-consent confusion in community-property states.",
          tone: "negative" as const,
        },
        {
          segment: "Statement understanding",
          effortScore: "1.6 / 5",
          repeatContactRate: "6%",
          completionRate: "91%",
          note: "Best-performing journey since before/after comparison shipped.",
          tone: "positive" as const,
        },
        {
          segment: "Withdrawal",
          effortScore: "2.2 / 5",
          repeatContactRate: "9%",
          completionRate: "83%",
          note: "Estimate-first flow reduced 'surprised by charge' complaints 71%.",
          tone: "positive" as const,
        },
        {
          segment: "Income election",
          effortScore: "2.9 / 5",
          repeatContactRate: "12%",
          completionRate: "77%",
          note: "Rate-lock finality drives healthy specialist escalation — by design.",
          tone: "neutral" as const,
        },
        {
          segment: "Address change (state-to-state)",
          effortScore: "3.4 / 5",
          repeatContactRate: "17%",
          completionRate: "72%",
          note: "Tax-form implications poorly explained at intake; verification callbacks slow.",
          tone: "negative" as const,
        },
      ],
    },
    {
      dimension: "By age band",
      rows: [
        {
          segment: "Under 60",
          effortScore: "1.9 / 5",
          repeatContactRate: "7%",
          completionRate: "78%",
          note: "Prefers fully digital; rarely opens Call Ready cards.",
          tone: "positive" as const,
        },
        {
          segment: "60–69",
          effortScore: "2.1 / 5",
          repeatContactRate: "8%",
          completionRate: "73%",
          note: "Highest engagement with 'show me the math'.",
          tone: "positive" as const,
        },
        {
          segment: "70–79",
          effortScore: "2.6 / 5",
          repeatContactRate: "12%",
          completionRate: "61%",
          note: "Simplify-this-page usage 3x average; larger type setting sticky.",
          tone: "neutral" as const,
        },
        {
          segment: "80+",
          effortScore: "3.0 / 5",
          repeatContactRate: "15%",
          completionRate: "48%",
          note: "Authorized-party involvement in 44% of journeys; consent flows matter most here.",
          tone: "negative" as const,
        },
      ],
    },
    {
      dimension: "By channel",
      rows: [
        {
          segment: "Digital only",
          effortScore: "1.8 / 5",
          repeatContactRate: "6%",
          completionRate: "82%",
          note: "Highest satisfaction when no verification step required.",
          tone: "positive" as const,
        },
        {
          segment: "Digital → phone (with brief)",
          effortScore: "2.0 / 5",
          repeatContactRate: "7%",
          completionRate: "88%",
          note: "Handoff briefs cut handle time 3:40 and repeat explanation to near zero.",
          tone: "positive" as const,
        },
        {
          segment: "Digital → phone (no brief)",
          effortScore: "3.6 / 5",
          repeatContactRate: "19%",
          completionRate: "71%",
          note: "The 'explain it all again' experience — the cost of losing context.",
          tone: "negative" as const,
        },
        {
          segment: "Phone only",
          effortScore: "2.8 / 5",
          repeatContactRate: "13%",
          completionRate: "74%",
          note: "Older cohorts; agents now send explainer links post-call.",
          tone: "neutral" as const,
        },
      ],
    },
  ],
};

export const VOICE = {
  simulatedLabel: SIMULATED_LABEL,
  themes: [
    {
      id: "vt-relief",
      theme: "Relief after understanding",
      volume: 2140,
      sentiment: "Positive",
      movement: "+38% QoQ",
      insight:
        "The single most common post-explainer emotion. Customers describe years of statements they never opened; one clear sentence changes their relationship with the product.",
      quotes: [
        {
          quote: "For the first time since I bought this thing, I actually know what I own.",
          context: "After contract plain-English view",
          journeyId: "jr-2201",
        },
        {
          quote: "The market dropped and my statement told me why I was still okay. I didn't call anyone. I didn't lose sleep.",
          context: "Statement explainer, decline week",
          journeyId: "jr-2148",
        },
      ],
    },
    {
      id: "vt-shield-timing",
      theme: "Shield timing confusion",
      volume: 1476,
      sentiment: "Mixed",
      movement: "−12% QoQ",
      insight:
        "Customers expect the shield to apply daily. The 'measured once, at period end' concept needs repetition across surfaces; scenario explorer views correlate with resolution.",
      quotes: [
        {
          quote: "So the 10% protection only counts on one day in 2028? That's the part nobody told me.",
          context: "Assistant question",
          journeyId: "jr-2093",
        },
      ],
    },
    {
      id: "vt-basevalue",
      theme: "Benefit base vs. contract value",
      volume: 1235,
      sentiment: "Mixed",
      movement: "−18% QoQ",
      insight:
        "The most persistent terminology confusion in the product. Side-by-side definition cards cut repeat lookups nearly in half.",
      quotes: [
        {
          quote: "I thought I had $468,000. Finding out I can't withdraw that number was a shock — the explainer softened it, but earlier would be better.",
          context: "Comprehension check comment",
          journeyId: "jr-2114",
        },
      ],
    },
    {
      id: "vt-beneficiary",
      theme: "Beneficiary anxiety",
      volume: 918,
      sentiment: "Anxious → resolved",
      movement: "+9% QoQ",
      insight:
        "Prompted by estate conversations and news events. The 'what would my family receive' scenario converts anxiety into completed updates better than any notice campaign.",
      quotes: [
        {
          quote: "I had no idea my daughter wasn't listed anywhere. Fixed it in five minutes at my kitchen table.",
          context: "After beneficiary workflow",
          journeyId: "jr-2167",
        },
      ],
    },
    {
      id: "vt-repeat",
      theme: "Repeating themselves to service",
      volume: 704,
      sentiment: "Negative",
      movement: "−31% QoQ",
      insight:
        "The classic complaint — falling fast where handoff briefs are used. Every remaining instance maps to a channel without brief support.",
      quotes: [
        {
          quote: "Third person, third time telling the whole story from the beginning.",
          context: "Post-call survey, no-brief path",
          journeyId: "jr-2032",
        },
      ],
    },
  ],
};

export const OPPORTUNITIES = [
  {
    id: "opp-verification",
    title: "Streamline identity verification for service requests",
    description:
      "Verification is the single largest abandonment point (61% of digital drop-off) and the top escalation reason. In-session verification with fallback scheduling would recover most of it.",
    volume: "~4,100 requests/quarter hit a verification step",
    effort: "High customer effort today (callbacks, waiting)",
    repeatContact: "Drives 29% of escalations",
    emotionalSeverity: "Moderate — frustration, stalled momentum",
    risk: "Medium — identity controls must not weaken",
    digitalPotential: "High",
    operationalCost: "$310K/quarter in callback handling (simulated)",
    complexity: "Medium — vendor integration + policy review",
    score: 92,
    recommendedAction: "Pilot in-session verification for address and bank changes next quarter.",
    estimatedImpact: "+14 pts digital completion; −22% verification callbacks",
    owner: "Service Ops + Security",
    simulatedLabel: SIMULATED_LABEL,
  },
  {
    id: "opp-beneficiary",
    title: "Proactive beneficiary gap campaign",
    description:
      "31% of contracts in the simulated block lack a contingent beneficiary. The in-context prompt converts at 44%; a targeted campaign extends it to owners who never log in.",
    volume: "~38,000 contracts with a gap",
    effort: "Low — five-minute guided flow exists",
    repeatContact: "Low",
    emotionalSeverity: "High when discovered at claim time — irreversible",
    risk: "Low",
    digitalPotential: "High",
    operationalCost: "Claim-time probate escalations avg. $2,400 each (simulated)",
    complexity: "Low — campaign + existing flow",
    score: 88,
    recommendedAction: "Quarterly statement insert + advisor queue flag for every gap.",
    estimatedImpact: "Close 12,000+ gaps in 12 months",
    owner: "Lifecycle Marketing + Distribution",
    simulatedLabel: SIMULATED_LABEL,
  },
  {
    id: "opp-shield-timing",
    title: "Teach shield timing before customers discover it",
    description:
      "The 'measured once at period end' concept is the top comprehension gap and a trust risk when discovered late. Embed the one-line explanation everywhere the shield is mentioned.",
    volume: "~2,050 lookups/quarter, 1,476 VoC mentions",
    effort: "Low",
    repeatContact: "Moderate driver",
    emotionalSeverity: "High during declines ('I thought I was protected daily')",
    risk: "Low",
    digitalPotential: "High",
    operationalCost: "Est. 900 avoidable calls/quarter (simulated)",
    complexity: "Low — content change",
    score: 81,
    recommendedAction: "Ship the timing sentence into statements, Today cards, and advisor scripts.",
    estimatedImpact: "−35% shield-timing repeat questions",
    owner: "Content + Compliance",
    simulatedLabel: SIMULATED_LABEL,
  },
  {
    id: "opp-income-preview",
    title: "Income election preview pack",
    description:
      "Income starts are healthy escalations, but 40% of specialist calls repeat the same three explanations. A pre-call preview (rates, tradeoffs, personalized table) shortens calls and improves decisions.",
    volume: "~1,700 explorations/quarter",
    effort: "Medium today",
    repeatContact: "12% repeat rate",
    emotionalSeverity: "Moderate — rate-lock anxiety",
    risk: "Medium — must stay educational, not advisory",
    digitalPotential: "Medium (election stays human)",
    operationalCost: "Specialist queue at 87% utilization",
    complexity: "Medium",
    score: 74,
    recommendedAction: "Auto-attach the income comparison scenario to every specialist booking.",
    estimatedImpact: "−8 min per election call; higher decision confidence",
    owner: "Specialist Desk",
    simulatedLabel: SIMULATED_LABEL,
  },
  {
    id: "opp-authorized",
    title: "Family & authorized-party experience",
    description:
      "44% of 80+ journeys involve a family member with no legitimate digital lane, pushing them into account sharing or long calls. A consented, permissioned view is both a service and a security win.",
    volume: "~900 assisted journeys/quarter (80+ cohort)",
    effort: "High for families today",
    repeatContact: "15% repeat rate in cohort",
    emotionalSeverity: "High — caregiving stress",
    risk: "Medium — consent and elder-protection controls",
    digitalPotential: "Medium",
    operationalCost: "Longest average handle times of any cohort",
    complexity: "High — legal + product",
    score: 69,
    recommendedAction: "Design consented family-view pilot with compliance in the room from day one.",
    estimatedImpact: "−20% assisted-call volume in 80+ cohort",
    owner: "Product + Legal",
    simulatedLabel: SIMULATED_LABEL,
  },
  {
    id: "opp-statement-push",
    title: "Push statement stories, not statement PDFs",
    description:
      "The statement explainer is the best-performing surface, but only reaches customers who log in. Delivering the one-sentence story by email/text with a deep link doubles its reach.",
    volume: "180,000 statements/quarter",
    effort: "Low",
    repeatContact: "Statement confusion drives 6% repeats",
    emotionalSeverity: "Low-moderate",
    risk: "Low — content is already compliant",
    digitalPotential: "High",
    operationalCost: "Statement-week call spikes +40%",
    complexity: "Low",
    score: 66,
    recommendedAction: "A/B the statement story email against the current 'your statement is ready' notice.",
    estimatedImpact: "−18% statement-week call spike",
    owner: "Lifecycle Marketing",
    simulatedLabel: SIMULATED_LABEL,
  },
];

export const ADVISOR_CHANNEL = {
  simulatedLabel: SIMULATED_LABEL,
  headline: {
    title: "The channel is the customer, too",
    detail:
      "Brighthouse distributes through independent financial professionals — Clarity succeeds only if it makes their book easier to serve. Adoption below is the channel's verdict.",
  },
  stats: [
    {
      id: "adv-active",
      label: "Advisors active monthly",
      value: "2,847",
      change: "69% of 4,120 appointed",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "1,904 weekly active. The attention queue is the most common entry point.",
    },
    {
      id: "adv-coverage",
      label: "Book coverage",
      value: "58%",
      change: "+16 pts QoQ",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Share of in-force contracts in the simulated block served by a Clarity-active advisor.",
    },
    {
      id: "adv-completion",
      label: "Advisor-assisted completion",
      value: "81%",
      change: "vs. 68% self-serve",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Shared scenarios are the strongest completion correlate anywhere in the funnel.",
    },
    {
      id: "adv-response",
      label: "Median response to a client share",
      value: "1.4 days",
      change: "−2.1 days vs. email-first baseline",
      trend: "down" as const,
      tone: "positive" as const,
      detail: "Attention queue plus one-click composer — and the advisor stays the sender.",
    },
    {
      id: "adv-prep",
      label: "Prep time per client conversation",
      value: "12 min",
      change: "−23 min with shared context",
      trend: "down" as const,
      tone: "positive" as const,
      detail: "Consented context replaces re-discovery. Advisors report reallocating time to planning.",
    },
    {
      id: "adv-nps",
      label: "Advisor NPS for Clarity",
      value: "+62",
      change: "+18 QoQ",
      trend: "up" as const,
      tone: "positive" as const,
      detail: "Top verbatim: 'My clients stopped calling me scared.'",
    },
  ],
  note: "Advisor analytics live in the same governance frame as customer data — every access is logged, and clients control what is shared.",
};

export const JOURNEYS = [
  {
    id: "jr-2148",
    personaLabel: "Owner, protection-focused",
    ageBand: "65–69",
    channel: "Digital only",
    startedAt: "Statement email → explainer",
    outcome: "Resolved without contact; clarity 5/5",
    tone: "positive" as const,
    steps: [
      { time: "0:00", event: "Opened statement story", detail: "Headline: value held steady despite index decline" },
      { time: "0:41", event: "Expanded 'show me the math'", detail: "Viewed all four value-change components" },
      { time: "2:10", event: "Ran market-drop scenario", detail: "Tested −15% assumption against shield" },
      { time: "4:02", event: "Comprehension check", detail: "Before: 2 → After: 5" },
    ],
    anonymizedNote: "Synthetic journey assembled from simulated event patterns; no real customer data.",
  },
  {
    id: "jr-2167",
    personaLabel: "Owner, family-motivated",
    ageBand: "60–64",
    channel: "Digital only",
    startedAt: "Today screen prompt",
    outcome: "Contingent beneficiary added in 5 min",
    tone: "positive" as const,
    steps: [
      { time: "0:00", event: "Saw beneficiary gap card", detail: "'One thing needs your attention'" },
      { time: "0:32", event: "Ran 'what would my family receive'", detail: "Saw probate path without contingent" },
      { time: "1:50", event: "Started guided update", detail: "Daughter added as contingent, 100%" },
      { time: "4:47", event: "Confirmation issued", detail: "Tracker + advisor notified" },
    ],
    anonymizedNote: "Synthetic journey assembled from simulated event patterns; no real customer data.",
  },
  {
    id: "jr-2093",
    personaLabel: "Owner, anxious during decline",
    ageBand: "70–74",
    channel: "Digital → phone (with brief)",
    startedAt: "Direct login during market decline week",
    outcome: "One call, resolved; trust score +2",
    tone: "neutral" as const,
    steps: [
      { time: "0:00", event: "Asked assistant about shield timing", detail: "'Protection only counts in 2028?'" },
      { time: "1:22", event: "Read cited contract section", detail: "Shield Rate, p. 14" },
      { time: "3:05", event: "Requested human handoff", detail: "Brief generated with full context" },
      { time: "0:00+1d", event: "Specialist call", detail: "8 minutes; no re-explanation needed" },
    ],
    anonymizedNote: "Synthetic journey assembled from simulated event patterns; no real customer data.",
  },
  {
    id: "jr-2032",
    personaLabel: "Owner, service friction case",
    ageBand: "75–79",
    channel: "Phone only",
    startedAt: "Statement week call",
    outcome: "Three transfers; repeat contact within 14 days",
    tone: "negative" as const,
    steps: [
      { time: "0:00", event: "Called about value change", detail: "No prior explainer view" },
      { time: "0:09", event: "Transferred twice", detail: "Explained situation three times" },
      { time: "0:26", event: "Partial resolution", detail: "Rider charge question unanswered" },
      { time: "11d", event: "Called again", detail: "Same topic — the cost of lost context" },
    ],
    anonymizedNote: "Synthetic journey assembled from simulated event patterns; no real customer data.",
  },
];

/** Map raw interaction event types to friendly live-signal labels. */
export function liveSignalLabel(eventType: string, route: string | null): { event: string; detail: string; tone: "positive" | "negative" | "neutral" } {
  switch (eventType) {
    case "page_view":
      return { event: "Screen viewed", detail: route ?? "unknown", tone: "neutral" };
    case "scenario_run":
      return { event: "Scenario explored", detail: "Deterministic estimate generated", tone: "positive" };
    case "scenario_shared":
      return { event: "Scenario shared with advisor", detail: "Consented context transfer", tone: "positive" };
    case "request_created":
      return { event: "Service request started", detail: "Guided digital workflow", tone: "positive" };
    case "request_submitted":
      return { event: "Service request submitted", detail: "Confirmation number issued", tone: "positive" };
    case "message_sent":
      return { event: "Assistant question asked", detail: "Grounded answer with citations", tone: "neutral" };
    case "assistant_refusal":
      return { event: "Assistant declined (out of scope)", detail: "Human path offered", tone: "neutral" };
    case "handoff_created":
      return { event: "Human handoff brief created", detail: "Context carried forward", tone: "positive" };
    case "comprehension_recorded":
      return { event: "Clarity check-in recorded", detail: "Before/after comprehension", tone: "positive" };
    case "consent_updated":
      return { event: "Consent preference updated", detail: "Permission change logged", tone: "neutral" };
    case "demo_reset":
      return { event: "Demo environment reset", detail: "Synthetic data reseeded", tone: "neutral" };
    default:
      return { event: eventType, detail: route ?? "", tone: "neutral" };
  }
}
