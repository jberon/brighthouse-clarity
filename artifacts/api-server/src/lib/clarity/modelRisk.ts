/**
 * Model-risk one-pager for the governance evidence pack.
 *
 * Documents the assistant's model inventory, layered guardrails, failure
 * modes, and monitoring, mapped to the NAIC Model Bulletin on the Use of
 * Artificial Intelligence Systems by Insurers (FACTS principles).
 *
 * Synthetic demonstration only — illustrative language, not a filed AIS
 * program or a claim of regulatory compliance.
 */

export const MODEL_RISK_REPORT = {
  title: "AI System Model-Risk Summary",
  subtitle: "Brighthouse Clarity document assistant — governance one-pager",
  preparedFor: "Model Risk / Compliance review (synthetic demonstration)",
  asOf: "2026-08-06",
  disclaimer:
    "Synthetic demonstration only. This one-pager illustrates how an AI system inventory and control summary could be packaged for review under the NAIC Model Bulletin on the Use of AI Systems by Insurers. It is not a filed AIS program, a legal opinion, or a compliance claim.",
  models: [
    {
      id: "model-generative",
      name: "gpt-5.6-terra",
      kind: "Generative LLM (hosted)",
      use: "Drafts grounded answers from retrieved synthetic document sections only; never computes figures and never sees personal data beyond the question and retrieved sections.",
      dataAccess: "Retrieved document sections + last 6 conversation messages. No account credentials, no transaction authority.",
      status: "Active, always wrapped by all five guardrail layers",
    },
    {
      id: "model-curated",
      name: "curated-retrieval-v1",
      kind: "Deterministic retrieval (no generative model)",
      use: "Pre-written, reviewed answers matched by intent; serves as the fallback for every generative failure and the only path for seeded content.",
      dataAccess: "Synthetic document library and contract facts module only.",
      status: "Active — guaranteed-safe fallback; cannot hallucinate",
    },
    {
      id: "model-rules",
      name: "Deterministic rules engine v1",
      kind: "Non-AI calculator",
      use: "Produces every number shown to customers (scenario estimates, withdrawal math). AI components are prohibited from computing figures.",
      dataAccess: "Contract terms from the single synthetic facts module.",
      status: "Active — sole source of computed figures",
    },
  ],
  guardrails: [
    {
      id: "g1",
      layer: 1,
      name: "Deterministic pre-check (regex advice boundary)",
      description: "Decision/advice questions are detected before any model call and answered with a reviewed refusal — they never reach the LLM.",
      failureHandling: "Not applicable: runs before generation, deterministic.",
    },
    {
      id: "g2",
      layer: 2,
      name: "Bounded retrieval",
      description: "The model only sees sections retrieved from the curated synthetic document library (max 6), so answers cannot draw on outside facts.",
      failureHandling: "No matching sections → core sections supplied; model remains bounded.",
    },
    {
      id: "g3",
      layer: 3,
      name: "Structured output + citation verification",
      description: "Responses must be valid JSON; every citation is verified against the retrieval index. Zero valid citations fails the answer.",
      failureHandling: "Malformed output or unverifiable citations → curated fallback answer.",
    },
    {
      id: "g4",
      layer: 4,
      name: "Post-generation advice scan",
      description: "A second, broader advice/recommendation scan runs on the generated text before anything is shown to the customer.",
      failureHandling: "Advice language detected → curated fallback answer.",
    },
    {
      id: "g5",
      layer: 5,
      name: "Curated fallback on every failure",
      description: "Any generation error, timeout (20s), or validation failure serves a reviewed, cited curated answer — never an error and never an unreviewed string.",
      failureHandling: "Fallback reason is recorded in the AI audit entry for that response.",
    },
  ],
  failureModes: [
    {
      id: "f1",
      mode: "Hallucinated fact or figure",
      mitigation: "Bounded retrieval + citation verification + all figures from the deterministic rules engine.",
      residualRisk: "Low — an uncited or unverifiable statement fails validation and triggers curated fallback.",
    },
    {
      id: "f2",
      mode: "Advice or recommendation language",
      mitigation: "Pre-check refusal before the model, plus a broader post-generation scan.",
      residualRisk: "Low — two independent deterministic layers; refusals are logged with the boundary noted.",
    },
    {
      id: "f3",
      mode: "Model outage or timeout",
      mitigation: "20-second timeout with automatic curated fallback; customer experience degrades to reviewed content, not errors.",
      residualRisk: "Minimal — fallback path is deterministic and pre-approved.",
    },
    {
      id: "f4",
      mode: "Drift between shown content and approved content",
      mitigation: "Content review register: every curated answer and Today card carries an approval status and reviewer.",
      residualRisk: "Moderate in a real deployment — requires an operating review cadence (illustrated, not operated, here).",
    },
  ],
  monitoring: [
    { id: "m1", control: "Per-answer AI audit entry (question, summary, citations, validation notes, model)", cadence: "Every response", owner: "System (automatic)" },
    { id: "m2", control: "Tamper-evident hash chain over audit trails, verifiable on demand", cadence: "On evidence export / verification", owner: "Compliance reviewer" },
    { id: "m3", control: "Refusal-rate and flagged-answer review", cadence: "Weekly (illustrative)", owner: "Model risk oversight" },
    { id: "m4", control: "Content review register re-approval of customer-facing strings", cadence: "Quarterly or on material change", owner: "Advertising review principal" },
  ],
  naicMapping: [
    {
      id: "n1",
      principle: "Fairness & ethics — AI use should not be unfairly discriminatory",
      howAddressed: "The assistant is educational-only: it explains contract terms and shows deterministic math identically for all users; it makes no eligibility, pricing, or claims decisions.",
    },
    {
      id: "n2",
      principle: "Accountability — a responsible party for AI system outcomes",
      howAddressed: "Every answer is attributed to a named model, carries a reviewer-approved content lineage, and lands in an audit trail a human can inspect.",
    },
    {
      id: "n3",
      principle: "Compliance — AI systems must comply with insurance laws",
      howAddressed: "Advice boundary is enforced deterministically (suitability-style questions are refused); customer-facing strings pass a FINRA-2210-style review workflow.",
    },
    {
      id: "n4",
      principle: "Transparency — disclosure of AI use and recourse",
      howAddressed: "Answers cite their sources, confidence is disclosed, refusals explain why, and a human handoff is always offered.",
    },
    {
      id: "n5",
      principle: "Safety & security — robust, secure, auditable systems",
      howAddressed: "Five layered guardrails, deterministic fallback, per-answer audit entries, and tamper-evident hash chains over the audit trails.",
    },
  ],
};
