/**
 * Evidence pack bundle — renders the full governance evidence set into a
 * single downloadable ZIP: both hash-chained CSVs, the chain verification
 * summary, the model-risk one-pager, and the content review register.
 *
 * Synthetic demonstration only — every document carries the disclaimer.
 */
import type { ChainStatus } from "./evidence";
import { MODEL_RISK_REPORT } from "./modelRisk";
import { listContentReviews } from "./contentReview";
import type { ZipEntry } from "../zip";

export const EVIDENCE_PACK_DISCLAIMER =
  "Synthetic demonstration only — illustrative governance evidence, not a claim of regulatory compliance.";

function chainSection(status: ChainStatus): string {
  return [
    `### ${status.label}`,
    "",
    `- Sealed entries: ${status.entries}`,
    `- Chain intact: ${status.chainIntact ? "YES — verified" : "NO — verification FAILED"}`,
    `- Head hash: ${status.headHash ?? "(no entries sealed)"}`,
    `- Algorithm: ${status.algorithm}`,
    ...(status.chainIntact
      ? []
      : [
          `- Issue: ${status.issue ?? "Chain verification failed."}`,
          ...(status.firstBreakAt ? [`- First break detected at: ${status.firstBreakAt}`] : []),
        ]),
    "",
  ].join("\n");
}

export function chainVerificationDoc(ai: ChainStatus, log: ChainStatus, verifiedAt: string): string {
  return [
    "# Evidence Chain Verification Summary",
    "",
    `Verified at: ${verifiedAt}`,
    "",
    "Each entry's SHA-256 hash covers its canonical content plus the previous entry's hash. Any edit or deletion of a sealed entry breaks every hash after it. The accompanying CSVs carry the `prev_hash` and `entry_hash` columns so a reviewer can independently recompute the chain.",
    "",
    chainSection(ai),
    chainSection(log),
    "---",
    "",
    `*${EVIDENCE_PACK_DISCLAIMER}*`,
    "",
  ].join("\n");
}

export function modelRiskDoc(): string {
  const r = MODEL_RISK_REPORT;
  const lines: string[] = [
    `# ${r.title}`,
    "",
    `**${r.subtitle}**`,
    "",
    `Prepared for: ${r.preparedFor}  `,
    `As of: ${r.asOf}`,
    "",
    `> ${r.disclaimer}`,
    "",
    "## Model inventory",
    "",
  ];
  for (const m of r.models) {
    lines.push(`### ${m.name} — ${m.kind}`, "", `- Use: ${m.use}`, `- Data access: ${m.dataAccess}`, `- Status: ${m.status}`, "");
  }
  lines.push("## Layered guardrails", "");
  for (const g of r.guardrails) {
    lines.push(`### Layer ${g.layer}: ${g.name}`, "", g.description, "", `Failure handling: ${g.failureHandling}`, "");
  }
  lines.push("## Failure modes & mitigations", "");
  for (const f of r.failureModes) {
    lines.push(`### ${f.mode}`, "", `- Mitigation: ${f.mitigation}`, `- Residual risk: ${f.residualRisk}`, "");
  }
  lines.push("## Monitoring", "");
  for (const m of r.monitoring) {
    lines.push(`- **${m.control}** — cadence: ${m.cadence}; owner: ${m.owner}`);
  }
  lines.push("", "## NAIC Model Bulletin mapping (FACTS principles)", "");
  for (const n of r.naicMapping) {
    lines.push(`### ${n.principle}`, "", n.howAddressed, "");
  }
  lines.push("---", "", `*${EVIDENCE_PACK_DISCLAIMER}*`, "");
  return lines.join("\n");
}

export function contentReviewDoc(): string {
  const items = listContentReviews();
  const approved = items.filter((i) => i.status === "approved").length;
  const lines: string[] = [
    "# Content Review Register",
    "",
    "Review-and-approval record for every customer-facing string served by the prototype — curated assistant answers and Today page cards — in the spirit of a FINRA 2210 advertising review.",
    "",
    `Total items: ${items.length} · Approved: ${approved} · Pending: ${items.length - approved}`,
    "",
  ];
  for (const item of items) {
    lines.push(
      `### ${item.title}`,
      "",
      `- Surface: ${item.surface}`,
      `- Status: ${item.status === "approved" ? "Approved" : "PENDING review"}`,
      `- Reviewer: ${item.reviewer ? `${item.reviewer} — ${item.reviewerRole}` : "(not yet assigned)"}`,
      `- Reviewed at: ${item.reviewedAt ?? "—"}`,
      `- Review ref: ${item.reviewRef ?? "—"}`,
      `- Excerpt: ${item.excerpt}`,
      `- Note: ${item.note}`,
      "",
    );
  }
  lines.push("---", "", `*${EVIDENCE_PACK_DISCLAIMER}*`, "");
  return lines.join("\n");
}

export function packReadme(verifiedAt: string): string {
  return [
    "# Brighthouse Clarity — Governance Evidence Pack",
    "",
    `Generated: ${verifiedAt}`,
    "",
    "Contents:",
    "",
    "- `ai-audit-trail.csv` — every AI answer audit entry, with `prev_hash`/`entry_hash` chain columns",
    "- `audit-log.csv` — the governance audit log, with `prev_hash`/`entry_hash` chain columns",
    "- `chain-verification.md` — verification result for both hash chains (head hashes, timestamp)",
    "- `model-risk-one-pager.md` — AI system model-risk summary mapped to the NAIC Model Bulletin",
    "- `content-review-register.md` — review-and-approval record for all customer-facing content",
    "",
    `*${EVIDENCE_PACK_DISCLAIMER}*`,
    "",
  ].join("\n");
}

export function buildEvidencePackEntries(args: {
  aiCsv: string;
  logCsv: string;
  aiStatus: ChainStatus;
  logStatus: ChainStatus;
  verifiedAt: string;
}): ZipEntry[] {
  return [
    { name: "README.md", content: packReadme(args.verifiedAt) },
    { name: "ai-audit-trail.csv", content: args.aiCsv },
    { name: "audit-log.csv", content: args.logCsv },
    { name: "chain-verification.md", content: chainVerificationDoc(args.aiStatus, args.logStatus, args.verifiedAt) },
    { name: "model-risk-one-pager.md", content: modelRiskDoc() },
    { name: "content-review-register.md", content: contentReviewDoc() },
  ];
}
