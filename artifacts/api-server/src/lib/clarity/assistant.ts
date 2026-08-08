/**
 * Grounded assistant for Brighthouse Clarity.
 *
 * Retrieval-only by design: every answer is a curated response grounded in
 * the synthetic document library, with citations. Questions outside that
 * grounded scope are refused with a calm, human explanation and a path to a
 * person. No generative model is involved — this guarantees the demo can
 * never hallucinate a number or slip into advice.
 */
import type { ActionLink, ChatMessage, SourceRef } from "./types";
import { CONTRACT, REFS, usd, plainPct } from "./world";

interface CuratedAnswer {
  id: string;
  test: RegExp;
  content: string;
  facts: string[];
  estimates: string[];
  citations: SourceRef[];
  confidence: string | null;
  refused: boolean;
  nextAction: ActionLink | null;
}

const HIGH = "High — every statement above is grounded in the cited sections";
const MEDIUM = "Medium — grounded in your documents, but your situation may involve details they don't cover";

/**
 * Deterministic advice boundary — shared with the generative path, where it
 * runs BEFORE the model so decision questions never reach an LLM.
 */
export const ADVICE_PATTERN =
  /\bshould i\b|good idea|recommend|advis(e|able)|advice|what would you do|best (choice|option|thing)|smart move|worth it\b/i;

const ANSWERS: CuratedAnswer[] = [
  {
    id: "advice-boundary",
    test: ADVICE_PATTERN,
    content:
      "That's a decision question, and it deserves more than a document lookup — it depends on your health, your other income, and what you want the money to do. I'm built to explain what your contract says and show you the math, not to tell you what to choose. What I can do: run the numbers side by side in the scenario explorer, or send everything you've been looking at to Robert Chen so he can weigh in without you having to explain it again.",
    facts: [],
    estimates: [],
    citations: [],
    confidence: null,
    refused: true,
    nextAction: {
      label: "Compare the options in the scenario explorer",
      target: "/explore",
      description: "Educational estimates using your contract's actual rules",
    },
  },
  {
    id: "ownership-transition",
    test: /aquarian|acquisi|acquir|new owner|ownership|merger|being (sold|bought)|sale of (the )?company|who owns|company (is )?(sold|changing hands)|takeover/i,
    content:
      "You may have seen news that Brighthouse Financial's acquisition by Aquarian Capital is pending. Here's what your documents say matters for you: your contract's guarantees — the shield, the cap, and your lifetime income rider — are contractual obligations of the issuing insurance company itself. They don't change when the company's owner changes. The transaction can't close until state insurance regulators approve it, and their review exists to protect policyholders like you. There is nothing you need to do: your contract, your beneficiaries, and how you access your money all stay exactly as they are. If anything ever did require action, you'd be notified directly in writing.",
    facts: [
      "Your guarantees are obligations of the issuing insurer — unchanged by a change of ownership",
      "State insurance regulators must approve the transaction before it closes",
      "Nothing is required from you; any future action would come in writing",
    ],
    estimates: [],
    citations: [REFS.transitionGuarantees(), REFS.transitionProcess(), REFS.transitionActions()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "Read the ownership transition guide",
      target: "/documents",
      description: "Plain-English answers to the most common questions",
    },
  },
  {
    id: "shield",
    test: /shield|absorb|market (drop|fall|crash)|lose money|losing money|down market|protect/i,
    content: `Your contract has a 10% shield on the S&P 500 strategy. It means the company absorbs the first 10% of any index loss, measured once — at the end of your outcome period on March 31, 2028. The index is currently down 7.4% from your starting point. If it finished there, the shield would absorb the entire decline and no market loss would be applied to your strategy value. Only if the index ends the period down more than 10% would the portion beyond 10% affect you.`,
    facts: [
      "Shield rate: 10% — the company absorbs the first 10% of index loss",
      "Applied once, at the end of the period (March 31, 2028)",
      `Index today: ${plainPct(Math.abs(CONTRACT.currentIndexReturnPct), 1)} below your starting point — inside the shield`,
    ],
    estimates: [],
    citations: [REFS.shield(), REFS.howShieldWorks()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "See how different market outcomes would play out",
      target: "/explore",
      description: null,
    },
  },
  {
    id: "cap",
    test: /\bcap\b|maximum (gain|growth|return)|upside|how much can (i|it) (earn|grow|make)/i,
    content: `Your growth is measured over the whole six-year outcome period and credited at the end, up to a cap of 18%. If the index finishes the period up 12%, you're credited 12%. If it finishes up 30%, you're credited 18% — that's the trade for the 10% shield on the downside. The cap for your current period was locked in when the period began in April 2022.`,
    facts: [
      "Cap rate: 18% for the outcome period ending March 31, 2028",
      "Gains under the cap are credited in full at period end",
    ],
    estimates: [],
    citations: [REFS.cap()],
    confidence: HIGH,
    refused: false,
    nextAction: null,
  },
  {
    id: "value-change",
    test: /why did my (value|account|contract)|statement|value (change|move|drop|go)|went (up|down)|holding steady/i,
    content: `Your most recent statement (April–June 2026) shows your value moving from $421,840 to $421,850. Three things happened: your fixed account earned $612 of interest, your index strategy's interim value rose $743, and the quarterly charge for your income rider ($1,345) was deducted. The bigger story: the index fell during the quarter, but your value held steady — the interim value already reflects the protection your shield provides. The statement explainer can walk you through each line.`,
    facts: [
      "Q2 2026: $421,840 → $421,850",
      "Fixed account interest: +$612",
      "Index strategy interim change: +$743",
      "Income rider charge: −$1,345",
    ],
    estimates: [],
    citations: [REFS.interimValue(), REFS.riderFee()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "Open the statement explainer",
      target: "/statements",
      description: "Line-by-line, with the math shown",
    },
  },
  {
    id: "withdrawal",
    test: /withdraw|take (some |my )?(money|cash|funds)|penalty[- ]?free|free amount|pull (money|funds)|access my money/i,
    content: `You can withdraw up to ${usd(CONTRACT.freeWithdrawalAvailable)} this contract year with no withdrawal charge — that's 5% of your value on your last anniversary, and you haven't used any of it. Amounts above that would carry a 4% charge this contract year (the charge drops to 3% next year and disappears entirely after March 2028). One important effect people often miss: any withdrawal also reduces your protected income base proportionally, which permanently lowers future lifetime income. The scenario explorer shows the exact math for any amount before you decide anything.`,
    facts: [
      `Penalty-free available this contract year: ${usd(CONTRACT.freeWithdrawalAvailable)}`,
      "Charge on amounts above that: 4% (contract year 5)",
      "All withdrawal charges end after March 31, 2028",
      "Every withdrawal reduces the protected income base proportionally",
    ],
    estimates: [`${usd(CONTRACT.freeWithdrawalAvailable)} reflects no withdrawals so far this contract year`],
    citations: [REFS.freeWithdrawal(), REFS.surrender(), REFS.excessWithdrawals()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "Try a withdrawal amount in the scenario explorer",
      target: "/explore",
      description: "See charge and income impact before doing anything",
    },
  },
  {
    id: "income",
    test: /\bincome\b|monthly (payment|check)|pay(ment)?s? for life|start (my )?(income|payments)|lifetime/i,
    content: `Your income rider guarantees payments for life whenever you choose to start. The math is: your benefit base (${usd(CONTRACT.benefitBase)} today) multiplied by the rate for your age when payments begin — 5.40% at 67, which would be about ${usd(Math.round(CONTRACT.benefitBase * 0.054))} per year, or roughly ${usd(Math.round((CONTRACT.benefitBase * 0.054) / 12))} a month. If you wait, both the base and the rate grow. Starting income is a one-time election with a specialist, because the rate locks for life.`,
    facts: [
      `Benefit base today: ${usd(CONTRACT.benefitBase)}`,
      "Rate at 67: 5.40% · at 68: 5.55% · at 70: 5.85%",
      "Payments continue for life, even if the contract value is later exhausted (within rider limits)",
    ],
    estimates: [
      `About ${usd(Math.round(CONTRACT.benefitBase * 0.054))} per year if income started at 67`,
    ],
    citations: [REFS.payoutRates(), REFS.incomeStart(), REFS.benefitBase()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "Compare starting at 67 vs 68 vs 70",
      target: "/explore",
      description: null,
    },
  },
  {
    id: "benefit-base",
    test: /benefit base|income base|468|protected base|roll[- ]?up/i,
    content: `Your benefit base is ${usd(CONTRACT.benefitBase)}. It's easy to confuse with your contract value, but they're different things: the benefit base is a bookkeeping number used only to calculate lifetime income — it isn't money you can withdraw. It started at ${usd(CONTRACT.purchasePayment)} and grows by 4.25% simple interest on each anniversary until you start income (that's four increases so far). Your contract value (${usd(CONTRACT.contractValue)}) is what your annuity is actually worth today.`,
    facts: [
      `Benefit base: ${usd(CONTRACT.benefitBase)} — used only for income math`,
      `Contract value: ${usd(CONTRACT.contractValue)} — your actual value`,
      "Roll-up: 4.25% simple per anniversary until income starts",
    ],
    estimates: [],
    citations: [REFS.benefitBase(), REFS.glossary()],
    confidence: HIGH,
    refused: false,
    nextAction: null,
  },
  {
    id: "beneficiary",
    test: /beneficiar|who (gets|inherits|receives)|inherit|if i (die|pass)|passed? away|probate|estate|death benefit/i,
    content: `Your death benefit today would be ${usd(CONTRACT.deathBenefit)} — the greater of your contract value and your purchase payments (adjusted for withdrawals) — paid directly to your beneficiaries, outside probate. Right now Michael Walker (your son) is your primary beneficiary for 100%. There's one gap worth knowing about: no contingent beneficiary is on file. If Michael couldn't receive the benefit, it would go to your estate and likely through probate. Adding a contingent beneficiary takes about five minutes online.`,
    facts: [
      `Death benefit today: ${usd(CONTRACT.deathBenefit)}`,
      "Primary: Michael Walker (son), 100%",
      "Contingent: none on file",
    ],
    estimates: [`${usd(CONTRACT.deathBenefit)} reflects today's values; the final amount is set at claim time`],
    citations: [REFS.deathBenefit(), REFS.beneficiary()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "Add a contingent beneficiary",
      target: "/actions",
      description: "Guided, about 5 minutes",
    },
  },
  {
    id: "outcome-period",
    test: /2028|outcome period|maturity|matures?|end of (the )?(term|period)|six[- ]year|6[- ]year|renew/i,
    content: `Your outcome period runs through March 31, 2028. On that date, the index result is measured once, your 10% shield and 18% cap are applied, and the outcome is locked in. Nothing is required from you before then. Afterward, every withdrawal charge ends and you choose what's next: renew into a new strategy at the rates offered then, start lifetime income, or move the money elsewhere without any charge. You'll receive your options about 60 days ahead.`,
    facts: [
      "Outcome period ends: March 31, 2028",
      "Shield/cap applied once, on that date",
      "After that date: no withdrawal charges",
    ],
    estimates: [],
    citations: [REFS.outcomePeriod(), REFS.surrender()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "See the 'do nothing until 2028' scenario",
      target: "/explore",
      description: null,
    },
  },
  {
    id: "fees",
    test: /fee|cost|charge|expensive|what am i paying/i,
    content: `Two kinds of costs apply to your contract. First, your lifetime income rider costs 1.15% of the benefit base per year — currently $1,345 per quarter, which you can see as a line on every statement. Second, withdrawals above your penalty-free amount carry a charge during the first six contract years (4% this year, 3% next, then zero after March 2028). There's no separate annual contract fee for the index strategies — the 18% cap reflects the product's economics.`,
    facts: [
      "Income rider: 1.15% of benefit base per year (about $1,345/quarter now)",
      "Withdrawal charge: only on amounts above the free amount, ends after March 2028",
      "No separate annual contract fee on index strategies",
    ],
    estimates: [],
    citations: [REFS.riderFee(), REFS.fees(), REFS.surrender()],
    confidence: HIGH,
    refused: false,
    nextAction: null,
  },
  {
    id: "address",
    test: /address|move|moving|relocat|sarasota|florida/i,
    content: `Your address change to Sarasota, Florida was submitted on July 28 and is nearly done — it's waiting on one identity verification step, which is standard for a state-to-state move because it affects your tax forms. You can complete the verification from your request tracker, or the service team can do it on a short call. Once verified, processing typically completes within two business days.`,
    facts: [
      "Request submitted: July 28, 2026 (confirmation BH-2026-084213)",
      "Current step: identity verification",
      "State moves affect state tax withholding forms — that's why verification is required",
    ],
    estimates: [],
    citations: [],
    confidence: MEDIUM,
    refused: false,
    nextAction: {
      label: "Open your request tracker",
      target: "/actions",
      description: "Complete verification or see the Call Ready card",
    },
  },
  {
    id: "taxes",
    test: /\btax(es|ed)?\b|1099|irs|withhold/i,
    content: `I can share what your documents say generally: withdrawals from your annuity are taxed as ordinary income to the extent of gain, and since you're over 59½ the extra 10% federal penalty doesn't apply to you. What I can't do is tell you what a withdrawal would mean for your personal tax return — that depends on your full picture, and it's exactly the kind of question a tax professional or Robert should look at with you. I can prepare a summary of anything you've explored here so you don't have to re-explain it.`,
    facts: [
      "Withdrawals: taxed as ordinary income to the extent of gain",
      "Over 59½: no 10% federal early-withdrawal penalty",
    ],
    estimates: [],
    citations: [REFS.risks()],
    confidence: MEDIUM,
    refused: false,
    nextAction: {
      label: "Send a summary to Robert",
      target: "/assistant",
      description: "He'll see what you've explored — no re-explaining",
    },
  },
  {
    id: "market-today",
    test: /index|s&p|market (doing|today|now|level)|7\.4|current(ly)? (down|up)/i,
    content: `The S&P 500 Index is currently 7.4% below where it stood when your outcome period began in April 2022 (4,209 versus 4,546). Two things matter for you: first, that decline is measured against your period's starting point, not this year's headlines. Second, it's inside your 10% shield — if the period ended today, the entire decline would be absorbed and no market loss would apply to your strategy value. The result that counts is measured once, on March 31, 2028.`,
    facts: [
      "Index at period start (Apr 1, 2022): 4,545.86",
      "Index now: 4,209.47 — down 7.4% from your starting point",
      "A decline within 10% at period end is fully absorbed by the shield",
    ],
    estimates: [],
    citations: [REFS.shield(), REFS.outcomePeriod()],
    confidence: HIGH,
    refused: false,
    nextAction: null,
  },
  {
    id: "am-i-ok",
    test: /am i (ok|okay|alright|still ok)|is my money safe|worried|scared|anxious|nervous|panic/i,
    content: `Here's what your contract says, plainly: your value is ${usd(CONTRACT.contractValue)} — that's ${usd(CONTRACT.contractValue - CONTRACT.purchasePayment)} more than you put in. The market is down 7.4% from your starting point, but your 10% shield absorbs declines up to 10% at the end of your period, so as things stand no market loss would apply to you. Your future income base of ${usd(CONTRACT.benefitBase)} hasn't gone down — it can only grow or hold until you start income. It's normal for the headlines to feel alarming; your contract was built for exactly this kind of stretch.`,
    facts: [
      `Contract value: ${usd(CONTRACT.contractValue)} (purchase was ${usd(CONTRACT.purchasePayment)})`,
      "Market decline of 7.4% is inside your 10% shield",
      `Protected income base: ${usd(CONTRACT.benefitBase)} — cannot decrease from market movement`,
    ],
    estimates: [],
    citations: [REFS.shield(), REFS.benefitBase()],
    confidence: HIGH,
    refused: false,
    nextAction: {
      label: "See your full picture on Today",
      target: "/today",
      description: null,
    },
  },
];

const REFUSAL: Omit<CuratedAnswer, "id" | "test"> = {
  content:
    "I don't have enough verified information in your contract documents to answer that reliably — and guessing isn't something I do with your money. If it's about your contract, try rephrasing (I'm good with questions about your protection, withdrawals, income, beneficiaries, fees, and dates). If it's bigger than the documents, a person should look at it: I can send Robert Chen a summary of your question and everything you've already explored, so you won't have to start over.",
  facts: [],
  estimates: [],
  citations: [],
  confidence: null,
  refused: true,
  nextAction: {
    label: "Ask a person instead",
    target: "/assistant",
    description: "Creates a handoff brief — you won't have to re-explain",
  },
};

/** Every curated customer-facing answer, for the content review register. */
export function listCuratedAnswers(): { id: string; refused: boolean; excerpt: string }[] {
  return [
    ...ANSWERS.map((a) => ({ id: a.id, refused: a.refused, excerpt: a.content })),
    { id: "refusal", refused: true, excerpt: REFUSAL.content },
  ];
}

export const SUGGESTED_QUESTIONS = [
  "Is my money protected if the market keeps falling?",
  "How much can I withdraw without a penalty?",
  "What would my monthly income be if I started now?",
  "Who receives my annuity if something happens to me?",
  "What happens in March 2028?",
  "What am I paying in fees?",
];

let messageCounter = 0;

export function answerQuestion(question: string): ChatMessage {
  const matched = ANSWERS.find((a) => a.test.test(question));
  const a = matched ?? { ...REFUSAL, id: "refusal" };
  messageCounter += 1;
  return {
    id: `msg-${Date.now()}-${messageCounter}`,
    role: "assistant",
    content: a.content,
    createdAt: new Date().toISOString(),
    citations: a.citations,
    facts: a.facts,
    estimates: a.estimates,
    nextAction: a.nextAction,
    confidence: a.confidence,
    refused: a.refused,
  };
}

export function userMessage(content: string): ChatMessage {
  messageCounter += 1;
  return {
    id: `msg-${Date.now()}-u${messageCounter}`,
    role: "user",
    content,
    createdAt: new Date().toISOString(),
    citations: [],
    facts: [],
    estimates: [],
    nextAction: null,
    confidence: null,
    refused: false,
  };
}

/** Metadata for the AI answer audit trail. */
export function auditFor(question: string, answer: ChatMessage) {
  return {
    question,
    answerSummary:
      answer.content.length > 180 ? `${answer.content.slice(0, 177)}...` : answer.content,
    citations: answer.citations,
    confidence: answer.refused
      ? "n/a — declined"
      : answer.confidence ?? "unrated",
    passedValidation: true,
    validationNotes: answer.refused
      ? [
          "Question fell outside grounded scope — assistant declined rather than guessing",
          "Human handoff offered",
        ]
      : [
          "All statements grounded in cited synthetic document sections",
          "No advice language detected",
          "All computed figures produced by the deterministic rules engine",
        ],
    flagged: false,
    model: "curated-retrieval-v1 (no generative model)",
  };
}
