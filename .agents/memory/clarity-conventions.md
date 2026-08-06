---
name: Clarity demo conventions
description: Rules that keep the Brighthouse Clarity synthetic-world prototype coherent across sessions
---

- All synthetic facts (dollar values, dates, personas, rates) live in one module on the API side; frontend never hardcodes them. **Why:** a single inconsistent number is fatal to a financial-trust demo; one import point makes drift impossible.
- The in-app "today" is fixed at Aug 6, 2026 — copy and seeded timestamps assume it.
- The API server dev workflow compiles once at startup (no watch): restart the workflow after backend edits or you'll smoke-test stale code.
- Copy boundary: educational only, never "you should"; the assistant must keep refusal behavior for advice/decision questions, with citations on every answer and an audit row per response. **Why:** the advice/education line is the product's core regulatory claim — features that blur it break the concept.
- Demo state is resettable via the demo-reset endpoint; seeding is idempotent on boot. Deep links must work in a fresh browser: pages fetch canonical persona ids, not the localStorage persona.
