/**
 * Content review register — a FINRA-2210-style review-and-approval trail for
 * every customer-facing string the prototype serves: curated assistant
 * answers and the Today page cards.
 *
 * Synthetic demonstration only: reviewers, review references, and approvals
 * are illustrative, not real compliance records.
 */
import { listCuratedAnswers } from "./assistant";

export interface ContentReviewItem {
  id: string;
  surface: string;
  title: string;
  excerpt: string;
  status: "approved" | "pending";
  reviewer: string | null;
  reviewerRole: string | null;
  reviewedAt: string | null;
  reviewRef: string | null;
  note: string;
}

interface ReviewMeta {
  title: string;
  status: "approved" | "pending";
  reviewedAt: string | null;
  reviewRef: string | null;
  note: string;
}

const REVIEWER = "Maria Delgado";
const REVIEWER_ROLE = "Advertising Review Principal (synthetic)";
const STANDARD_NOTE =
  "Reviewed against the educational-only boundary: fair and balanced, no performance promises, no advice language, every figure traceable to a cited document section.";

/** Review metadata for curated assistant answers, keyed by answer id. */
const ANSWER_REVIEWS: Record<string, ReviewMeta> = {
  "advice-boundary": meta("Advice-boundary refusal message", "2026-05-12", "CR-2026-0102"),
  "ownership-transition": meta("Ownership transition answer", "2026-07-30", "CR-2026-0231", "Expedited review after the Aquarian announcement; legal sign-off on regulator-approval language."),
  shield: meta("Shield / downside protection answer", "2026-05-12", "CR-2026-0103"),
  cap: meta("Cap / upside answer", "2026-05-12", "CR-2026-0104"),
  "value-change": meta("Statement value-change answer", "2026-07-15", "CR-2026-0198", "Re-approved with Q2 2026 statement figures."),
  withdrawal: meta("Withdrawal rules answer", "2026-05-12", "CR-2026-0105"),
  income: meta("Lifetime income answer", "2026-05-12", "CR-2026-0106"),
  "benefit-base": meta("Benefit base explainer answer", "2026-05-12", "CR-2026-0107"),
  beneficiary: meta("Beneficiary / death benefit answer", "2026-06-02", "CR-2026-0141"),
  "outcome-period": meta("Outcome period answer", "2026-05-12", "CR-2026-0108"),
  fees: meta("Fees and charges answer", "2026-05-12", "CR-2026-0109"),
  address: meta("Address change status answer", "2026-07-29", "CR-2026-0225"),
  taxes: meta("Tax boundary answer", "2026-05-12", "CR-2026-0110", "Confirms general-information-only framing; personal tax advice deferred to professionals."),
  "market-today": {
    title: "Current market context answer",
    status: "pending",
    reviewedAt: null,
    reviewRef: "CR-2026-0240",
    note: "Quarterly re-approval in progress: cited index level (4,209.47 / −7.4%) is being re-verified against the August market data refresh.",
  },
  "am-i-ok": meta("Reassurance ('am I ok') answer", "2026-06-02", "CR-2026-0142", "Tone review: reassurance grounded strictly in contract facts, no predictions."),
  refusal: meta("Out-of-scope refusal message", "2026-05-12", "CR-2026-0111"),
};

/** Today page cards (ids match buildTodaySummary in customer.ts). */
const TODAY_CARDS: (ReviewMeta & { id: string; excerpt: string })[] = [
  {
    id: "today-headline",
    excerpt: "Your retirement savings are protected and on track. / The market is down 7.4% from your starting point — and that entire decline is currently absorbed by your 10% shield.",
    ...meta("Today headline & subheadline", "2026-07-15", "CR-2026-0199"),
  },
  {
    id: "chg-statement",
    excerpt: "Your quarterly statement arrived July 15 — the market slipped this quarter, but your value held steady at $421,850.",
    ...meta("Card: quarterly statement arrived", "2026-07-15", "CR-2026-0200"),
  },
  {
    id: "chg-beneficiary",
    excerpt: "You added a contingent beneficiary — your family protection gap is closed.",
    ...meta("Card: contingent beneficiary added", "2026-06-02", "CR-2026-0143"),
  },
  {
    id: "chg-scenario",
    excerpt: "You shared a scenario with Robert Chen — your next conversation starts from the numbers.",
    ...meta("Card: scenario shared with advisor", "2026-06-02", "CR-2026-0144"),
  },
  {
    id: "chg-market",
    excerpt: "Markets moved — your protection didn't. The S&P 500 is 7.4% below your period's starting point, still inside your 10% shield.",
    title: "Card: market movement context",
    status: "pending",
    reviewedAt: null,
    reviewRef: "CR-2026-0241",
    note: "Quarterly re-approval in progress alongside the market-context assistant answer (same index figure).",
  },
  {
    id: "att-beneficiary",
    excerpt: "One thing needs your attention: no backup beneficiary. Adding a backup takes about five minutes.",
    ...meta("Card: beneficiary gap attention item", "2026-06-02", "CR-2026-0145"),
  },
  {
    id: "att-address",
    excerpt: "Your address change needs one verification step — state moves affect your tax forms.",
    ...meta("Card: address change attention item", "2026-07-29", "CR-2026-0226"),
  },
  {
    id: "att-transition-news",
    excerpt: "In the news: Brighthouse's planned change of ownership. Your guarantees are written into your contract and do not change with a change of owner.",
    ...meta("Card: ownership transition news item", "2026-07-30", "CR-2026-0232", "Expedited review after the Aquarian announcement; paired with the assistant's transition answer."),
  },
];

function meta(title: string, reviewedAt: string, reviewRef: string, note?: string): ReviewMeta {
  return { title, status: "approved", reviewedAt, reviewRef, note: note ?? STANDARD_NOTE };
}

export function listContentReviews(): ContentReviewItem[] {
  const answers: ContentReviewItem[] = listCuratedAnswers().map((a) => {
    const m = ANSWER_REVIEWS[a.id];
    return {
      id: `assistant:${a.id}`,
      surface: "Assistant curated answer",
      title: m?.title ?? `Curated answer '${a.id}'`,
      excerpt: a.excerpt.length > 220 ? `${a.excerpt.slice(0, 217)}...` : a.excerpt,
      status: m?.status ?? "pending",
      reviewer: m ? REVIEWER : null,
      reviewerRole: m ? REVIEWER_ROLE : null,
      reviewedAt: m?.reviewedAt ?? null,
      reviewRef: m?.reviewRef ?? null,
      note: m?.note ?? "Not yet submitted for review — must be approved before customer exposure.",
    };
  });
  const cards: ContentReviewItem[] = TODAY_CARDS.map((c) => ({
    id: `today:${c.id}`,
    surface: "Today card",
    title: c.title,
    excerpt: c.excerpt,
    status: c.status,
    reviewer: REVIEWER,
    reviewerRole: REVIEWER_ROLE,
    reviewedAt: c.reviewedAt,
    reviewRef: c.reviewRef,
    note: c.note,
  }));
  return [...answers, ...cards];
}
