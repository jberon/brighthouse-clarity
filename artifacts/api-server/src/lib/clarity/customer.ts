/**
 * Builders for Linda's customer surfaces. These blend the fixed synthetic
 * world with live demo state (service requests, scenarios) so that actions
 * taken during a session visibly change Today, Contract, and Profile.
 */
import type {
  ConsentRow,
  ScenarioRow,
  ServiceRequestRow,
  SharedExplainerRow,
  TransitionUpdateRow,
} from "@workspace/db";
import {
  ADVISOR,
  CONTRACT,
  CUSTOMER_ID,
  LINDA_CONTACT,
  PROTOTYPE_LABEL,
  REFS,
  STATEMENTS,
  TRANSITION,
  daysBetween,
  longDate,
  todayIso,
  usd,
  plainPct,
} from "./world";
import { SUGGESTED_QUESTIONS } from "./assistant";

/* ------------------------------------------------------------------ */
/* Live-state helpers                                                  */
/* ------------------------------------------------------------------ */

/**
 * Days a shared explainer may sit unread before both sides get a nudge:
 * the advisor's attention queue and Linda's own Today view use the same
 * threshold so the two reminders always agree.
 */
export const UNREAD_EXPLAINER_THRESHOLD_DAYS = 3;

export function daysSinceShared(d: Date): number {
  return Math.floor((Date.now() - d.getTime()) / 86_400_000);
}

export interface LiveState {
  requests: ServiceRequestRow[];
  scenarios: ScenarioRow[];
  sharedExplainers: SharedExplainerRow[];
  transitionUpdates: TransitionUpdateRow[];
}

/**
 * Summary shape shared by the advisor's "sent to client" status list and the
 * customer's explainer inbox — including the read-receipt state the advisor
 * watches for. Dates are real timestamps: shares are live actions, and only
 * the synthetic story is frozen in time.
 */
export function summarizeSharedExplainers(rows: SharedExplainerRow[]) {
  return rows.map((r) => ({
    id: r.id,
    topic: r.topic,
    title: r.title,
    advisorName: (r.preparedBy as { name?: string })?.name ?? ADVISOR.name,
    sharedAtLabel: r.sharedAt.toISOString().slice(0, 10),
    read: r.firstReadAt !== null,
    firstReadLabel: r.firstReadAt ? r.firstReadAt.toISOString().slice(0, 10) : null,
  }));
}

export function beneficiaryGapClosed(requests: ServiceRequestRow[]): boolean {
  return requests.some(
    (r) =>
      r.intentId === "add-beneficiary" &&
      ["submitted", "in_review", "processing", "completed"].includes(r.status),
  );
}

export function contingentFromRequests(requests: ServiceRequestRow[]) {
  const done = requests.filter(
    (r) =>
      r.intentId === "add-beneficiary" &&
      ["submitted", "in_review", "processing", "completed"].includes(r.status),
  );
  return done.map((r, i) => {
    const payload = (r.payload ?? {}) as Record<string, string>;
    return {
      id: `bene-contingent-${i + 1}`,
      name: payload["beneficiaryName"] || "Contingent beneficiary",
      relationship: payload["relationship"] || "Family member",
      share: payload["share"] ? `${payload["share"]}`.replace(/%?$/, "%") : "100%",
      kind: "contingent" as const,
      status: r.status === "completed" ? "Recorded" : "Being recorded",
    };
  });
}

export function openAddressRequest(requests: ServiceRequestRow[]) {
  return requests.find(
    (r) =>
      r.intentId === "update-address" &&
      !["completed", "cancelled"].includes(r.status),
  );
}

/* ------------------------------------------------------------------ */
/* Ownership transition center                                         */
/* ------------------------------------------------------------------ */

export function buildTransitionCenter(updates: TransitionUpdateRow[] = []) {
  return {
    headline: TRANSITION.headline,
    subheadline: TRANSITION.subheadline,
    statusBadge: TRANSITION.statusBadge,
    asOfLabel: TRANSITION.asOfLabel,
    timeline: [...TRANSITION.timeline],
    explainers: [...TRANSITION.explainers],
    whatStaysTheSame: [...TRANSITION.whatStaysTheSame],
    // Presenter-published updates ride on top of the fixed synthetic-world
    // feed; world.ts stays the single source of the underlying story facts.
    changeFeed: [
      ...updates.map((u) => ({
        id: u.id,
        dateLabel: u.dateLabel,
        title: u.title,
        detail: u.detail,
        tone: u.tone as "positive" | "neutral" | "caution",
      })),
      ...TRANSITION.changeFeed,
    ],
    handoff: { ...TRANSITION.handoff },
    comprehensionContext: TRANSITION.comprehensionContext,
    prototypeLabel: PROTOTYPE_LABEL,
  };
}

/* ------------------------------------------------------------------ */
/* Today                                                               */
/* ------------------------------------------------------------------ */

export function buildTodaySummary(state: LiveState) {
  const gapClosed = beneficiaryGapClosed(state.requests);
  const addressReq = openAddressRequest(state.requests);
  const sharedScenario = state.scenarios.find((s) => s.sharedWithAdvisor);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning, Linda" : hour < 17 ? "Good afternoon, Linda" : "Good evening, Linda";

  const whatChanged: {
    id: string;
    title: string;
    detail: string;
    tone: "positive" | "neutral" | "caution";
    linkLabel: string | null;
    linkTarget: string | null;
  }[] = [
    {
      id: "chg-transition-news",
      title: "In the news: Brighthouse's planned change of ownership",
      detail:
        "New coverage of the pending Aquarian transaction appeared August 6. Your guarantees are written into your contract and do not change with a change of owner — and there is nothing you need to do.",
      tone: "neutral",
      linkLabel: "See what the acquisition means for you",
      linkTarget: "/transition",
    },
    {
      id: "chg-statement",
      title: "Your quarterly statement arrived July 15",
      detail:
        "The market slipped this quarter, but your value held steady at $421,850. The one-minute explanation is ready when you are.",
      tone: "positive",
      linkLabel: null,
      linkTarget: null,
    },
  ];
  if (gapClosed) {
    whatChanged.unshift({
      id: "chg-beneficiary",
      title: "You added a contingent beneficiary",
      detail:
        "Your family protection gap is closed. If Michael ever couldn't receive the benefit, it now passes directly to your contingent beneficiary — not through probate.",
      tone: "positive",
      linkLabel: null,
      linkTarget: null,
    });
  }
  if (sharedScenario) {
    whatChanged.push({
      id: "chg-scenario",
      title: "You shared a scenario with Robert Chen",
      detail:
        "Robert can see the withdrawal estimate you explored, so your next conversation starts from the numbers — not from scratch.",
      tone: "neutral",
      linkLabel: null,
      linkTarget: null,
    });
  }
  // Presenter-published transition updates: the newest one joins What Changed,
  // linking to the full feed. (Published through the Governance console, which
  // enforces the educational-copy review before anything reaches Linda.)
  const latestUpdate = state.transitionUpdates[0];
  if (latestUpdate) {
    whatChanged.unshift({
      id: `chg-trupdate-${latestUpdate.id}`,
      title: `Transition update: ${latestUpdate.title}`,
      detail: latestUpdate.detail,
      tone: latestUpdate.tone as "positive" | "neutral" | "caution",
      linkLabel: "See the full timeline",
      linkTarget: "/transition",
    });
  }
  // Advisor-shared explainers go on top: the freshest, most personal item in
  // the feed. Framing shifts once she has opened it.
  for (const sx of state.sharedExplainers.slice(0, 2).reverse()) {
    whatChanged.unshift({
      id: `chg-explainer-${sx.id}`,
      title: `${(sx.preparedBy as { name?: string })?.name ?? "Your advisor"} sent you a plain-language explainer`,
      detail: sx.firstReadAt
        ? `"${sx.title}" — the version in normal words, with sources and required disclosures attached.`
        : `"${sx.title}" — written for you in normal words, with sources attached. Two minutes, whenever you're ready.`,
      tone: "positive",
      linkLabel: sx.firstReadAt ? "Read it again" : "Read it now",
      linkTarget: `/explainers/${sx.id}`,
    });
  }
  whatChanged.push({
    id: "chg-market",
    title: "Markets moved — your protection didn't",
    detail: `The S&P 500 is 7.4% below your period's starting point. That is still inside your 10% shield.`,
    tone: "neutral",
    linkLabel: null,
    linkTarget: null,
  });

  const attentionItems: {
    id: string;
    title: string;
    detail: string;
    severity: "info" | "warning" | "urgent";
    actionLabel: string;
    actionTarget: string;
    dueDate: string | null;
  }[] = [];

  if (!gapClosed) {
    attentionItems.push({
      id: "att-beneficiary",
      title: "One thing needs your attention: no backup beneficiary",
      detail:
        "Michael is your only beneficiary. If he couldn't receive the benefit, your $421,850 would go through probate. Adding a backup takes about five minutes.",
      severity: "warning",
      actionLabel: "Add a backup beneficiary",
      actionTarget: "/actions/flow/add-beneficiary",
      dueDate: null,
    });
  }
  if (addressReq) {
    attentionItems.push({
      id: "att-address",
      title:
        addressReq.status === "action_needed"
          ? "Your address change needs one verification step"
          : "Your address change is in progress",
      detail:
        addressReq.status === "action_needed"
          ? "Your move to Sarasota is nearly done — we just need to confirm your identity, because state moves affect your tax forms."
          : "We're processing your new Sarasota address. No action needed from you.",
      severity: "info",
      actionLabel: "Open the request tracker",
      actionTarget: "/actions",
      dueDate: null,
    });
  }
  // Gentle counterpart to the advisor's "Unread explainer" nudge: an
  // explainer still unread past the shared threshold is elevated here, and
  // the reminder disappears the moment she opens it (firstReadAt set).
  for (const sx of state.sharedExplainers) {
    if (sx.firstReadAt !== null) continue;
    const days = daysSinceShared(sx.sharedAt);
    if (days < UNREAD_EXPLAINER_THRESHOLD_DAYS) continue;
    const who = (sx.preparedBy as { name?: string })?.name ?? ADVISOR.name;
    attentionItems.push({
      id: `att-explainer-unread-${sx.id}`,
      title: `${who} shared an explainer with you ${days} days ago`,
      detail: `"${sx.title}" is still waiting for you — a short plain-language walkthrough written for you, with sources attached. It takes about two minutes.`,
      severity: "info",
      actionLabel: "Read it now",
      actionTarget: `/explainers/${sx.id}`,
      dueDate: null,
    });
  }
  attentionItems.push({
    id: "att-transition-news",
    title: "In the news: Brighthouse's planned change of ownership",
    detail:
      "You may have seen coverage of the pending Aquarian transaction. Your guarantees are written into your contract and do not change with a change of owner — and there is nothing you need to do. See what it means for you, in plain English.",
    severity: "info",
    actionLabel: "What this means for me",
    actionTarget: "/transition",
    dueDate: null,
  });

  const today = todayIso();
  const daysToAnniversary = daysBetween(today, "2027-04-01");

  return {
    greeting,
    headline: "Your retirement savings are protected and on track.",
    subheadline:
      "The market is down 7.4% from your starting point — and that entire decline is currently absorbed by your 10% shield. Nothing about your future income has been reduced.",
    statusLevel: (gapClosed ? "ok" : "attention") as "ok" | "attention" | "action_required",
    lastUpdated: new Date().toISOString(),
    marketContext: {
      indexName: CONTRACT.indexName,
      periodReturn: "-7.4%",
      shieldRate: plainPct(CONTRACT.shieldRatePct),
      narrative:
        "Your result isn't measured day by day. It's measured once, on March 31, 2028 — and declines up to 10% are absorbed by your contract.",
    },
    whatChanged,
    attentionItems,
    nextMilestone: {
      title: "Contract anniversary",
      date: "2027-04-01",
      daysAway: daysToAnniversary,
      description:
        "Your protected income base is scheduled to step up again — from $468,000 to $485,000 — and a new penalty-free withdrawal amount becomes available.",
    },
    incomeStatus: {
      headline: "Your future income base: unchanged and growing",
      detail:
        "Market declines cannot reduce it. It grows on every anniversary until you decide to start income — that decision is entirely yours, with no deadline.",
      protectedAmount: usd(CONTRACT.benefitBase),
      changed: false,
    },
    keyValues: [
      {
        id: "kv-value",
        label: "Contract value",
        value: usd(CONTRACT.contractValue),
        simpleTerms: "What your annuity is worth today — $21,850 more than you put in.",
        preciseRule:
          "Daily interim value: fixed account balance plus the index strategy's interim value under the prospectus formula.",
        source: REFS.interimValue(),
        isEstimate: false,
        changeNote: "+$10 since your last statement",
      },
      {
        id: "kv-base",
        label: "Protected income base",
        value: usd(CONTRACT.benefitBase),
        simpleTerms:
          "The number your lifetime income would be calculated from. It can grow, but market drops can't shrink it.",
        preciseRule:
          "Grows 4.25% simple interest on each contract anniversary until income begins (up to 10 anniversaries).",
        source: REFS.benefitBase(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "kv-free",
        label: "Available without penalty",
        value: usd(CONTRACT.freeWithdrawalAvailable),
        simpleTerms: "What you could withdraw this contract year with no charge, if you needed it.",
        preciseRule:
          "5% of your contract value on your most recent anniversary (April 1, 2026), less withdrawals taken this contract year ($0 so far).",
        source: REFS.freeWithdrawal(),
        isEstimate: false,
        changeNote: null,
      },
    ],
    primaryAction: gapClosed
      ? {
          label: "See what changed in your latest statement",
          target: "/statements",
          description: "The one-minute version, with the math if you want it",
        }
      : {
          label: "Close your beneficiary gap",
          target: "/actions",
          description: "About five minutes, guided the whole way",
        },
    suggestedQuestions: SUGGESTED_QUESTIONS.slice(0, 4),
    prototypeLabel: PROTOTYPE_LABEL,
  };
}

/* ------------------------------------------------------------------ */
/* Contract story                                                      */
/* ------------------------------------------------------------------ */

export function buildContractStory(state: LiveState) {
  const contingents = contingentFromRequests(state.requests);
  const gapClosed = contingents.length > 0;
  const today = todayIso();

  return {
    product: {
      name: CONTRACT.productName,
      productType: CONTRACT.productType,
      contractNumber: CONTRACT.contractNumber,
      issueDate: CONTRACT.issueDate,
      purchasePayment: usd(CONTRACT.purchasePayment),
      purposeStatement:
        "You bought this in April 2022 to do one job: protect a lifetime of savings from market losses while keeping the door open to growth and dependable income.",
      status: "Active and in good standing",
    },
    owner: { name: CONTRACT.ownerName, age: CONTRACT.ownerAge },
    advisor: {
      name: ADVISOR.name,
      firm: ADVISOR.firm,
      phone: ADVISOR.phone,
      email: ADVISOR.email,
    },
    beneficiaries: [
      {
        id: "bene-primary-1",
        name: "Michael Walker",
        relationship: "Son",
        share: "100%",
        kind: "primary" as const,
        status: "On file",
      },
      ...contingents,
    ],
    beneficiaryGapMessage: gapClosed
      ? null
      : "No contingent (backup) beneficiary is on file. If Michael couldn't receive the benefit, it would go to your estate — and likely through probate. This is the one gap in an otherwise complete setup.",
    timeline: [
      {
        id: "tl-purchase",
        order: 1,
        title: "You made your purchase",
        date: "2022-04-01",
        simpleTerms:
          "You put in $400,000 once. 80% went to the S&P 500 strategy with your shield; 20% to a fixed account earning a guaranteed 3%.",
        preciseRule:
          "Single purchase payment of $400,000 allocated $320,000 to the S&P 500 Index strategy (Shield 10 / Cap 18, 6-year) and $80,000 to the Fixed Account.",
        source: {
          documentId: "doc-confirm-2022",
          documentTitle: "Purchase Confirmation (April 2022)",
          sectionId: "sec-confirm",
          sectionTitle: "Purchase Confirmation",
          page: "p. 1",
        },
      },
      {
        id: "tl-anniversaries",
        order: 2,
        title: "Four anniversaries, four step-ups",
        date: "2026-04-01",
        simpleTerms:
          "Each April, your protected income base grew — it's now $468,000, up from $400,000. Market drops never touch this number.",
        preciseRule:
          "Benefit base increases by 4.25% simple interest of the initial base on each contract anniversary before income begins.",
        source: REFS.benefitBase(),
      },
      {
        id: "tl-today",
        order: 3,
        title: `Today — ${longDate(today)}`,
        date: today,
        simpleTerms:
          "Your value is $421,850. The market is down 7.4% from your starting point, and your shield currently absorbs all of it.",
        preciseRule:
          "Interim value reflects the market value of supporting instruments, including the shield's protection, per the prospectus formula.",
        source: REFS.interimValue(),
      },
      {
        id: "tl-maturity",
        order: 4,
        title: "Your outcome period ends",
        date: CONTRACT.outcomePeriodEnd,
        simpleTerms:
          "On March 31, 2028 your six-year result is locked in: losses up to 10% erased, gains credited up to 18%. Then you choose what's next — with every withdrawal charge gone.",
        preciseRule:
          "Shield and cap are applied to the index return measured from April 1, 2022 to March 31, 2028. Withdrawal charges end after contract year 6.",
        source: REFS.outcomePeriod(),
      },
    ],
    strategy: {
      name: "S&P 500 Index Strategy — Shield 10 / Cap 18",
      indexName: CONTRACT.indexName,
      shieldRate: plainPct(CONTRACT.shieldRatePct),
      capRate: plainPct(CONTRACT.capRatePct),
      outcomePeriodStart: CONTRACT.outcomePeriodStart,
      outcomePeriodEnd: CONTRACT.outcomePeriodEnd,
      daysRemaining: daysBetween(today, CONTRACT.outcomePeriodEnd),
      currentIndexReturn: "-7.4%",
      statusNarrative:
        "The index sits 7.4% below your starting point — inside your 10% shield. If the period ended today, no market loss would be applied to your strategy value.",
    },
    values: [
      {
        id: "val-contract",
        label: "Contract value",
        value: usd(CONTRACT.contractValue),
        simpleTerms: "What your annuity is worth today if left in place.",
        preciseRule: "Fixed account balance plus index strategy interim value, calculated daily.",
        source: REFS.interimValue(),
        isEstimate: false,
        changeNote: "+$21,850 since purchase",
      },
      {
        id: "val-base",
        label: "Protected income base",
        value: usd(CONTRACT.benefitBase),
        simpleTerms:
          "A bookkeeping number your lifetime income is calculated from — not money you can withdraw in cash.",
        preciseRule: "Initial base $400,000 plus four anniversary roll-ups of 4.25% simple interest.",
        source: REFS.benefitBase(),
        isEstimate: false,
        changeNote: "Steps up to $485,000 next April",
      },
      {
        id: "val-fixed",
        label: "Fixed account",
        value: usd(CONTRACT.fixedAccountBalance),
        simpleTerms: "The steady part: earns a guaranteed 3% a year, no market exposure.",
        preciseRule: "Guaranteed crediting rate of 3.00%, credited daily.",
        source: REFS.fixedAccount(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "val-death",
        label: "Death benefit today",
        value: usd(CONTRACT.deathBenefit),
        simpleTerms: "What your beneficiaries would receive — never less than what you put in, adjusted for withdrawals.",
        preciseRule: "Greater of contract value or purchase payments reduced proportionally for withdrawals.",
        source: REFS.deathBenefit(),
        isEstimate: true,
        changeNote: null,
      },
    ],
    protections: [
      {
        id: "prot-shield",
        label: "Your shield",
        value: "First 10% of loss absorbed",
        simpleTerms:
          "If the index is down at the end of your period, the company takes the first 10% of the hit before you lose anything.",
        preciseRule:
          "Index adjustment at period end = max(indexReturn + 10%, min(indexReturn, 0%)). Applied March 31, 2028.",
        source: REFS.shield(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "prot-cap",
        label: "Your growth potential",
        value: "Gains credited up to 18%",
        simpleTerms: "If the index ends your period up, you're credited the gain — up to 18%.",
        preciseRule: "Credited rate = min(index return, 18%) when positive, applied at period end.",
        source: REFS.cap(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "prot-income",
        label: "Income for life (optional rider)",
        value: `${usd(CONTRACT.benefitBase)} base`,
        simpleTerms:
          "Whenever you choose, this can turn into a paycheck that lasts as long as you do — currently about $2,106 a month if started today.",
        preciseRule:
          "Annual income = benefit base × lifetime withdrawal rate at income start (5.40% at age 67).",
        source: REFS.payoutRates(),
        isEstimate: true,
        changeNote: null,
      },
      {
        id: "prot-free",
        label: "Yearly access without penalty",
        value: `${usd(CONTRACT.freeWithdrawalAvailable)} this year`,
        simpleTerms: "You're not locked out of your money — this much is available every year with no charge.",
        preciseRule: "5% of contract value on the most recent anniversary, per contract year.",
        source: REFS.freeWithdrawal(),
        isEstimate: false,
        changeNote: null,
      },
    ],
    fees: [
      {
        id: "fee-rider",
        label: "Income rider charge",
        value: "1.15% of base per year",
        simpleTerms:
          "The cost of the lifetime income guarantee — about $1,345 each quarter right now. You'll see it as a line on every statement.",
        preciseRule: "1.15% of the income benefit base annually, deducted quarterly from contract value.",
        source: REFS.riderFee(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "fee-withdrawal",
        label: "Withdrawal charge (temporary)",
        value: "4% this year, then 3%, then zero",
        simpleTerms:
          "Only applies to withdrawals above your free amount, and only until March 2028. After that: nothing.",
        preciseRule:
          "Contract year 5: 4%; year 6: 3%; after March 31, 2028: 0%. Applies to amounts above the free withdrawal amount.",
        source: REFS.surrender(),
        isEstimate: false,
        changeNote: null,
      },
      {
        id: "fee-none",
        label: "Annual contract fee",
        value: "None",
        simpleTerms: "There's no separate yearly account fee on your index strategies.",
        preciseRule: "Product economics are reflected in the cap rate rather than an explicit asset fee.",
        source: REFS.fees(),
        isEstimate: false,
        changeNote: null,
      },
    ],
    guaranteeImpacts: [
      {
        action: "Taking a withdrawal",
        effect:
          "Reduces your contract value by the amount taken, and your protected income base by the same percentage — permanently.",
        source: REFS.excessWithdrawals(),
      },
      {
        action: "Starting lifetime income",
        effect:
          "Locks your payout rate for life and stops the yearly base step-ups. Income continues even if the contract value is later exhausted.",
        source: REFS.incomeStart(),
      },
      {
        action: "Doing nothing until March 2028",
        effect:
          "Your base keeps stepping up, your shield stays in place, and all withdrawal charges end when the period does.",
        source: REFS.outcomePeriod(),
      },
    ],
    prototypeLabel: PROTOTYPE_LABEL,
  };
}

/* ------------------------------------------------------------------ */
/* Statement explanations                                              */
/* ------------------------------------------------------------------ */

const STATEMENT_TERMS = [
  {
    term: "Interim value",
    definition:
      "What your index strategy is worth on any day before the outcome period ends. It reflects the market value of the protection itself, so it doesn't move one-for-one with the index.",
  },
  {
    term: "Rider charge",
    definition:
      "The quarterly cost of your lifetime income guarantee: 1.15% of your $468,000 benefit base per year, or about $1,345 per quarter.",
  },
  {
    term: "Benefit base",
    definition:
      "The number your future lifetime income is calculated from ($468,000). It is not cash you can withdraw, and market drops cannot reduce it.",
  },
];

export function buildStatementExplanation(statementId: string) {
  const meta = STATEMENTS.find((s) => s.id === statementId);
  if (!meta) return null;

  const stmtRef = (heading: string, page: string) => ({
    documentId: statementId,
    documentTitle: meta.title,
    sectionId: "sec-summary",
    sectionTitle: heading,
    page,
  });

  switch (statementId) {
    case "stmt-2026-q2":
      return {
        id: statementId,
        periodLabel: meta.periodLabel,
        headline: "The index fell this quarter. Your value didn't.",
        whatChanged: [
          {
            label: "Contract value",
            before: usd(421_840),
            after: usd(421_850),
            delta: "+$10",
            direction: "flat" as const,
            explanation:
              "Essentially unchanged — and that's the story. The index slipped during the quarter, but your value held because the shield's protection is built into how it's calculated.",
          },
          {
            label: "S&P 500 Index (from your period start)",
            before: "-5.4%",
            after: "-6.9%",
            delta: "-1.5 pts",
            direction: "down" as const,
            explanation:
              "The index weakened further this quarter. It remains inside your 10% shield — so as of today, none of this decline applies to you.",
          },
        ],
        whyItChanged: [
          {
            title: "Your fixed account earned interest: +$612",
            detail: "The $81,800 fixed portion earned its guaranteed 3% annual rate for the quarter.",
          },
          {
            title: "Your index strategy's interim value rose slightly: +$743",
            detail:
              "Even with the index down, the value of your shield protection increased as the period end gets closer — the protection itself is worth more when markets are shaky.",
          },
          {
            title: "Your income guarantee was paid for: −$1,345",
            detail:
              "The quarterly charge for the rider that guarantees your lifetime income (1.15% of your $468,000 base per year).",
          },
        ],
        whatDidNotChange: [
          {
            label: "Protected income base",
            value: usd(CONTRACT.benefitBase),
            explanation: "Market movement cannot reduce it. Next scheduled step-up: April 1, 2027.",
          },
          {
            label: "Your shield and cap",
            value: "10% / 18%",
            explanation: "Locked for your entire outcome period, through March 31, 2028.",
          },
          {
            label: "Penalty-free amount",
            value: usd(CONTRACT.freeWithdrawalAvailable),
            explanation: "Still fully available — you haven't used any of it this contract year.",
          },
        ],
        actionNeeded: {
          required: false,
          detail: "Nothing needs your attention on this statement. It's simply good news that reads like fine print.",
        },
        questionsForAdvisor: [
          "Does the recent index decline change anything about my March 2028 outlook?",
          "Should we revisit my fixed-vs-index allocation at renewal?",
          "When does it make sense to review my income start timing?",
        ],
        math: [
          {
            label: "Fixed account interest",
            formula: "balance × annual rate × (days in quarter ÷ 365)",
            inputs: [
              { label: "Fixed account balance", value: usd(81_800) },
              { label: "Guaranteed rate", value: "3.00%" },
              { label: "Days in quarter", value: "91" },
            ],
            result: "+$612",
            source: REFS.fixedAccount(),
          },
          {
            label: "Index strategy interim value change",
            formula: "interim value (Jun 30) − interim value (Apr 1)",
            inputs: [
              { label: "Interim value, April 1", value: usd(340_040) },
              { label: "Interim value, June 30", value: usd(340_783) },
            ],
            result: "+$743",
            source: REFS.interimValue(),
          },
          {
            label: "Lifetime income rider charge",
            formula: "benefit base × 1.15% ÷ 4",
            inputs: [
              { label: "Benefit base", value: usd(CONTRACT.benefitBase) },
              { label: "Annual rider rate", value: "1.15%" },
            ],
            result: "−$1,345",
            source: REFS.riderFee(),
          },
          {
            label: "Putting it together",
            formula: "beginning value + interest + interim change − rider charge",
            inputs: [
              { label: "Beginning value (Apr 1)", value: usd(421_840) },
              { label: "Fixed interest", value: "+$612" },
              { label: "Interim change", value: "+$743" },
              { label: "Rider charge", value: "−$1,345" },
            ],
            result: usd(421_850),
            source: stmtRef("Account Summary", "p. 1"),
          },
        ],
        comparison: {
          beforeLabel: "April 1, 2026",
          afterLabel: "June 30, 2026",
          lines: [
            {
              term: "Contract value",
              definition: "What your annuity is worth if left in place",
              beforeValue: usd(421_840),
              afterValue: usd(421_850),
              changed: true,
            },
            {
              term: "Protected income base",
              definition: "What lifetime income is calculated from",
              beforeValue: usd(468_000),
              afterValue: usd(468_000),
              changed: false,
            },
            {
              term: "Index level (from period start)",
              definition: "S&P 500 vs. April 2022 starting point",
              beforeValue: "-5.4%",
              afterValue: "-6.9%",
              changed: true,
            },
            {
              term: "Penalty-free amount remaining",
              definition: "Available this contract year without charge",
              beforeValue: usd(21_092),
              afterValue: usd(21_092),
              changed: false,
            },
            {
              term: "Death benefit",
              definition: "What beneficiaries would receive",
              beforeValue: usd(421_840),
              afterValue: usd(421_850),
              changed: true,
            },
          ],
        },
        terms: STATEMENT_TERMS,
        prototypeLabel: PROTOTYPE_LABEL,
      };

    case "stmt-2026-q1":
      return {
        id: statementId,
        periodLabel: meta.periodLabel,
        headline: "Markets rebounded — your value recovered $6,420.",
        whatChanged: [
          {
            label: "Contract value",
            before: usd(415_420),
            after: usd(421_840),
            delta: "+$6,420",
            direction: "up" as const,
            explanation:
              "Most of the recovery came from your index strategy's interim value rising as markets rebounded from the winter decline.",
          },
          {
            label: "Protected income base (April 1 step-up)",
            before: usd(451_000),
            after: usd(468_000),
            delta: "+$17,000",
            direction: "up" as const,
            explanation:
              "Your fourth anniversary roll-up: the base grew by 4.25% of your original $400,000, exactly as scheduled — regardless of what markets did.",
          },
        ],
        whyItChanged: [
          {
            title: "Index strategy interim value rose: +$7,161",
            detail: "The S&P 500 recovered from −9.4% to −5.4% (versus your period start) during the quarter.",
          },
          {
            title: "Fixed account interest: +$604",
            detail: "Guaranteed 3% annual rate on the fixed portion.",
          },
          {
            title: "Income rider charge: −$1,345",
            detail: "The regular quarterly cost of your lifetime income guarantee.",
          },
        ],
        whatDidNotChange: [
          {
            label: "Your shield and cap",
            value: "10% / 18%",
            explanation: "Unchanged through March 31, 2028.",
          },
        ],
        actionNeeded: {
          required: false,
          detail:
            "Nothing required. Your anniversary reset your penalty-free amount to $21,092 for the new contract year.",
        },
        questionsForAdvisor: [
          "How does the April step-up affect my income options?",
          "Is my 80/20 index-vs-fixed split still right as the period end approaches?",
        ],
        math: [
          {
            label: "Anniversary roll-up",
            formula: "initial base × 4.25% (simple)",
            inputs: [
              { label: "Initial base", value: usd(400_000) },
              { label: "Roll-up rate", value: "4.25%" },
            ],
            result: "+$17,000 (base now $468,000)",
            source: REFS.benefitBase(),
          },
          {
            label: "Putting it together",
            formula: "beginning value + interest + interim change − rider charge",
            inputs: [
              { label: "Beginning value (Jan 1)", value: usd(415_420) },
              { label: "Fixed interest", value: "+$604" },
              { label: "Interim change", value: "+$7,161" },
              { label: "Rider charge", value: "−$1,345" },
            ],
            result: usd(421_840),
            source: stmtRef("Account Summary", "p. 1"),
          },
        ],
        comparison: {
          beforeLabel: "January 1, 2026",
          afterLabel: "March 31, 2026",
          lines: [
            {
              term: "Contract value",
              definition: "What your annuity is worth if left in place",
              beforeValue: usd(415_420),
              afterValue: usd(421_840),
              changed: true,
            },
            {
              term: "Protected income base",
              definition: "What lifetime income is calculated from",
              beforeValue: usd(451_000),
              afterValue: usd(468_000),
              changed: true,
            },
            {
              term: "Index level (from period start)",
              definition: "S&P 500 vs. April 2022 starting point",
              beforeValue: "-9.4%",
              afterValue: "-5.4%",
              changed: true,
            },
          ],
        },
        terms: STATEMENT_TERMS,
        prototypeLabel: PROTOTYPE_LABEL,
      };

    case "stmt-2025-q4":
      return {
        id: statementId,
        periodLabel: meta.periodLabel,
        headline: "A steady quarter: your value rose to $415,420.",
        whatChanged: [
          {
            label: "Contract value",
            before: usd(409_180),
            after: usd(415_420),
            delta: "+$6,240",
            direction: "up" as const,
            explanation: "Markets began recovering late in the year, lifting your strategy's interim value.",
          },
        ],
        whyItChanged: [
          { title: "Index strategy interim value: +$6,987", detail: "Partial market recovery during the quarter." },
          { title: "Fixed account interest: +$598", detail: "Guaranteed 3% annual rate." },
          { title: "Income rider charge: −$1,345", detail: "Regular quarterly rider cost." },
        ],
        whatDidNotChange: [
          {
            label: "Protected income base",
            value: usd(451_000),
            explanation: "Unchanged during the quarter; next step-up April 1, 2026.",
          },
        ],
        actionNeeded: { required: false, detail: "Nothing needed. Your January tax documents arrived separately." },
        questionsForAdvisor: ["Anything to do before my April anniversary?"],
        math: [
          {
            label: "Putting it together",
            formula: "beginning value + interest + interim change − rider charge",
            inputs: [
              { label: "Beginning value (Oct 1)", value: usd(409_180) },
              { label: "Fixed interest", value: "+$598" },
              { label: "Interim change", value: "+$6,987" },
              { label: "Rider charge", value: "−$1,345" },
            ],
            result: usd(415_420),
            source: stmtRef("Account Summary", "p. 1"),
          },
        ],
        comparison: {
          beforeLabel: "October 1, 2025",
          afterLabel: "December 31, 2025",
          lines: [
            {
              term: "Contract value",
              definition: "What your annuity is worth if left in place",
              beforeValue: usd(409_180),
              afterValue: usd(415_420),
              changed: true,
            },
          ],
        },
        terms: STATEMENT_TERMS,
        prototypeLabel: PROTOTYPE_LABEL,
      };

    case "stmt-2025-q3":
      return {
        id: statementId,
        periodLabel: meta.periodLabel,
        headline: "A choppy quarter — and a working example of your protection.",
        whatChanged: [
          {
            label: "Contract value",
            before: usd(412_300),
            after: usd(409_180),
            delta: "−$3,120",
            direction: "down" as const,
            explanation:
              "Markets fell during the quarter. Your interim value dipped modestly — far less than the index — because the shield's protection is part of the calculation.",
          },
        ],
        whyItChanged: [
          { title: "Index strategy interim value: −$2,367", detail: "Market decline, cushioned by the value of your shield." },
          { title: "Fixed account interest: +$592", detail: "Guaranteed 3% annual rate." },
          { title: "Income rider charge: −$1,345", detail: "Regular quarterly rider cost." },
        ],
        whatDidNotChange: [
          {
            label: "Protected income base",
            value: usd(451_000),
            explanation: "Market declines cannot touch it.",
          },
        ],
        actionNeeded: { required: false, detail: "Nothing needed then, nothing needed now." },
        questionsForAdvisor: ["How much would the index have to fall before it affects me?"],
        math: [
          {
            label: "Putting it together",
            formula: "beginning value + interest + interim change − rider charge",
            inputs: [
              { label: "Beginning value (Jul 1)", value: usd(412_300) },
              { label: "Fixed interest", value: "+$592" },
              { label: "Interim change", value: "−$2,367" },
              { label: "Rider charge", value: "−$1,345" },
            ],
            result: usd(409_180),
            source: stmtRef("Account Summary", "p. 1"),
          },
        ],
        comparison: {
          beforeLabel: "July 1, 2025",
          afterLabel: "September 30, 2025",
          lines: [
            {
              term: "Contract value",
              definition: "What your annuity is worth if left in place",
              beforeValue: usd(412_300),
              afterValue: usd(409_180),
              changed: true,
            },
          ],
        },
        terms: STATEMENT_TERMS,
        prototypeLabel: PROTOTYPE_LABEL,
      };

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export function buildProfile(state: LiveState, consents: ConsentRow[]) {
  const addressReq = openAddressRequest(state.requests);
  return {
    customer: {
      name: CONTRACT.ownerName,
      age: CONTRACT.ownerAge,
      email: LINDA_CONTACT.email,
      phone: LINDA_CONTACT.phone,
      addressLines: LINDA_CONTACT.addressLines,
      maskedTaxId: LINDA_CONTACT.maskedTaxId,
      pendingChangeNote: addressReq
        ? "An address change to Sarasota, FL is in progress. Your mailing address updates once identity verification is complete."
        : null,
    },
    authorizedParties: [
      {
        id: "party-advisor",
        name: ADVISOR.name,
        relationship: "Financial professional",
        role: "View and discuss",
        permissions: [
          "View contract values and documents",
          "See scenarios and questions you choose to share",
          "Cannot move money or change your contract",
        ],
        status: "Active — granted by you",
      },
    ],
    consents: consents.map((c) => ({
      id: c.consentId,
      label: c.label,
      description: c.description,
      granted: c.granted,
      updatedAt: c.updatedAt.toISOString(),
    })),
    security: [
      { label: "Sign-in method", value: "Passkey on Linda's iPad, set up March 2025" },
      { label: "Extra verification", value: "Text code to phone ending 8890" },
      { label: "Last sign-in", value: "Today" },
      { label: "Trusted contact on file", value: "Michael Walker (son)" },
    ],
    sessionNote:
      "This is a demonstration profile. In a real deployment, changes here would require step-up verification.",
  };
}

export { CUSTOMER_ID };
