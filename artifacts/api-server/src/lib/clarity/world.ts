/**
 * The synthetic world of Brighthouse Clarity.
 *
 * Everything here is fictional demonstration data. No real customer,
 * contract, pricing, or market data is used anywhere in this module.
 * Linda Walker's numbers are fixed by the concept brief and must stay
 * consistent across Today, Contract, Statements, Scenarios, Advisor,
 * Insights and Demo surfaces.
 */
import type { CallReadyCard, SourceRef } from "./types";

export const PROTOTYPE_LABEL =
  "Independent concept demonstration — synthetic data";

export const CUSTOMER_ID = "linda-walker";
export const ADVISOR_ID = "robert-chen";

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

export function usd(amount: number, cents = false): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(amount);
}

export function pct(value: number, digits = 1): string {
  const fixed = value.toFixed(digits);
  const trimmed = fixed.replace(/\.0+$/, "");
  return `${value > 0 ? "+" : ""}${trimmed}%`;
}

export function plainPct(value: number, digits = 0): string {
  return `${value.toFixed(digits).replace(/\.0+$/, "")}%`;
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function longDate(iso: string): string {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, day!)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00Z`).getTime();
  const to = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((to - from) / 86_400_000));
}

/** The synthetic world's fixed "today" — every narrative date derives from this. */
export const WORLD_TODAY_ISO = "2026-08-06";

/**
 * The in-app "today". FROZEN to the world's fixed date so countdowns and
 * "as of" labels never drift from the synthetic narrative, no matter which
 * real day the demo runs on. (Live telemetry rows still timestamp with the
 * real clock — only the story is frozen; see the live-pilot honesty rule.)
 */
export function todayIso(): string {
  return WORLD_TODAY_ISO;
}

/* ------------------------------------------------------------------ */
/* Core contract facts (fixed by the brief)                            */
/* ------------------------------------------------------------------ */

export const CONTRACT = {
  contractNumber: "BH-448-2210-S2",
  productName: "Shield Level II Annuity, 6-Year",
  productType: "Index-linked annuity",
  issueDate: "2022-04-01",
  purchasePayment: 400_000,
  contractValue: 421_850,
  anniversaryValue: 421_840, // value on Apr 1, 2026 anniversary
  benefitBase: 468_000,
  rollUpRatePct: 4.25, // simple interest per contract anniversary
  shieldRatePct: 10,
  capRatePct: 18,
  indexName: "S&P 500 Index",
  indexStartLevel: 4545.86, // Apr 1, 2022
  indexCurrentLevel: 4209.47, // synthetic current level
  currentIndexReturnPct: -7.4,
  outcomePeriodStart: "2022-04-01",
  outcomePeriodEnd: "2028-03-31",
  freeWithdrawalRatePct: 5, // of contract value on most recent anniversary
  freeWithdrawalAvailable: 21_092,
  freeWithdrawalUsed: 0,
  surrenderSchedulePct: [8, 7, 6, 5, 4, 3], // contract years 1-6
  currentContractYear: 5, // Apr 2026 – Mar 2027
  currentSurrenderChargePct: 4,
  riderFeeAnnualPct: 1.15, // of benefit base, deducted quarterly
  fixedAccountBalance: 82_410,
  fixedAccountRatePct: 3.0,
  deathBenefit: 421_850, // greater of contract value and adjusted purchase payment
  payoutRatesByAge: { 65: 5.25, 66: 5.32, 67: 5.4, 68: 5.55, 69: 5.7, 70: 5.85 } as Record<number, number>,
  ownerName: "Linda Walker",
  ownerAge: 67,
  ownerBirthYear: 1959,
} as const;

export const ADVISOR = {
  id: ADVISOR_ID,
  name: "Robert Chen",
  firm: "Meridian Wealth Partners",
  phone: "(555) 470-2211",
  email: "robert.chen@meridianwp.example",
  roleLabel: "Financial Professional",
};

export const LINDA_CONTACT = {
  email: "linda.walker@example.com",
  phone: "(555) 214-8890",
  addressLines: ["1847 Maplewood Lane", "Dayton, OH 45419"],
  pendingAddress: ["220 Harbor View Drive, Apt 304", "Sarasota, FL 34236"],
  maskedTaxId: "***-**-4417",
};

/** Benefit base if income starts at a given age (roll-up continues until income begins). */
export function benefitBaseAtAge(age: number): number {
  const anniversariesByAge: Record<number, number> = {
    67: 4, // Apr 2026
    68: 5, // Apr 2027
    69: 6, // Apr 2028
    70: 7, // Apr 2029
  };
  const n = anniversariesByAge[age] ?? 4;
  return Math.round(
    CONTRACT.purchasePayment * (1 + (n * CONTRACT.rollUpRatePct) / 100),
  );
}

/* ------------------------------------------------------------------ */
/* Source references                                                   */
/* ------------------------------------------------------------------ */

export const DOC_TITLES: Record<string, string> = {
  "doc-contract": "Your Annuity Contract",
  "doc-rider": "Lifetime Income Rider (GLWB)",
  "doc-prospectus": "Product Prospectus (May 2021)",
  "doc-guide": "Owner's Guide: Understanding Your Shield Annuity",
  "stmt-2026-q2": "Quarterly Statement — Q2 2026",
  "stmt-2026-q1": "Quarterly Statement — Q1 2026",
  "stmt-2025-q4": "Quarterly Statement — Q4 2025",
  "stmt-2025-q3": "Quarterly Statement — Q3 2025",
  "doc-confirm-2022": "Purchase Confirmation (April 2022)",
  "doc-transition": "Ownership Transition — What It Means for Your Contract",
  "doc-product-family": "Product Family Guide — Shield, SecureKey, and Companions",
};

export function ref(
  documentId: string,
  sectionId: string | null,
  sectionTitle: string,
  page: string | null,
): SourceRef {
  return {
    documentId,
    documentTitle: DOC_TITLES[documentId] ?? documentId,
    sectionId,
    sectionTitle,
    page,
  };
}

export const REFS = {
  shield: () => ref("doc-contract", "sec-shield", "Shield Rate", "p. 14"),
  cap: () => ref("doc-contract", "sec-cap", "Cap Rate", "p. 15"),
  outcomePeriod: () =>
    ref("doc-contract", "sec-outcome-period", "Outcome Period and Maturity", "p. 17"),
  fixedAccount: () =>
    ref("doc-contract", "sec-fixed-account", "Fixed Account", "p. 19"),
  freeWithdrawal: () =>
    ref("doc-contract", "sec-withdrawals", "Free Withdrawal Amount", "p. 22"),
  surrender: () =>
    ref("doc-contract", "sec-surrender", "Withdrawal Charge Schedule", "p. 23"),
  deathBenefit: () =>
    ref("doc-contract", "sec-death-benefit", "Death Benefit", "p. 31"),
  beneficiary: () =>
    ref("doc-contract", "sec-beneficiary", "Beneficiary Designations", "p. 33"),
  benefitBase: () =>
    ref("doc-rider", "sec-benefit-base", "Income Benefit Base and Roll-Up", "p. 4"),
  incomeStart: () =>
    ref("doc-rider", "sec-income-start", "Starting Lifetime Income", "p. 5"),
  payoutRates: () =>
    ref("doc-rider", "sec-payout-rates", "Lifetime Withdrawal Rates", "p. 6"),
  excessWithdrawals: () =>
    ref("doc-rider", "sec-excess", "Effect of Excess Withdrawals", "p. 8"),
  riderFee: () => ref("doc-rider", "sec-rider-fee", "Rider Charge", "p. 9"),
  howShieldWorks: () =>
    ref("doc-prospectus", "sec-how-shield-works", "How the Shield Rate Works", "p. 42"),
  interimValue: () =>
    ref("doc-prospectus", "sec-interim-value", "Interim Value Calculation", "p. 55"),
  fees: () => ref("doc-prospectus", "sec-fees", "Fees and Charges", "p. 61"),
  risks: () => ref("doc-prospectus", "sec-risks", "Principal Risks", "p. 12"),
  glossary: () => ref("doc-guide", "sec-guide-glossary", "Plain-Language Glossary", "p. 8"),
  transitionGuarantees: () =>
    ref("doc-transition", "sec-transition-guarantees", "Your Guarantees Do Not Change", "p. 1"),
  transitionProcess: () =>
    ref("doc-transition", "sec-transition-process", "What Is Happening and When", "p. 2"),
  transitionActions: () =>
    ref("doc-transition", "sec-transition-actions", "What You Need To Do", "p. 3"),
  transitionContacts: () =>
    ref("doc-transition", "sec-transition-contacts", "Questions and Who To Call", "p. 4"),
  shieldMechanics: () =>
    ref("doc-product-family", "sec-shield-mechanics", "How Shield Level II Annuities Work", "p. 2"),
  performanceLock: () =>
    ref("doc-product-family", "sec-performance-lock", "The Performance Lock Feature", "p. 4"),
};

/* ------------------------------------------------------------------ */
/* Personas                                                            */
/* ------------------------------------------------------------------ */

export const PERSONAS = [
  {
    id: CUSTOMER_ID,
    name: "Linda Walker",
    role: "customer" as const,
    title: "Customer — annuity owner, age 67",
    description:
      "Retired school administrator. Owns a Shield Level II annuity she bought in 2022 to protect retirement savings. Markets have been down and she wants to know she is still okay.",
    centralQuestion: "Am I still okay?",
    route: "/today",
    avatarInitials: "LW",
  },
  {
    id: ADVISOR_ID,
    name: "Robert Chen",
    role: "advisor" as const,
    title: "Financial professional — Meridian Wealth Partners",
    description:
      "Serves 140 households. Wants to walk into every client conversation already knowing what the client saw, asked, and tried to do.",
    centralQuestion: "Which client needs me today, and why?",
    route: "/advisor",
    avatarInitials: "RC",
  },
  {
    id: "maya-torres",
    name: "Maya Torres",
    role: "executive" as const,
    title: "Executive — customer experience intelligence",
    description:
      "Accountable for servicing cost, retention, and trust. Needs to see where customers struggle to understand — and what that confusion costs.",
    centralQuestion: "Where does confusion cost us trust and money?",
    route: "/insights",
    avatarInitials: "MT",
  },
  {
    id: "admin-governance",
    name: "Governance Console",
    role: "admin" as const,
    title: "Administration — rules, audit, and access",
    description:
      "Product rules with effective dates, every AI answer audited against its sources, and a complete trail of who did what.",
    centralQuestion: "Can we prove every answer came from the contract?",
    route: "/admin",
    avatarInitials: "GC",
  },
];

/* ------------------------------------------------------------------ */
/* Documents                                                           */
/* ------------------------------------------------------------------ */

interface WorldDocument {
  id: string;
  title: string;
  category: string;
  docType: string;
  dateLabel: string;
  description: string;
  sections: { id: string; heading: string; page: string; content: string }[];
}

export const DOCUMENTS: WorldDocument[] = [
  {
    id: "doc-transition",
    title: DOC_TITLES["doc-transition"]!,
    category: "Company updates",
    docType: "Plain-language guide",
    dateLabel: "Published August 4, 2026",
    description:
      "Brighthouse Financial's pending acquisition by Aquarian Capital, explained for contract owners: what changes, what can't change, and what — if anything — you need to do.",
    sections: [
      {
        id: "sec-transition-guarantees",
        heading: "Your Guarantees Do Not Change",
        page: "p. 1",
        content:
          "The shield rate, cap rate, and lifetime income rider in contract BH-448-2210-S2 are contractual obligations of the issuing insurance company. A change in who owns that company does not amend, reduce, or reprice any term of your contract. The reserves the insurer is required by regulation to hold for your benefit remain in place through and after any change of ownership.",
      },
      {
        id: "sec-transition-process",
        heading: "What Is Happening and When",
        page: "p. 2",
        content:
          "An acquisition of Brighthouse Financial by Aquarian Capital was announced in August 2025 and approved by stockholders. The transaction cannot close until state insurance regulators complete their review — a process designed specifically to protect policyholders. Until it closes, and after, the company continues normal operations: statements, service requests, income payments, and claims all proceed as usual.",
      },
      {
        id: "sec-transition-actions",
        heading: "What You Need To Do",
        page: "p. 3",
        content:
          "Nothing. Your contract number, beneficiary designations, withdrawal rights, and how you access your money are all unchanged. If any step were ever required from you, you would be notified directly in writing. Be cautious of anyone who urges you to exchange or surrender a contract because of ownership news — that decision deserves the same careful, personal review as any other, with your financial professional.",
      },
      {
        id: "sec-transition-contacts",
        heading: "Questions and Who To Call",
        page: "p. 4",
        content:
          "For what your documents say, ask the Clarity assistant — every answer cites its source. For what a decision would mean for you personally, talk to your financial professional, Robert Chen. For service matters, Contract Services is at (800) 555-0192, Monday–Friday, 8:30 AM – 6:30 PM ET.",
      },
    ],
  },
  {
    id: "doc-product-family",
    title: DOC_TITLES["doc-product-family"]!,
    category: "Educational guides",
    docType: "Product education",
    dateLabel: "Updated July 15, 2026",
    description:
      "How the current product generation works — Shield Level II mechanics, the Performance Lock feature, SecureKey fixed indexed annuities, and income and long-term-care companions.",
    sections: [
      {
        id: "sec-shield-mechanics",
        heading: "How Shield Level II Annuities Work",
        page: "p. 2",
        content:
          "Shield Level II annuities are registered index-linked annuities offered with 1-, 2-, 3-, and 6-year terms tracking indices such as the S&P 500, Russell 2000, MSCI EAFE, and Nasdaq-100. The Shield Rate — typically 10%, 15%, or 25% — is the portion of index loss the company absorbs at the end of a term. Growth is credited by one of several methods: a Cap Rate (up to a stated maximum), a Step Rate (a fixed credit if the index is flat or up), Step Rate Edge, or a Participation Rate. New rates are declared around the 1st and 15th of each month. Your contract is the 6-Year version tracking the S&P 500 with a 10% Shield Rate and an 18% Cap Rate.",
      },
      {
        id: "sec-performance-lock",
        heading: "The Performance Lock Feature",
        page: "p. 4",
        content:
          "Newer Shield contracts include Performance Lock: once per term, the owner can lock in the current interim value, ending that term's market tracking early. Locking trades away the rest of the term's upside for certainty. Your 2022 contract predates this feature and does not include it — your outcome is measured once, at the end of your six-year term on March 31, 2028.",
      },
      {
        id: "sec-securekey",
        heading: "SecureKey Fixed Indexed Annuities",
        page: "p. 6",
        content:
          "SecureKey is a fixed indexed annuity: principal is fully protected from index losses — the trade-off is lower growth potential than a Shield contract. An optional ReadyPay rider adds a guaranteed lifetime withdrawal benefit. Shield and SecureKey answer different needs: partial protection with more upside, versus full protection with less. Which fits a given person is a decision question for them and their financial professional.",
      },
      {
        id: "sec-flexchoice-smartcare",
        heading: "Income and Long-Term-Care Companions",
        page: "p. 8",
        content:
          "The broader product family includes variable annuities with the FlexChoice Access lifetime income rider, and life insurance designed around long-term care: SmartCare, a hybrid policy that pairs a death benefit with long-term-care benefits, and SmartGuard Plus. These appear here for education only — this guide describes how products work, never which one anyone should choose.",
      },
    ],
  },
  {
    id: "doc-contract",
    title: DOC_TITLES["doc-contract"]!,
    category: "Contract documents",
    docType: "Annuity contract",
    dateLabel: "Issued April 1, 2022",
    description:
      "The legal agreement for contract BH-448-2210-S2: what you bought, what is protected, and the rules for withdrawals, charges, and beneficiaries.",
    sections: [
      {
        id: "sec-parties",
        heading: "Contract Parties",
        page: "p. 3",
        content:
          "Owner and annuitant: Linda Walker. Issuer: Brighthouse Life Insurance Company (synthetic). Contract number BH-448-2210-S2, issued April 1, 2022 with a single purchase payment of $400,000.",
      },
      {
        id: "sec-shield",
        heading: "Shield Rate",
        page: "p. 14",
        content:
          "The Shield Rate for the S&P 500 Index strategy is 10%. At the end of the outcome period, the Company absorbs the first 10% of any negative index performance. If the index return is -10% or better, no index loss is applied to your strategy value. If the index falls more than 10%, only the portion of the loss beyond 10% is applied.",
      },
      {
        id: "sec-cap",
        heading: "Cap Rate",
        page: "p. 15",
        content:
          "The Cap Rate for the S&P 500 Index strategy for the outcome period beginning April 1, 2022 is 18%. If the index return at the end of the outcome period is positive, the credited rate will equal the index return up to a maximum of 18%.",
      },
      {
        id: "sec-outcome-period",
        heading: "Outcome Period and Maturity",
        page: "p. 17",
        content:
          "The outcome period for your strategy is six years: April 1, 2022 through March 31, 2028. Shield and cap outcomes are applied at the end of the outcome period based on the index value on March 31, 2028. Before that date, your contract value reflects an interim value calculation described in the prospectus.",
      },
      {
        id: "sec-fixed-account",
        heading: "Fixed Account",
        page: "p. 19",
        content:
          "Amounts allocated to the Fixed Account earn a guaranteed annual rate, currently 3.00%, credited daily. At issue, $80,000 (20% of the purchase payment) was allocated to the Fixed Account and $320,000 (80%) to the S&P 500 Index strategy.",
      },
      {
        id: "sec-withdrawals",
        heading: "Free Withdrawal Amount",
        page: "p. 22",
        content:
          "In each contract year after the first, you may withdraw up to 5% of the contract value measured on the most recent contract anniversary without a withdrawal charge. For the contract year beginning April 1, 2026, the free withdrawal amount is $21,092 (5% of $421,840). Unused free amounts do not carry over.",
      },
      {
        id: "sec-surrender",
        heading: "Withdrawal Charge Schedule",
        page: "p. 23",
        content:
          "Withdrawals above the free withdrawal amount are subject to a withdrawal charge based on contract year: year 1: 8%, year 2: 7%, year 3: 6%, year 4: 5%, year 5: 4%, year 6: 3%, thereafter 0%. The current contract year (April 1, 2026 – March 31, 2027) is year 5, so the charge on excess withdrawals is 4%.",
      },
      {
        id: "sec-death-benefit",
        heading: "Death Benefit",
        page: "p. 31",
        content:
          "Upon the owner's death, the beneficiary receives the greater of (a) the contract value or (b) the total purchase payments reduced proportionally for withdrawals. Based on today's values, the death benefit would be $421,850. The death benefit passes directly to named beneficiaries without probate.",
      },
      {
        id: "sec-beneficiary",
        heading: "Beneficiary Designations",
        page: "p. 33",
        content:
          "Primary beneficiaries receive the death benefit first. If no primary beneficiary survives the owner and no contingent beneficiary is named, the death benefit is paid to the owner's estate, which may involve probate delays and costs. Beneficiary changes take effect when recorded by the Company. Current designation: Michael Walker (son), primary, 100%. No contingent beneficiary is on file.",
      },
    ],
  },
  {
    id: "doc-rider",
    title: DOC_TITLES["doc-rider"]!,
    category: "Contract documents",
    docType: "Optional benefit rider",
    dateLabel: "Effective April 1, 2022",
    description:
      "The Guaranteed Lifetime Withdrawal Benefit rider: how your protected income base grows and how lifetime income is calculated when you decide to start.",
    sections: [
      {
        id: "sec-benefit-base",
        heading: "Income Benefit Base and Roll-Up",
        page: "p. 4",
        content:
          "The income benefit base is used only to calculate lifetime income; it is not a cash value. It began at $400,000 and increases by 4.25% simple interest of the initial base on each contract anniversary until lifetime income begins (up to 10 anniversaries). After four anniversaries (April 2026), the benefit base is $468,000.",
      },
      {
        id: "sec-income-start",
        heading: "Starting Lifetime Income",
        page: "p. 5",
        content:
          "You may start lifetime income on any business day after age 59½ by election. Starting income stops further roll-up increases. Once started, annual lifetime income equals the benefit base multiplied by the lifetime withdrawal rate for your age at the first income payment. Income continues for life even if the contract value is later reduced to zero, provided withdrawals stay within rider limits.",
      },
      {
        id: "sec-payout-rates",
        heading: "Lifetime Withdrawal Rates",
        page: "p. 6",
        content:
          "Single-life lifetime withdrawal rates: age 65: 5.25%, age 66: 5.32%, age 67: 5.40%, age 68: 5.55%, age 69: 5.70%, age 70 and older: 5.85%. The rate is set once, at the age when income begins.",
      },
      {
        id: "sec-excess",
        heading: "Effect of Excess Withdrawals",
        page: "p. 8",
        content:
          "Before income starts, any withdrawal reduces the benefit base in the same proportion that it reduces the contract value. Example: a withdrawal equal to 2% of the contract value reduces the benefit base by 2%. After income starts, withdrawals above the guaranteed annual amount reduce future income proportionally.",
      },
      {
        id: "sec-rider-fee",
        heading: "Rider Charge",
        page: "p. 9",
        content:
          "The rider charge is 1.15% of the income benefit base per year, deducted from the contract value in quarterly installments (currently $1,345 per quarter based on the $468,000 base).",
      },
    ],
  },
  {
    id: "doc-prospectus",
    title: DOC_TITLES["doc-prospectus"]!,
    category: "Product documents",
    docType: "Prospectus",
    dateLabel: "Dated May 1, 2021",
    description:
      "The full product prospectus: how shield and cap outcomes work, how interim value is calculated before the outcome period ends, and all fees and risks.",
    sections: [
      {
        id: "sec-risks",
        heading: "Principal Risks",
        page: "p. 12",
        content:
          "You can lose money in this product if the index declines more than the shield rate over the outcome period, or if you withdraw during the period at an interim value lower than your purchase payment. Guarantees are backed by the claims-paying ability of the issuer.",
      },
      {
        id: "sec-how-shield-works",
        heading: "How the Shield Rate Works",
        page: "p. 42",
        content:
          "The shield rate is applied only at the end of the outcome period. Example with a 10% shield: an index return of -7.4% results in a 0% index adjustment (the shield absorbs the entire decline). An index return of -18% results in a -8% adjustment (the shield absorbs the first 10 points). A positive return is credited up to the cap.",
      },
      {
        id: "sec-interim-value",
        heading: "Interim Value Calculation",
        page: "p. 55",
        content:
          "On any day before the outcome period ends, your strategy value equals an interim value that reflects the market value of the instruments supporting the strategy, including the value of the shield protection itself. The interim value can be higher or lower than the amount originally allocated and will not generally equal the value the shield and cap would produce at the end of the period.",
      },
      {
        id: "sec-fees",
        heading: "Fees and Charges",
        page: "p. 61",
        content:
          "There is no annual contract fee and no explicit asset-based product fee for index strategies; the cap reflects product economics. Optional riders carry separate charges (lifetime income rider: 1.15% of the benefit base annually). Withdrawal charges apply to amounts above the free withdrawal amount during the first six contract years.",
      },
    ],
  },
  {
    id: "doc-guide",
    title: DOC_TITLES["doc-guide"]!,
    category: "Guides",
    docType: "Owner's guide",
    dateLabel: "2022 edition",
    description:
      "A plain-language companion to your contract: what each term means, what happens at key dates, and answers to the questions owners ask most.",
    sections: [
      {
        id: "sec-guide-basics",
        heading: "Your Annuity in One Page",
        page: "p. 2",
        content:
          "You gave the insurance company a single payment. In exchange you got: (1) protection that absorbs the first 10% of market losses over each six-year period, (2) growth potential up to 18% per period, and (3) an optional guarantee that can pay you income for life. You can take some money out each year without a charge.",
      },
      {
        id: "sec-guide-glossary",
        heading: "Plain-Language Glossary",
        page: "p. 8",
        content:
          "Contract value: what your annuity is worth today if left in place. Benefit base: a bookkeeping number used only to calculate lifetime income — not money you can withdraw. Shield rate: the share of market loss the insurer absorbs. Cap rate: the most the strategy can earn in one outcome period. Outcome period: the multi-year window over which gains and losses are measured. Free withdrawal amount: what you can take out each year without a charge.",
      },
      {
        id: "sec-guide-faq",
        heading: "Questions Owners Ask Most",
        page: "p. 11",
        content:
          "\"If the market drops, do I lose money?\" — Not unless the index is down more than 10% at the end of your outcome period. \"Is the benefit base my money?\" — No. It is the number your lifetime income is calculated from. \"What happens in March 2028?\" — Your outcome period ends, results are locked in, and you choose what happens next.",
      },
    ],
  },
  {
    id: "stmt-2026-q2",
    title: DOC_TITLES["stmt-2026-q2"]!,
    category: "Statements",
    docType: "Quarterly statement",
    dateLabel: "April 1 – June 30, 2026",
    description:
      "Your most recent quarterly statement. Contract value held steady at $421,850 even though the index declined during the quarter.",
    sections: [
      {
        id: "sec-summary",
        heading: "Account Summary",
        page: "p. 1",
        content:
          "Beginning value (April 1, 2026): $421,840. Fixed account interest: +$612. Index strategy interim value change: +$743. Lifetime income rider charge: -$1,345. Ending value (June 30, 2026): $421,850. Income benefit base: $468,000 (unchanged this quarter; next roll-up April 1, 2027).",
      },
      {
        id: "sec-activity",
        heading: "Activity This Period",
        page: "p. 2",
        content:
          "No withdrawals were taken this period. Free withdrawal amount available for the contract year: $21,092. The quarterly rider charge of $1,345 was deducted on June 30, 2026.",
      },
      {
        id: "sec-strategy-detail",
        heading: "Index Strategy Detail",
        page: "p. 3",
        content:
          "S&P 500 Index level at outcome period start (April 1, 2022): 4,545.86. Level at June 30, 2026: 4,231.66 (-6.9% from period start). Shield rate: 10%. Cap rate: 18%. Outcome period ends March 31, 2028. If the period had ended June 30, the 10% shield would have absorbed the entire -6.9% index decline.",
      },
    ],
  },
  {
    id: "stmt-2026-q1",
    title: DOC_TITLES["stmt-2026-q1"]!,
    category: "Statements",
    docType: "Quarterly statement",
    dateLabel: "January 1 – March 31, 2026",
    description:
      "First-quarter statement. Contract value recovered to $421,840 as markets partially rebounded.",
    sections: [
      {
        id: "sec-summary",
        heading: "Account Summary",
        page: "p. 1",
        content:
          "Beginning value (January 1, 2026): $415,420. Fixed account interest: +$604. Index strategy interim value change: +$7,161. Lifetime income rider charge: -$1,345. Ending value (March 31, 2026): $421,840. Income benefit base increased on the April 1, 2026 anniversary to $468,000.",
      },
      {
        id: "sec-activity",
        heading: "Activity This Period",
        page: "p. 2",
        content:
          "No withdrawals were taken this period. The contract anniversary on April 1, 2026 set the new free withdrawal amount at $21,092 for the coming contract year.",
      },
    ],
  },
  {
    id: "stmt-2025-q4",
    title: DOC_TITLES["stmt-2025-q4"]!,
    category: "Statements",
    docType: "Quarterly statement",
    dateLabel: "October 1 – December 31, 2025",
    description:
      "Fourth-quarter statement. Contract value rose to $415,420 as markets began to recover.",
    sections: [
      {
        id: "sec-summary",
        heading: "Account Summary",
        page: "p. 1",
        content:
          "Beginning value (October 1, 2025): $409,180. Fixed account interest: +$598. Index strategy interim value change: +$6,987. Lifetime income rider charge: -$1,345. Ending value (December 31, 2025): $415,420.",
      },
    ],
  },
  {
    id: "stmt-2025-q3",
    title: DOC_TITLES["stmt-2025-q3"]!,
    category: "Statements",
    docType: "Quarterly statement",
    dateLabel: "July 1 – September 30, 2025",
    description:
      "Third-quarter statement. Contract value eased to $409,180 during a choppy market quarter.",
    sections: [
      {
        id: "sec-summary",
        heading: "Account Summary",
        page: "p. 1",
        content:
          "Beginning value (July 1, 2025): $412,300. Fixed account interest: +$592. Index strategy interim value change: -$2,367. Lifetime income rider charge: -$1,345. Ending value (September 30, 2025): $409,180.",
      },
    ],
  },
  {
    id: "doc-confirm-2022",
    title: DOC_TITLES["doc-confirm-2022"]!,
    category: "Confirmations",
    docType: "Transaction confirmation",
    dateLabel: "April 1, 2022",
    description:
      "Confirmation of your initial purchase payment and allocation: $320,000 to the S&P 500 shield strategy and $80,000 to the fixed account.",
    sections: [
      {
        id: "sec-confirm",
        heading: "Purchase Confirmation",
        page: "p. 1",
        content:
          "Purchase payment received April 1, 2022: $400,000. Allocation: 80% ($320,000) to S&P 500 Index strategy, Shield 10 / Cap 18, 6-year outcome period ending March 31, 2028; 20% ($80,000) to Fixed Account at 3.00%. Lifetime income rider elected. Free-look period: 30 days.",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Statements                                                          */
/* ------------------------------------------------------------------ */

export const STATEMENTS = [
  {
    id: "stmt-2026-q2",
    periodLabel: "Second quarter 2026",
    periodStart: "2026-04-01",
    periodEnd: "2026-06-30",
    issuedDate: "2026-07-15",
    title: "Quarterly Statement — Q2 2026",
    highlight: "The index fell this quarter. Your value held steady.",
  },
  {
    id: "stmt-2026-q1",
    periodLabel: "First quarter 2026",
    periodStart: "2026-01-01",
    periodEnd: "2026-03-31",
    issuedDate: "2026-04-15",
    title: "Quarterly Statement — Q1 2026",
    highlight: "Your value recovered $6,420 as markets rebounded.",
  },
  {
    id: "stmt-2025-q4",
    periodLabel: "Fourth quarter 2025",
    periodStart: "2025-10-01",
    periodEnd: "2025-12-31",
    issuedDate: "2026-01-15",
    title: "Quarterly Statement — Q4 2025",
    highlight: "Steady recovery: value rose to $415,420.",
  },
  {
    id: "stmt-2025-q3",
    periodLabel: "Third quarter 2025",
    periodStart: "2025-07-01",
    periodEnd: "2025-09-30",
    issuedDate: "2025-10-15",
    title: "Quarterly Statement — Q3 2025",
    highlight: "A choppy quarter; your protection did its job.",
  },
];

/* ------------------------------------------------------------------ */
/* Intents (Action Concierge catalog)                                  */
/* ------------------------------------------------------------------ */

export interface WorldIntent {
  id: string;
  title: string;
  category: "money" | "protection" | "account" | "documents" | "life_events" | "help";
  description: string;
  digitalEligible: boolean;
  workflowAvailable: boolean;
  whoCanComplete: string[];
  requiredInfo: string[];
  requiredDocuments: string[];
  signaturesRequired: boolean;
  notarizationRequired: boolean;
  stages: string[];
  estimatedTime: string;
  escalationPath: string;
  callReady: CallReadyCard | null;
  /** Field definitions for the guided digital workflow. */
  fields?: { name: string; label: string }[];
}

const SERVICE_PHONE = "(800) 555-0192";
const SERVICE_HOURS = "Monday–Friday, 8:30 AM – 6:30 PM ET";

export const INTENTS: WorldIntent[] = [
  {
    id: "add-beneficiary",
    title: "Add or update a beneficiary",
    category: "protection",
    description:
      "Name the people who would receive your annuity's death benefit, or change how it is divided. Adding a contingent beneficiary keeps the benefit out of probate if a primary beneficiary cannot receive it.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner"],
    requiredInfo: [
      "Beneficiary full legal name",
      "Relationship to you",
      "Date of birth",
      "Percentage share",
    ],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Review current designations", "Provide details", "Confirm", "Recorded"],
    estimatedTime: "About 5 minutes online. Effective as soon as it is recorded — usually the same day.",
    escalationPath:
      "If ownership is held in a trust or a spousal consent applies, the request routes to the service team for a short review.",
    callReady: null,
    fields: [
      { name: "beneficiaryName", label: "Beneficiary full legal name" },
      { name: "relationship", label: "Relationship to you" },
      { name: "dateOfBirth", label: "Date of birth" },
      { name: "share", label: "Percentage share" },
      { name: "kind", label: "Primary or contingent" },
    ],
  },
  {
    id: "take-withdrawal",
    title: "Take a withdrawal",
    category: "money",
    description:
      "Request a one-time withdrawal to your bank on file. You will see the exact charge (if any) and the effect on your protected income base before you confirm anything.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner"],
    requiredInfo: [
      "Withdrawal amount",
      "Destination bank account (on file)",
      "Federal tax withholding preference",
    ],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Estimate impact", "Confirm details", "Processing", "Funds sent"],
    estimatedTime: "About 6 minutes online. Funds typically arrive in 2–3 business days.",
    escalationPath:
      "Withdrawals over $50,000 or to a new bank account require a verification call before processing.",
    callReady: null,
    fields: [
      { name: "amount", label: "Withdrawal amount" },
      { name: "withholding", label: "Federal tax withholding preference" },
      { name: "destination", label: "Destination account" },
    ],
  },
  {
    id: "update-address",
    title: "Change my address",
    category: "account",
    description:
      "Update the mailing address on your contract. A state change may affect required tax forms, so identity verification is part of this request.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner", "Authorized representative"],
    requiredInfo: ["New street address", "City, state, ZIP", "Effective date"],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Provide new address", "Identity verification", "Processing", "Complete"],
    estimatedTime: "About 4 minutes online, plus a short verification call for state-to-state moves.",
    escalationPath:
      "If verification cannot be completed by phone, a signed form is mailed to the address on file.",
    callReady: null,
    fields: [
      { name: "street", label: "New street address" },
      { name: "cityStateZip", label: "City, state, ZIP" },
      { name: "effectiveDate", label: "Effective date" },
    ],
  },
  {
    id: "start-income",
    title: "Start lifetime income payments",
    category: "money",
    description:
      "Turn on the lifetime income your rider guarantees. Because this locks in your payout rate for life, it is completed with a specialist by phone after you review your options.",
    digitalEligible: false,
    workflowAvailable: false,
    whoCanComplete: ["Contract owner with income specialist"],
    requiredInfo: [
      "Desired first payment date",
      "Payment frequency",
      "Bank account for deposits",
      "Tax withholding elections",
    ],
    requiredDocuments: ["Income election form (provided on the call)"],
    signaturesRequired: true,
    notarizationRequired: false,
    stages: ["Explore options", "Specialist call", "Election form", "First payment"],
    estimatedTime: "One phone call of about 25 minutes; first payment typically within 10 business days.",
    escalationPath: "Joint-life elections and trust-owned contracts route to a senior specialist.",
    callReady: {
      department: "Income Election Team",
      phone: SERVICE_PHONE,
      hours: SERVICE_HOURS,
      verificationItems: [
        "Contract number BH-448-2210-S2",
        "Date of birth",
        "Last four digits of SSN",
      ],
      summary:
        "I want to discuss starting lifetime income under my Shield Level II contract's income rider. My benefit base is $468,000 and I am 67.",
      questionsToAsk: [
        "What would my exact monthly payment be if I start this month?",
        "How much larger would payments be if I wait until 68 or 70?",
        "Does starting income change my death benefit?",
        "How is my payment taxed?",
      ],
      requestNumber: null,
    },
  },
  {
    id: "update-bank",
    title: "Update bank information",
    category: "account",
    description:
      "Add or replace the bank account used for withdrawals and income payments. A small verification deposit confirms the new account.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner"],
    requiredInfo: ["Bank routing number", "Account number", "Account type"],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Enter account details", "Micro-deposit verification", "Active"],
    estimatedTime: "About 3 minutes online; verification completes in 1–2 business days.",
    escalationPath: "Accounts owned by a third party require a signed authorization form.",
    callReady: null,
    fields: [
      { name: "routingNumber", label: "Bank routing number" },
      { name: "accountNumber", label: "Account number" },
      { name: "accountType", label: "Account type" },
    ],
  },
  {
    id: "request-document",
    title: "Request a document copy",
    category: "documents",
    description:
      "Get a copy of your contract, a past statement, a confirmation, or a tax form — as a download or by mail.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner", "Authorized representative"],
    requiredInfo: ["Which document you need", "Delivery preference"],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Choose document", "Delivery", "Sent"],
    estimatedTime: "Downloads are immediate; mailed copies arrive in 5–7 business days.",
    escalationPath: "Documents older than seven years are retrieved from archives (2–3 weeks).",
    callReady: null,
    fields: [
      { name: "documentName", label: "Which document you need" },
      { name: "delivery", label: "Delivery preference" },
    ],
  },
  {
    id: "tax-withholding",
    title: "Change tax withholding",
    category: "money",
    description:
      "Adjust the federal or state tax withheld from withdrawals and income payments. Because elections interact with your tax situation, this is completed with the service team.",
    digitalEligible: false,
    workflowAvailable: false,
    whoCanComplete: ["Contract owner"],
    requiredInfo: ["Desired withholding percentage or amount", "State of residence"],
    requiredDocuments: ["Form W-4P (provided on the call)"],
    signaturesRequired: true,
    notarizationRequired: false,
    stages: ["Service call", "Election form", "Applied"],
    estimatedTime: "One phone call of about 10 minutes; applies to the next payment.",
    escalationPath: "Complex state elections route to the tax services desk.",
    callReady: {
      department: "Contract Services",
      phone: SERVICE_PHONE,
      hours: SERVICE_HOURS,
      verificationItems: [
        "Contract number BH-448-2210-S2",
        "Date of birth",
        "Address on file",
      ],
      summary: "I want to change the tax withholding on my annuity contract.",
      questionsToAsk: [
        "What withholding applies today?",
        "Can I set a flat dollar amount instead of a percentage?",
        "When will the change take effect?",
      ],
      requestNumber: null,
    },
  },
  {
    id: "authorize-person",
    title: "Authorize a family member or professional",
    category: "account",
    description:
      "Give a family member, attorney, or your financial professional permission to view information or act on your behalf — with exactly the level of access you choose.",
    digitalEligible: false,
    workflowAvailable: false,
    whoCanComplete: ["Contract owner"],
    requiredInfo: [
      "Person's full name and contact information",
      "Level of access (view only, transact, full authority)",
    ],
    requiredDocuments: ["Authorization form", "Power of attorney (if applicable)"],
    signaturesRequired: true,
    notarizationRequired: true,
    stages: ["Request form", "Sign and notarize", "Review", "Active"],
    estimatedTime: "Forms process within 3 business days of receipt.",
    escalationPath: "Powers of attorney are reviewed by the legal review team.",
    callReady: {
      department: "Contract Services",
      phone: SERVICE_PHONE,
      hours: SERVICE_HOURS,
      verificationItems: [
        "Contract number BH-448-2210-S2",
        "Date of birth",
        "Last four digits of SSN",
      ],
      summary:
        "I want to authorize another person on my contract and need the right form and access levels explained.",
      questionsToAsk: [
        "What can each access level see and do?",
        "Can I limit access to viewing statements only?",
        "How do I remove an authorization later?",
      ],
      requestNumber: null,
    },
  },
  {
    id: "renewal-options",
    title: "Understand my March 2028 renewal options",
    category: "life_events",
    description:
      "Your outcome period ends March 31, 2028. Learn what happens then: locking in results, choosing a new strategy, renewing, or taking your value elsewhere — with no charge after year 6.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner"],
    requiredInfo: ["Preferred way to review options (online, call, or with your financial professional)"],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Review options", "Discuss", "Decide before March 31, 2028"],
    estimatedTime: "Reading your options takes about 10 minutes. Decisions are not due until March 2028.",
    escalationPath: "Strategy elections at renewal are confirmed in writing.",
    callReady: null,
    fields: [{ name: "reviewPreference", label: "How you'd like to review options" }],
  },
  {
    id: "schedule-call",
    title: "Schedule time with Robert Chen",
    category: "help",
    description:
      "Book a call or meeting with your financial professional. Anything you've explored here can be shared with him first — so you won't have to explain it again.",
    digitalEligible: true,
    workflowAvailable: true,
    whoCanComplete: ["Contract owner"],
    requiredInfo: ["Preferred times", "What you want to discuss"],
    requiredDocuments: [],
    signaturesRequired: false,
    notarizationRequired: false,
    stages: ["Pick times", "Confirmed"],
    estimatedTime: "Robert's office confirms within one business day.",
    escalationPath: "If Robert is unavailable, his office offers alternatives or a service specialist.",
    callReady: null,
    fields: [
      { name: "preferredTimes", label: "Preferred times" },
      { name: "topic", label: "What you want to discuss" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Advisor book of business                                            */
/* ------------------------------------------------------------------ */

export interface WorldClient {
  clientId: string;
  name: string;
  age: number;
  product: string;
  contractValue: string;
  status: string;
  lastActivity: string;
  flags: string[];
}

export const CLIENTS: WorldClient[] = [
  {
    clientId: CUSTOMER_ID,
    name: "Linda Walker",
    age: 67,
    product: "Shield Level II, 6-Year",
    contractValue: usd(CONTRACT.contractValue),
    status: "Active — outcome period ends Mar 2028",
    lastActivity: "Today",
    flags: ["No contingent beneficiary", "Open address change", "Recently explored withdrawals"],
  },
  {
    clientId: "harold-simmons",
    name: "Harold Simmons",
    age: 72,
    product: "Shield Level Select, 6-Year",
    contractValue: usd(310_240),
    status: "Outcome period ends Oct 12, 2026",
    lastActivity: "3 weeks ago",
    flags: ["Renewal decision needed by October"],
  },
  {
    clientId: "patricia-nguyen",
    name: "Patricia Nguyen",
    age: 64,
    product: "Fixed Rate Annuity, 5-Year",
    contractValue: usd(185_600),
    status: "Rate guarantee renews Dec 2026",
    lastActivity: "6 weeks ago",
    flags: ["Rate renewal ahead"],
  },
  {
    clientId: "james-carol-ortiz",
    name: "James & Carol Ortiz",
    age: 69,
    product: "Shield Level II, 6-Year (joint)",
    contractValue: usd(522_900),
    status: "Active — outcome period ends Aug 2029",
    lastActivity: "2 months ago",
    flags: ["Beneficiary shares outdated (per last review)"],
  },
  {
    clientId: "denise-carter",
    name: "Denise Carter",
    age: 58,
    product: "Shield Level Pay Plus",
    contractValue: usd(146_750),
    status: "Active — accumulation",
    lastActivity: "14 months ago",
    flags: ["No login in 14 months"],
  },
];

/* ------------------------------------------------------------------ */
/* Product rules (admin)                                               */
/* ------------------------------------------------------------------ */

export const PRODUCT_RULES = [
  {
    id: "rule-shield-rate",
    name: "Shield rate — S&P 500 strategy",
    ruleText:
      "At outcome period end, the issuer absorbs the first 10.0% of negative index performance. Index adjustment = max(indexReturn + 0.10, min(indexReturn, 0)).",
    plainSummary: "The company absorbs the first 10% of any market loss over the six-year period.",
    productName: "Shield Level II, 6-Year",
    productVersion: "2021.2",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v3",
    source: REFS.shield(),
  },
  {
    id: "rule-cap-rate",
    name: "Cap rate — S&P 500 strategy (Apr 2022 cohort)",
    ruleText:
      "Positive index performance at outcome period end is credited up to a maximum of 18.0%. Credited rate = min(indexReturn, 0.18) when indexReturn > 0.",
    plainSummary: "Gains are credited up to a maximum of 18% for the six-year period.",
    productName: "Shield Level II, 6-Year",
    productVersion: "2021.2",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2022-04-01",
    expirationDate: "2028-03-31",
    approvalStatus: "Approved",
    version: "v1",
    source: REFS.cap(),
  },
  {
    id: "rule-free-withdrawal",
    name: "Free withdrawal amount",
    ruleText:
      "After contract year 1, up to 5.0% of the contract value on the most recent contract anniversary may be withdrawn each contract year without a withdrawal charge. Unused amounts do not carry forward.",
    plainSummary: "You can take out up to 5% of your anniversary value each year at no charge.",
    productName: "Shield Level II, 6-Year",
    productVersion: "2021.2",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v2",
    source: REFS.freeWithdrawal(),
  },
  {
    id: "rule-surrender-schedule",
    name: "Withdrawal charge schedule",
    ruleText:
      "Charges on amounts above the free withdrawal amount, by contract year: Y1 8%, Y2 7%, Y3 6%, Y4 5%, Y5 4%, Y6 3%, thereafter 0%.",
    plainSummary: "Charges on excess withdrawals start at 8% and end after year six.",
    productName: "Shield Level II, 6-Year",
    productVersion: "2021.2",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v1",
    source: REFS.surrender(),
  },
  {
    id: "rule-rollup",
    name: "Income benefit base roll-up",
    ruleText:
      "Benefit base increases by 4.25% simple interest of the initial base on each contract anniversary before income begins, for up to 10 anniversaries.",
    plainSummary: "Your protected income base grows 4.25% (simple) each year until income starts.",
    productName: "Lifetime Income Rider (GLWB)",
    productVersion: "2021.1",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v4",
    source: REFS.benefitBase(),
  },
  {
    id: "rule-payout-rates",
    name: "Lifetime withdrawal rates (single life)",
    ruleText:
      "Rate is fixed at first income payment: 65: 5.25%, 66: 5.32%, 67: 5.40%, 68: 5.55%, 69: 5.70%, 70+: 5.85%.",
    plainSummary: "The older you are when income starts, the higher the rate — locked for life.",
    productName: "Lifetime Income Rider (GLWB)",
    productVersion: "2021.1",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v2",
    source: REFS.payoutRates(),
  },
  {
    id: "rule-excess-withdrawal",
    name: "Withdrawal effect on benefit base",
    ruleText:
      "Before income begins, benefit base is reduced in the same proportion as the contract value: newBase = base × (1 − withdrawal / contractValue).",
    plainSummary: "Taking money out shrinks your future income base by the same percentage.",
    productName: "Lifetime Income Rider (GLWB)",
    productVersion: "2021.1",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v3",
    source: REFS.excessWithdrawals(),
  },
  {
    id: "rule-rider-fee",
    name: "Rider charge",
    ruleText:
      "1.15% of the income benefit base per year, deducted from contract value in quarterly installments.",
    plainSummary: "The income guarantee costs 1.15% of the benefit base per year.",
    productName: "Lifetime Income Rider (GLWB)",
    productVersion: "2021.1",
    jurisdiction: "All U.S. states except NY",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v1",
    source: REFS.riderFee(),
  },
  {
    id: "rule-death-benefit",
    name: "Death benefit",
    ruleText:
      "Beneficiary receives the greater of contract value or purchase payments reduced proportionally for withdrawals. Paid directly to named beneficiaries.",
    plainSummary: "Beneficiaries get at least what was put in (adjusted for withdrawals), outside probate.",
    productName: "Shield Level II, 6-Year",
    productVersion: "2021.2",
    jurisdiction: "All U.S. states",
    effectiveDate: "2021-05-01",
    expirationDate: null,
    approvalStatus: "Approved",
    version: "v1",
    source: REFS.deathBenefit(),
  },
];

/* ------------------------------------------------------------------ */
/* Access roles (admin)                                                */
/* ------------------------------------------------------------------ */

export const ACCESS_ROLES = [
  {
    id: "role-customer",
    name: "Linda Walker",
    role: "Customer (owner)",
    permissions: [
      "View own contract and documents",
      "Run educational scenarios",
      "Submit service requests",
      "Manage own consents and beneficiaries",
    ],
    lastActive: "Today",
    status: "Active",
  },
  {
    id: "role-advisor",
    name: "Robert Chen",
    role: "Financial professional",
    permissions: [
      "View consented client contracts",
      "View shared scenarios and handoff briefs",
      "Generate client explanations (with disclosures)",
      "No transaction authority",
    ],
    lastActive: "Today",
    status: "Active",
  },
  {
    id: "role-service",
    name: "Service Associate pool",
    role: "Service associate",
    permissions: [
      "View customer context briefs on handoff",
      "Process service requests",
      "Cannot view analytics or AI audit",
    ],
    lastActive: "Today",
    status: "Active",
  },
  {
    id: "role-cx",
    name: "Maya Torres",
    role: "CX analyst / executive",
    permissions: [
      "View aggregated, anonymized analytics only",
      "No access to individual customer records",
      "Export simulated reports",
    ],
    lastActive: "Yesterday",
    status: "Active",
  },
  {
    id: "role-compliance",
    name: "Compliance Auditor",
    role: "Compliance",
    permissions: [
      "Read-only access to AI answer audit",
      "Read-only access to full audit log",
      "Read-only access to product rules and versions",
    ],
    lastActive: "3 days ago",
    status: "Active",
  },
];

/* ------------------------------------------------------------------ */
/* Ownership transition center                                         */
/* ------------------------------------------------------------------ */

/**
 * Single source of facts for the "What the acquisition means for you"
 * center. All dates and framing must stay consistent with doc-transition
 * above and with the assistant corpus.
 */
export const TRANSITION = {
  headline: "What the acquisition means for you",
  subheadline:
    "Brighthouse Financial's planned acquisition by Aquarian Capital has been in the news. Here is what it means for your contract, in plain English: your guarantees are written into your contract, they do not change with a change of owner, and there is nothing you need to do.",
  statusBadge: "Pending regulatory review — as of August 6, 2026",
  asOfLabel: "Facts current as of August 6, 2026 (synthetic demonstration)",
  comprehensionContext: "ownership_transition",
  timeline: [
    {
      id: "tl-announced",
      dateLabel: "August 2025",
      title: "Acquisition announced",
      detail:
        "Aquarian Capital and Brighthouse Financial announced an agreement for Aquarian to acquire the company. Announcing a deal changes nothing about any contract.",
      status: "done" as const,
    },
    {
      id: "tl-stockholders",
      dateLabel: "February 2026",
      title: "Stockholders approved the transaction",
      detail:
        "Company stockholders voted to approve the acquisition. This is a vote about who owns the company's shares — not about the terms of any customer's contract.",
      status: "done" as const,
    },
    {
      id: "tl-regulators",
      dateLabel: "Now — in progress",
      title: "State insurance regulators are reviewing the deal",
      detail:
        "The transaction cannot close until state insurance regulators complete their review. That review exists specifically to protect policyholders like you. Until it closes — and after — statements, service, income payments, and claims all continue as usual.",
      status: "current" as const,
    },
    {
      id: "tl-close",
      dateLabel: "After regulatory approval",
      title: "Transaction closes",
      detail:
        "If regulators approve, ownership of the company changes. Your contract number, terms, guarantees, beneficiaries, and how you access your money remain exactly as they are today. If any step were ever required from you, you would be notified directly in writing.",
      status: "upcoming" as const,
    },
  ],
  explainers: [
    {
      id: "ex-guarantees",
      question: "Do my guarantees change if the company is sold?",
      answer:
        "No. Your shield rate, cap rate, and lifetime income rider are contractual obligations of the issuing insurance company. A change in who owns that company does not amend, reduce, or reprice any term of your contract. The reserves the insurer is required by regulation to hold for your benefit remain in place through and after any change of ownership.",
      source: REFS.transitionGuarantees(),
    },
    {
      id: "ex-action",
      question: "Do I need to do anything?",
      answer:
        "Nothing. Your contract number, beneficiary designations, withdrawal rights, and how you access your money are all unchanged. If any step were ever required from you, you would be notified directly in writing.",
      source: REFS.transitionActions(),
    },
    {
      id: "ex-timing",
      question: "What is actually happening, and when?",
      answer:
        "The acquisition was announced in August 2025 and approved by stockholders. It cannot close until state insurance regulators finish their review — a process designed specifically to protect policyholders. Until then, and after, the company continues normal operations.",
      source: REFS.transitionProcess(),
    },
    {
      id: "ex-pressure",
      question: "Someone suggested I exchange or surrender my contract because of the news. Should I?",
      answer:
        "Be cautious of anyone who urges you to exchange or surrender a contract because of ownership news. That decision deserves the same careful, personal review as any other — with your financial professional. This page explains what your documents say; it never tells you what to do.",
      source: REFS.transitionActions(),
    },
    {
      id: "ex-who",
      question: "Who should I talk to about my situation?",
      answer:
        "For what your documents say, ask the Clarity assistant — every answer cites its source. For what a decision would mean for you personally, talk to your financial professional, Robert Chen. For service matters, Contract Services is available by phone.",
      source: REFS.transitionContacts(),
    },
  ],
  whatStaysTheSame: [
    `Your contract number: ${CONTRACT.contractNumber}`,
    "Your 10% shield rate and 18% cap rate — written into your contract",
    `Your protected income base: ${usd(CONTRACT.benefitBase)}, still growing on every anniversary`,
    "Your beneficiary designations",
    `Your penalty-free withdrawal amount: ${usd(CONTRACT.freeWithdrawalAvailable)} this contract year`,
    "How you access your money, your statements, and your service team",
  ],
  changeFeed: [
    {
      id: "chg-tr-press",
      dateLabel: "August 6, 2026",
      title: "New press coverage about the pending transaction",
      detail:
        "News reports discussed accounting questions raised during the review of the pending transaction. Press coverage of a corporate transaction does not change any term of your contract, and there is still nothing you need to do.",
      tone: "neutral" as const,
    },
    {
      id: "chg-tr-guide",
      dateLabel: "August 4, 2026",
      title: "Plain-language transition guide published",
      detail:
        "A four-page guide — what changes, what can't change, and what (if anything) you need to do — is now in your Documents.",
      tone: "positive" as const,
    },
    {
      id: "chg-tr-regulators",
      dateLabel: "February 2026",
      title: "Regulatory review underway",
      detail:
        "State insurance regulators began their review after the stockholder vote. Normal operations continue throughout.",
      tone: "neutral" as const,
    },
  ],
  handoff: {
    title: "Prefer to talk it through with a person?",
    detail:
      "Anything you've read here can be shared with your financial professional first, so the conversation starts from the facts — not from scratch. For service questions, Contract Services can help directly.",
    advisorName: ADVISOR.name,
    advisorFirm: ADVISOR.firm,
    advisorPhone: ADVISOR.phone,
    scheduleLabel: "Schedule time with Robert Chen",
    scheduleTarget: "/actions/flow/schedule-call",
    servicePhone: "(800) 555-0192",
    serviceHours: "Monday–Friday, 8:30 AM – 6:30 PM ET",
    assistantLabel: "Ask the assistant what this means for me",
    assistantTarget: "/assistant",
  },
  /** Matching talking points for the advisor surface. */
  advisorTalkingPoints: [
    "Ownership news: her guarantees are obligations of the issuing insurer — a change of owner cannot amend, reduce, or reprice them, and she needs to do nothing.",
    "Regulators must approve before the Aquarian transaction closes — that review exists to protect policyholders; normal operations continue throughout.",
    "If anyone urges an exchange or surrender because of the news, slow it down — that decision deserves the same careful review as any other.",
  ],
} as const;

/* ------------------------------------------------------------------ */
/* Misc shared copy                                                    */
/* ------------------------------------------------------------------ */

export const ESTIMATE_DISCLAIMER =
  "These figures are educational estimates based on your contract's current rules and values. They are not financial, tax, or legal advice, and they are not a guarantee of future results. Your financial professional can help you decide what is right for you.";

export const CONTRACT_LABEL = `Shield Level II Annuity ${CONTRACT.contractNumber}`;
