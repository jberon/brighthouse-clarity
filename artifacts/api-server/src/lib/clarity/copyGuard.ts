/**
 * Educational-copy review: the automated gate that keeps presenter-published
 * content educational rather than advisory. Deliberately conservative and
 * transparent — every rule names the exact phrase it caught and why it
 * matters, so the author can rewrite instead of guessing.
 *
 * Reusable for any surface that accepts free-text copy destined for the
 * customer experience.
 */
export interface CopyReviewIssue {
  field: string;
  phrase: string;
  issue: string;
}

const RULES: { pattern: RegExp; issue: string }[] = [
  {
    pattern: /\byou should\b/i,
    issue: "Reads as personalized advice. State the fact and let the reader decide.",
  },
  {
    pattern: /\bwe recommend\b/i,
    issue: "A recommendation is advice. Educational updates describe; they don't advise.",
  },
  {
    pattern: /\bmy advice\b/i,
    issue: "Explicit advice language isn't allowed in customer-facing updates.",
  },
  {
    pattern: /\byou must\b/i,
    issue: "Directive language pressures the reader. Describe what happens instead.",
  },
  {
    // "there is nothing you need to do" is the house reassurance — allowed.
    pattern: /(?<!nothing )\byou need to\b/i,
    issue: 'Directive language. (The reassurance "nothing you need to do" is fine.)',
  },
  {
    pattern: /\b(best|right|smart) (option|choice|move|thing to do)\b/i,
    issue: "Ranking options for the reader is advice.",
  },
  {
    pattern: /\bact now\b|\bdon'?t wait\b|\bbefore it'?s too late\b|\bhurry\b/i,
    issue: "Urgency pressure has no place in an educational update.",
  },
  {
    pattern: /\bguaranteed? to (grow|gain|rise|outperform)\b/i,
    issue: "Performance promises are prohibited. Contract guarantees are specific and cited.",
  },
];

/** Returns an empty array when the copy passes review. */
export function reviewEducationalCopy(fields: Record<string, string>): CopyReviewIssue[] {
  const issues: CopyReviewIssue[] = [];
  for (const [field, text] of Object.entries(fields)) {
    for (const rule of RULES) {
      const match = text.match(rule.pattern);
      if (match) issues.push({ field, phrase: match[0], issue: rule.issue });
    }
  }
  return issues;
}
