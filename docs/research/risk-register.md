# Risk Register

Scored L×I (likelihood 1–5 × impact 1–5). Owner column assumes a pilot team; today it is a prompt for whoever takes this forward.

## Regulatory & legal

| ID | Risk | L×I | Mitigation built into prototype | Remaining action |
| --- | --- | --- | --- | --- |
| R1 | Scenario results construed as investment advice (state insurance regs, FINRA adjacency for registered reps) | 4×5 | Every output labeled educational estimate; no recommendations; refusal boundary in assistant; disclaimers on all scenario cards | Counsel review per state before pilot; NY excluded at product-rule level |
| R2 | Plain-English restatement of contract terms diverges from contract language → misrepresentation claim | 3×5 | Every explainer cites the governing document + section; product-rule registry versions the source text | Compliance sign-off workflow for every curated answer; diff-alert when contract language changes |
| R3 | Beneficiary/address self-service flows create unauthorized-change vectors (elder fraud) | 2×5 | Identity-verification stage on address change; audit log on every mutation | Real IDV integration + fraud-pattern review; notarization rules by state |
| R4 | Consent model insufficient for advisor data sharing under privacy regs | 2×4 | Explicit consent gate at share moment; consent registry with timestamps; no sharing without opt-in | Privacy counsel mapping (GLBA/state privacy laws); retention schedule |

## Trust & product

| ID | Risk | L×I | Mitigation | Remaining action |
| --- | --- | --- | --- | --- |
| R5 | A single wrong number destroys trust permanently with this demographic | 3×5 | One source of truth for all figures (world.ts pattern → in production, single pricing service); deterministic math, no generation | Reconciliation tests against the actual policy admin system; "last verified" stamps |
| R6 | Reassuring tone reads as spin during a genuine loss scenario | 3×4 | Status levels (ok/attention/action) driven by rules, not sentiment; copy states losses plainly with the shield math shown | Test copy in a −25% market scenario (beyond shield) with real owners |
| R7 | Assistant unmatched-question rate too high → feels broken | 4×3 | Graceful refusal + immediate human handoff with context brief | Weekly curation loop from unmatched-question log |
| R8 | Advisors perceive disintermediation and steer clients away | 3×4 | Advisor sees everything the client shares; composer keeps advisor as sender | Co-design sessions; advisor advisory council in pilot |

## Operational & technical

| ID | Risk | L×I | Mitigation | Remaining action |
| --- | --- | --- | --- | --- |
| R9 | Explainer content drifts from actual product versions across 40 years of in-force contracts | 4×4 | Product-rule registry with versions/jurisdictions/effective dates is the demo's answer | Content-ops staffing model; automated coverage report: % of in-force cohorts with current explainers |
| R10 | Telemetry (anxiety signals) leaks into marketing use → trust collapse | 2×5 | Consent toggles separate service from marketing; audit log of access | Hard data-governance boundary; access reviews in admin console |
| R11 | Demo-grade determinism (curated answers) doesn't scale to full product line | 4×3 | Architecture isolates the answer engine behind one interface | Evaluate retrieval-augmented generation *with* citation verification as a phase-2 spike — governance model already exists (ai_audit) |

## Kill criteria (pre-agreed)

- Advice-boundary perception >20% ("it told me what to do") in moderated tests → stop, rewrite, retest.
- Comprehension lift <10 points after two copy iterations → the core bet is wrong.
- Any reconciliation mismatch between explainer math and admin-system values in pilot → freeze surface until root-caused.
