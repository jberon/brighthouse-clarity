/**
 * Deterministic rules engine for Brighthouse Clarity.
 *
 * Every number shown to a customer in a scenario comes from the pure
 * functions in this file — never from an LLM. Each computation cites the
 * synthetic contract sections it applied.
 */
import type { ScenarioOutcome, ScenarioResultPayload, SourceRef } from "./types";
import {
  CONTRACT,
  ESTIMATE_DISCLAIMER,
  REFS,
  benefitBaseAtAge,
  usd,
  pct,
  plainPct,
} from "./world";

export interface ScenarioTypeDef {
  id: string;
  title: string;
  question: string;
  category: "withdrawal" | "income" | "market" | "lifecycle" | "beneficiary";
  description: string;
  parameters: {
    name: string;
    label: string;
    kind: "amount" | "age" | "percent" | "choice";
    min: number | null;
    max: number | null;
    step: number | null;
    unit: string | null;
    defaultValue: string;
    options: { value: string; label: string }[];
  }[];
}

export const SCENARIO_TYPES: ScenarioTypeDef[] = [
  {
    id: "market_change",
    title: "If the market drops (or rises)",
    question: "What happens to my money if the market moves?",
    category: "market",
    description:
      "See how your 10% shield and 18% cap would translate an index result into your outcome at the end of the period in March 2028.",
    parameters: [
      {
        name: "indexChange",
        label: "Index change over the full outcome period",
        kind: "percent",
        min: -40,
        max: 40,
        step: 1,
        unit: "%",
        defaultValue: "-15",
        options: [],
      },
    ],
  },
  {
    id: "withdrawal",
    title: "If I take money out",
    question: "What would a withdrawal actually cost me?",
    category: "withdrawal",
    description:
      "See exactly how much arrives, whether any charge applies, and what happens to your protected income base — before you do anything.",
    parameters: [
      {
        name: "amount",
        label: "Withdrawal amount",
        kind: "amount",
        min: 1000,
        max: 100000,
        step: 500,
        unit: "$",
        defaultValue: "25000",
        options: [],
      },
    ],
  },
  {
    id: "income_start_age",
    title: "If I start lifetime income now vs. later",
    question: "How does my starting age change my income for life?",
    category: "income",
    description:
      "Compare the guaranteed annual income your rider would pay if you start at 67, 68, or 70 — using your contract's actual rates.",
    parameters: [
      {
        name: "startAge",
        label: "Age when income begins",
        kind: "choice",
        min: null,
        max: null,
        step: null,
        unit: null,
        defaultValue: "67",
        options: [
          { value: "67", label: "Start now, at 67" },
          { value: "68", label: "Start at 68" },
          { value: "70", label: "Start at 70" },
        ],
      },
    ],
  },
  {
    id: "hold_to_maturity",
    title: "If I do nothing until March 2028",
    question: "What happens if I simply wait out the period?",
    category: "lifecycle",
    description:
      "See what the end of your outcome period looks like under an index assumption you choose — and what your options are at that point.",
    parameters: [
      {
        name: "assumedIndexReturn",
        label: "Assumed index return at March 31, 2028",
        kind: "percent",
        min: -30,
        max: 30,
        step: 1,
        unit: "%",
        defaultValue: "-7",
        options: [],
      },
    ],
  },
  {
    id: "beneficiary_check",
    title: "What my beneficiaries would receive",
    question: "If something happened to me today, who gets what?",
    category: "beneficiary",
    description:
      "See today's death benefit, how it would be divided under your current designations, and whether anything is missing.",
    parameters: [
      {
        name: "basis",
        label: "Payout viewpoint",
        kind: "choice",
        min: null,
        max: null,
        step: null,
        unit: null,
        defaultValue: "today",
        options: [
          { value: "today", label: "As things stand today" },
          { value: "with_contingent", label: "If a contingent beneficiary is added" },
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

function num(params: Record<string, string>, key: string, fallback: number): number {
  const raw = Number(params[key]);
  return Number.isFinite(raw) ? raw : fallback;
}

/** Shield/cap translation at outcome period end. Pure. */
export function shieldOutcome(indexReturnPct: number): {
  creditedPct: number;
  absorbedPct: number;
} {
  if (indexReturnPct >= 0) {
    return { creditedPct: Math.min(indexReturnPct, CONTRACT.capRatePct), absorbedPct: 0 };
  }
  const loss = Math.abs(indexReturnPct);
  const absorbed = Math.min(loss, CONTRACT.shieldRatePct);
  return { creditedPct: -(loss - absorbed), absorbedPct: absorbed };
}

/** Withdrawal math for the current contract year. Pure. */
export function withdrawalMath(amount: number): {
  freeAvailable: number;
  freePortion: number;
  excessPortion: number;
  chargePct: number;
  charge: number;
  netReceived: number;
  newContractValue: number;
  baseReductionPct: number;
  newBenefitBase: number;
} {
  const freeAvailable = CONTRACT.freeWithdrawalAvailable - CONTRACT.freeWithdrawalUsed;
  const freePortion = Math.min(amount, freeAvailable);
  const excessPortion = Math.max(0, amount - freePortion);
  const chargePct = CONTRACT.currentSurrenderChargePct;
  const charge = Math.round(excessPortion * (chargePct / 100));
  const netReceived = amount - charge;
  const newContractValue = CONTRACT.contractValue - amount;
  const baseReductionPct = (amount / CONTRACT.contractValue) * 100;
  const newBenefitBase = Math.round(
    CONTRACT.benefitBase * (1 - amount / CONTRACT.contractValue),
  );
  return {
    freeAvailable,
    freePortion,
    excessPortion,
    chargePct,
    charge,
    netReceived,
    newContractValue,
    baseReductionPct,
    newBenefitBase,
  };
}

/** Lifetime income at a given start age. Pure. */
export function incomeAtAge(age: number): {
  base: number;
  ratePct: number;
  annual: number;
  monthly: number;
} {
  const clamped = Math.min(Math.max(age, 65), 70);
  const ratePct = CONTRACT.payoutRatesByAge[clamped] ?? 5.4;
  const base = benefitBaseAtAge(clamped);
  const annual = Math.round(base * (ratePct / 100));
  return { base, ratePct, annual, monthly: Math.round(annual / 12) };
}

export function runScenario(
  scenarioTypeId: string,
  parameters: Record<string, string>,
): ScenarioResultPayload {
  const now = new Date().toISOString();
  const type = SCENARIO_TYPES.find((t) => t.id === scenarioTypeId);
  if (!type) {
    throw Object.assign(new Error(`Unknown scenario type: ${scenarioTypeId}`), {
      statusCode: 400,
    });
  }

  const common = {
    scenarioTypeId: type.id,
    title: type.title,
    question: type.question,
    calculationTimestamp: now,
    disclaimer: ESTIMATE_DISCLAIMER,
  };

  switch (type.id) {
    case "market_change": {
      const change = num(parameters, "indexChange", -15);
      const { creditedPct, absorbedPct } = shieldOutcome(change);
      const strategyPortion = CONTRACT.contractValue - CONTRACT.fixedAccountBalance;
      const strategyAfter = Math.round(strategyPortion * (1 + creditedPct / 100));
      const outcomes: ScenarioOutcome[] = [
        {
          label: "Index result over the period",
          before: null,
          after: pct(change),
          explanation: "The assumption you chose for the full six-year outcome period.",
          isEstimate: false,
          tone: "neutral",
        },
        {
          label: "Loss absorbed by your 10% shield",
          before: null,
          after: change < 0 ? plainPct(absorbedPct, 1) : "Not needed — the index gained",
          explanation:
            change < 0
              ? "Your contract absorbs the first 10 percentage points of any index loss."
              : "The shield only comes into play when the index is down at the end of the period.",
          isEstimate: false,
          tone: change < 0 ? "positive" : "neutral",
        },
        {
          label: "Rate applied to your strategy value",
          before: null,
          after: pct(creditedPct),
          explanation:
            change >= 0
              ? change > CONTRACT.capRatePct
                ? `Gains are credited up to your 18% cap, so ${pct(CONTRACT.capRatePct)} would apply.`
                : "Positive index results under the 18% cap are credited in full."
              : creditedPct === 0
                ? "The shield absorbed the entire decline. No loss would be applied to you."
                : "Only the portion of the loss beyond the 10% shield would be applied.",
          isEstimate: false,
          tone: creditedPct > 0 ? "positive" : creditedPct === 0 ? "positive" : "caution",
        },
        {
          label: "Illustrative strategy value at period end",
          before: usd(strategyPortion),
          after: usd(strategyAfter),
          explanation:
            "Applies the credited rate to the portion of today's value in the index strategy. Your fixed account continues earning 3.00% separately.",
          isEstimate: true,
          tone: strategyAfter >= strategyPortion ? "positive" : "caution",
        },
      ];
      return {
        ...common,
        assumptions: [
          { label: "Index change over full period", value: pct(change) },
          { label: "Shield rate", value: plainPct(CONTRACT.shieldRatePct) },
          { label: "Cap rate", value: plainPct(CONTRACT.capRatePct) },
          { label: "Strategy portion of today's value", value: usd(strategyPortion) },
          { label: "Applies at period end", value: "March 31, 2028" },
        ],
        outcomes,
        narrative:
          change < 0
            ? absorbedPct >= Math.abs(change)
              ? `If the index finished the period down ${plainPct(Math.abs(change), 1)}, your shield would absorb all of it. Your strategy value would not be reduced by the market at the end of the period.`
              : `If the index finished the period down ${plainPct(Math.abs(change), 1)}, your shield would absorb the first 10 points. Only ${pct(creditedPct)} would be applied to your strategy value.`
            : `If the index finished the period up ${plainPct(change, 1)}, your strategy would be credited ${pct(creditedPct)}${change > CONTRACT.capRatePct ? " — the maximum under your 18% cap" : ""}.`,
        considerations: [
          "Shield and cap results are applied once, at the end of the outcome period on March 31, 2028 — not day by day.",
          "Before that date, your contract value moves with an interim value calculation, which can differ from the end-of-period result.",
          "This scenario holds everything else constant; it does not project fixed account interest or rider charges.",
        ],
        advisorReviewRecommended: false,
        confidence: {
          level: "high",
          note: "Calculated directly from your contract's shield and cap rules. The index change itself is your assumption, not a prediction.",
        },
        rulesUsed: [REFS.shield(), REFS.cap(), REFS.howShieldWorks(), REFS.interimValue()],
      };
    }

    case "withdrawal": {
      const amount = Math.max(0, num(parameters, "amount", 25000));
      const w = withdrawalMath(amount);
      const outcomes: ScenarioOutcome[] = [
        {
          label: "Covered by your penalty-free amount",
          before: null,
          after: usd(w.freePortion),
          explanation: `You can withdraw up to ${usd(w.freeAvailable)} this contract year with no charge.`,
          isEstimate: false,
          tone: "positive",
        },
        {
          label: "Amount above the free limit",
          before: null,
          after: w.excessPortion > 0 ? usd(w.excessPortion) : "None",
          explanation:
            w.excessPortion > 0
              ? `This portion is subject to the year-5 withdrawal charge of ${plainPct(w.chargePct)}.`
              : "Your entire withdrawal fits within the free amount, so no charge applies.",
          isEstimate: false,
          tone: w.excessPortion > 0 ? "caution" : "positive",
        },
        {
          label: "Withdrawal charge",
          before: null,
          after: w.charge > 0 ? usd(w.charge) : "$0",
          explanation:
            w.charge > 0
              ? `${plainPct(w.chargePct)} of ${usd(w.excessPortion)}. This charge ends after contract year 6 (March 2028).`
              : "No charge — the withdrawal stays within your free amount.",
          isEstimate: true,
          tone: w.charge > 0 ? "caution" : "positive",
        },
        {
          label: "You would receive (before taxes)",
          before: null,
          after: usd(w.netReceived),
          explanation: "The requested amount minus any withdrawal charge. Taxes may also apply depending on your situation.",
          isEstimate: true,
          tone: "neutral",
        },
        {
          label: "Contract value afterward",
          before: usd(CONTRACT.contractValue),
          after: usd(w.newContractValue),
          explanation: "Your value is reduced by the full amount withdrawn.",
          isEstimate: true,
          tone: "neutral",
        },
        {
          label: "Protected income base afterward",
          before: usd(CONTRACT.benefitBase),
          after: usd(w.newBenefitBase),
          explanation: `Withdrawals reduce the benefit base proportionally — here by ${plainPct(w.baseReductionPct, 1)}. This permanently lowers future lifetime income.`,
          isEstimate: true,
          tone: "caution",
        },
      ];
      return {
        ...common,
        assumptions: [
          { label: "Withdrawal amount", value: usd(amount) },
          { label: "Penalty-free available this year", value: usd(w.freeAvailable) },
          { label: "Current contract year", value: `Year 5 (charge ${plainPct(w.chargePct)})` },
          { label: "Values as of", value: "August 5, 2026" },
        ],
        outcomes,
        narrative:
          w.excessPortion === 0
            ? `A ${usd(amount)} withdrawal fits entirely within your ${usd(w.freeAvailable)} penalty-free amount. No withdrawal charge would apply, and you would receive ${usd(w.netReceived)} before taxes. Your protected income base would still be reduced, to ${usd(w.newBenefitBase)}.`
            : `Of a ${usd(amount)} withdrawal, ${usd(w.freePortion)} is penalty-free and ${usd(w.excessPortion)} would carry a ${plainPct(w.chargePct)} charge (${usd(w.charge)}). You would receive about ${usd(w.netReceived)} before taxes, and your protected income base would fall to ${usd(w.newBenefitBase)}.`,
        considerations: [
          "Withdrawals before age 59½ can carry an additional 10% federal tax penalty — that does not apply at your age, but ordinary income tax may.",
          `Waiting until after March 31, 2028 removes the withdrawal charge entirely.`,
          "Splitting a large withdrawal across contract years can keep more of it within the free amount.",
          "The reduction to your protected income base is permanent, even if markets recover.",
        ],
        advisorReviewRecommended: w.excessPortion > 0,
        confidence: {
          level: "high",
          note: "Charge and base-reduction math comes directly from your contract's rules. Tax treatment is not calculated here.",
        },
        rulesUsed: [REFS.freeWithdrawal(), REFS.surrender(), REFS.excessWithdrawals()],
      };
    }

    case "income_start_age": {
      const startAge = Math.round(num(parameters, "startAge", 67));
      const chosen = incomeAtAge(startAge);
      const now67 = incomeAtAge(67);
      const outcomes: ScenarioOutcome[] = [67, 68, 70].map((age) => {
        const r = incomeAtAge(age);
        const isChosen = age === startAge;
        return {
          label: `Start at ${age}${age === 67 ? " (this year)" : ` (${age - 67} year${age - 67 > 1 ? "s" : ""} from now)`}`,
          before: null,
          after: `${usd(r.annual)} / year  (${usd(r.monthly)} / month)`,
          explanation: `Benefit base of ${usd(r.base)} × ${r.ratePct.toFixed(2)}% rate at age ${age}. Guaranteed for life once started.`,
          isEstimate: true,
          tone: isChosen ? "positive" : "neutral",
        };
      });
      return {
        ...common,
        assumptions: [
          { label: "Income option", value: "Single life, per your rider" },
          { label: "Benefit base today", value: usd(CONTRACT.benefitBase) },
          { label: "Roll-up while waiting", value: `${CONTRACT.rollUpRatePct}% simple per anniversary` },
          { label: "Rates by age", value: "67: 5.40% · 68: 5.55% · 70: 5.85%" },
        ],
        outcomes,
        narrative: `If income begins at ${startAge}, the rider would pay about ${usd(chosen.annual)} per year (${usd(chosen.monthly)} per month) for life. Waiting from 67 to 70 raises the annual amount by about ${usd(incomeAtAge(70).annual - now67.annual)}, because both the rate and the benefit base increase — but it also means ${70 - 67} fewer years of payments. Neither choice is automatically better; it depends on your health, other income, and plans.`,
        considerations: [
          "Once income starts, the rate is locked and the benefit base stops growing.",
          "Starting income does not end your contract — remaining value stays invested with its protections.",
          "Payments continue for life even if the contract value is eventually exhausted, as long as withdrawals stay within rider limits.",
          "Taxes apply to income payments; the timing choice can also interact with Social Security and Medicare thresholds.",
        ],
        advisorReviewRecommended: true,
        confidence: {
          level: "high",
          note: "Income figures use your rider's printed rates and roll-up schedule. The decision itself involves tradeoffs this tool does not weigh.",
        },
        rulesUsed: [REFS.benefitBase(), REFS.payoutRates(), REFS.incomeStart()],
      };
    }

    case "hold_to_maturity": {
      const assumed = num(parameters, "assumedIndexReturn", -7);
      const { creditedPct, absorbedPct } = shieldOutcome(assumed);
      const strategyPortion = CONTRACT.contractValue - CONTRACT.fixedAccountBalance;
      const strategyAfter = Math.round(strategyPortion * (1 + creditedPct / 100));
      const fixedAfter = Math.round(
        CONTRACT.fixedAccountBalance * Math.pow(1 + CONTRACT.fixedAccountRatePct / 100, 1.65),
      );
      const outcomes: ScenarioOutcome[] = [
        {
          label: "Days remaining in your outcome period",
          before: null,
          after: `${Math.max(0, Math.round((Date.UTC(2028, 2, 31) - Date.now()) / 86_400_000))} days`,
          explanation: "Your period ends March 31, 2028. Nothing is required from you before then.",
          isEstimate: false,
          tone: "neutral",
        },
        {
          label: "Index adjustment under your assumption",
          before: null,
          after: pct(creditedPct),
          explanation:
            assumed < 0
              ? `The shield absorbs ${plainPct(absorbedPct, 1)} of the assumed ${plainPct(Math.abs(assumed), 1)} decline.`
              : `Credited in full because it is under your 18% cap.`,
          isEstimate: true,
          tone: creditedPct >= 0 ? "positive" : "caution",
        },
        {
          label: "Illustrative strategy value (Mar 2028)",
          before: usd(strategyPortion),
          after: usd(strategyAfter),
          explanation: "Today's strategy value with the end-of-period adjustment applied.",
          isEstimate: true,
          tone: strategyAfter >= strategyPortion ? "positive" : "caution",
        },
        {
          label: "Illustrative fixed account (Mar 2028)",
          before: usd(CONTRACT.fixedAccountBalance),
          after: usd(fixedAfter),
          explanation: "Continues earning the guaranteed 3.00% until the period ends.",
          isEstimate: true,
          tone: "positive",
        },
        {
          label: "Withdrawal charge after March 2028",
          before: `${plainPct(CONTRACT.currentSurrenderChargePct)} today`,
          after: "0%",
          explanation: "The charge schedule ends after contract year 6, so your full value becomes penalty-free.",
          isEstimate: false,
          tone: "positive",
        },
      ];
      return {
        ...common,
        assumptions: [
          { label: "Assumed index return at Mar 31, 2028", value: pct(assumed) },
          { label: "Rider charges", value: "Continue quarterly until then" },
          { label: "No withdrawals taken", value: "Assumed" },
        ],
        outcomes,
        narrative: `Doing nothing is a real option. Under your assumption of ${pct(assumed)} at period end, the shield/cap rules would apply ${pct(creditedPct)} to your strategy value, your fixed account keeps earning 3.00%, and after March 31, 2028 every withdrawal charge disappears. At that point you would choose: lock in and renew into a new strategy, take income, or move the money — with no charge.`,
        considerations: [
          "The end-of-period result depends on the index level on one date: March 31, 2028.",
          "You will receive renewal options about 60 days before the period ends.",
          "Rider charges continue and are already reflected in your quarterly statements.",
        ],
        advisorReviewRecommended: false,
        confidence: {
          level: "medium",
          note: "The shield/cap math is exact; the index assumption and fixed-account projection are illustrative.",
        },
        rulesUsed: [REFS.outcomePeriod(), REFS.shield(), REFS.cap(), REFS.fixedAccount()],
      };
    }

    case "beneficiary_check": {
      const basis = parameters["basis"] ?? "today";
      const withContingent = basis === "with_contingent";
      const outcomes: ScenarioOutcome[] = [
        {
          label: "Death benefit today",
          before: null,
          after: usd(CONTRACT.deathBenefit),
          explanation:
            "The greater of your contract value and your purchase payments (adjusted for withdrawals). Paid directly to beneficiaries, outside probate.",
          isEstimate: true,
          tone: "neutral",
        },
        {
          label: "Primary beneficiary",
          before: null,
          after: `Michael Walker (son) — 100% (${usd(CONTRACT.deathBenefit)})`,
          explanation: "Receives the full benefit if he survives you.",
          isEstimate: false,
          tone: "neutral",
        },
        {
          label: "If Michael could not receive it",
          before: null,
          after: withContingent
            ? "Paid to your contingent beneficiary directly"
            : "Paid to your estate — probate likely",
          explanation: withContingent
            ? "A contingent beneficiary receives the benefit directly, keeping it out of probate."
            : "With no contingent beneficiary on file, the benefit would go to your estate, which can mean months of delay and legal costs.",
          isEstimate: false,
          tone: withContingent ? "positive" : "caution",
        },
      ];
      return {
        ...common,
        assumptions: [
          { label: "Contract value", value: usd(CONTRACT.contractValue) },
          { label: "Purchase payments (adjusted)", value: usd(CONTRACT.purchasePayment) },
          { label: "Designations on file", value: withContingent ? "Primary + contingent (hypothetical)" : "Primary only" },
        ],
        outcomes,
        narrative: withContingent
          ? "With a contingent beneficiary added, every path leads directly to your family: Michael first, and your contingent beneficiary if he cannot receive it. Nothing routes through probate."
          : "Today, everything goes to Michael. But if he could not receive the benefit, there is no backup on file — the money would go to your estate and likely through probate. Adding a contingent beneficiary takes about five minutes and closes that gap.",
        considerations: [
          "Beneficiary designations override your will for this contract.",
          "You can name multiple contingent beneficiaries with percentage shares.",
          "Review designations after major life events: marriages, births, deaths, divorces.",
        ],
        advisorReviewRecommended: false,
        confidence: {
          level: "high",
          note: "Based on the designations currently on file and your contract's death benefit provision.",
        },
        rulesUsed: [REFS.deathBenefit(), REFS.beneficiary()],
      };
    }

    default:
      throw Object.assign(new Error(`Unhandled scenario type: ${type.id}`), {
        statusCode: 400,
      });
  }
}

export function scenarioRulesSources(): SourceRef[] {
  return [REFS.shield(), REFS.cap(), REFS.freeWithdrawal(), REFS.surrender()];
}
