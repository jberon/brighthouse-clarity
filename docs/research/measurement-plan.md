# Measurement Plan

The demo dashboard shows *what leadership would watch*. This defines each metric honestly: formula, instrumentation, and what would falsify the story.

## North star

**Comprehension-adjusted self-service rate:** share of servicing needs resolved digitally *where the customer also demonstrates understanding* (post-task check ≥4/5 or quiz ≥2/3). Digital deflection without comprehension is cost-shifting, not clarity — we refuse to count it.

## Core metrics

| ID | Metric | Formula | Instrument | Falsifies the story if… |
| --- | --- | --- | --- | --- |
| M1 | Comprehension lift | mean(after) − mean(before), 1–5 self-report, per explainer context | `comprehension_records` (built) + factual mini-quiz in pilot | lift <10 pts of scale, or self-report diverges from quiz by >1 pt (theater) |
| M2 | Anxiety-driven call rate | calls coded "value/performance question" ÷ active contracts, weekly | call-driver coding (existing center taxonomy) joined to exposure cohort | no decline in down-market weeks vs. control |
| M3 | First-contact resolution w/ context | % of handoff-brief contacts resolved without repeat contact in 14 days | `handoffs` + call system CTI join | brief-carrying calls resolve no better than cold calls |
| M4 | Beneficiary gap closure | % of owners shown gap card who complete update in 30 days | `interaction_events` (card_viewed) + `service_requests` | closure <2× control notice |
| M5 | Digital completion of eligible requests | completed digital ÷ (digital + phone for digitally-eligible intents) | `service_requests` + admin system | abandonment spikes at verification steps |
| M6 | Trust index | post-interaction 3-item composite (confidence / fairness / "they know me"), quarterly panel | survey vendor; NOT in-app nagging | flat or down while usage up (using it but not trusting it) |
| M7 | Advisor adoption | % of advisors opening a shared scenario within 3 business days | advisor workspace events | <40% → channel-conflict signal, revisit A6 |
| M8 | Assistant containment (honest version) | matched-and-answered ÷ questions asked, **counting refusals as success only when handoff accepted** | `ai_audit_entries` + `handoffs` | refusal-abandons >15% (people give up instead of reaching humans) |

## Instrumentation already in the prototype

- `interaction_events` — page views, scenario runs, shares, request lifecycle, assistant usage (consent-gated)
- `comprehension_records` — before/after self-reports with context
- `ai_audit_entries` — every assistant answer: citations, validation, refusal flag
- `audit_events` — every state mutation with actor/channel
- `handoffs` — context briefs with consent stamps

## Evaluation design

- **Cohorting:** pilot invitees randomized 50/50 to Clarity vs. status-quo portal within matched strata (age band, contract size, advised/direct, tenure).
- **Down-market trigger analysis:** pre-register that M2 is only meaningful in weeks where index drawdown ≥3%; otherwise anxiety calls are too rare to move.
- **Guardrail metrics:** complaint rate, opt-out rate, elder-fraud flags, and time-in-app (should be *low* — this product succeeds when people leave reassured, not when they engage more).
- **Reporting honesty:** every dashboard tile in production carries the same "simulated/estimated/measured" provenance label the demo uses. No metric ships without its falsification condition documented.
