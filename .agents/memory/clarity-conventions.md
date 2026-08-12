---
name: Clarity demo conventions
description: Rules that keep the Brighthouse Clarity synthetic-world prototype coherent across sessions
---

- All synthetic facts (dollar values, dates, personas, rates) live in one module on the API side; frontend never hardcodes them. **Why:** a single inconsistent number is fatal to a financial-trust demo; one import point makes drift impossible.
- The in-app "today" is fixed at Aug 6, 2026 — copy and seeded timestamps assume it. The world module exports this as a constant and its `todayIso()` is frozen to it; never derive story content (countdowns, "as of" labels, change-feed dates) from the host clock, and never date narrative content after the fixed date. Only live telemetry rows use the real clock (live-pilot honesty rule).
- The API server dev workflow compiles once at startup (no watch): restart the workflow after backend edits or you'll smoke-test stale code.
- Copy boundary: educational only, never "you should"; the assistant must keep refusal behavior for advice/decision questions, with citations on every answer and an audit row per response. **Why:** the advice/education line is the product's core regulatory claim — features that blur it break the concept.
- Demo state is resettable via the demo-reset endpoint; seeding is idempotent on boot. Deep links must work in a fresh browser: pages fetch canonical persona ids, not the localStorage persona.
- Every golden-path CTA must lead to a completable UI flow, never a toast stub. **Why:** the first e2e run failed on a stubbed beneficiary CTA — stubs read as broken to stakeholders. Any intent the server marks digital-eligible needs a client flow config whose field `name`s equal the server's intent field names (the server derives requirement completion from payload keys); otherwise mark the intent call-only.
- Demo reset must also invalidate the SPA's React Query cache in the reset handler — the endpoint only reseeds the server, and stale drafts/attention states linger on screen otherwise.
- Shield copy framing: the −7.4% decline is measured from outcome-period start and protection applies at period end — say "currently absorbed," never that a quarter's loss "was absorbed" or is final early.
- Every analytics payload carries a `simulatedLabel`; any UI section that surfaces those figures must visibly render it. **Why:** unlabeled simulated stats read as actual results — a credibility risk in front of executives and the one recurring review failure.
- Analytics framing: Brighthouse distributes through independent financial professionals — enterprise analytics must treat the advisor channel as a customer (adoption, response times, assisted completion), and every metric row should carry an owner + recommended action.

- Governance surfaces must always carry the synthetic/educational disclaimer, never real compliance claims; audit history is treated as tamper-evident, so never hand-edit already-provisioned audit rows or seeded audit content in place — use the demo reset, which restarts the sealed chains cleanly.

- Per-owner serialization uses ONE advisory lock key (hashtext of the owner id) shared by seeding, demo reset, and evidence sealing. **Why:** a review caught a namespaced variant lock (`owner:evidence`) — under different keys, a seal racing a reset can write back a stale-epoch anchor and the next verify reports a false "chain broken". If a new subsystem needs per-owner serialization, take the same lock, don't mint a new key.

- CSV exports must guard formula injection: text cells starting with `= + - @` get an apostrophe prefix (audit questions/answers are user-influenced and land in Excel/Sheets). Numbers stay bare so columns still sum.

- Fresh task environments can have a dev database behind the Drizzle schema ("column does not exist" on seeded tables); run the db package's push script before trusting DB-backed tests.

- Governance console access is a server-side presenter-role gate, with an explicit `OPEN_ADMIN_SANDBOX=true` env flag preserving the open demo sandbox (set in development). **Why:** the sandbox is safe only because each visitor owns an isolated world; any pilot with shared data must default to locked, so the open behavior is opt-in via env, never the code default. **How to apply:** new admin/governance routes must use the presenter gate helper, not the plain owner check; role is exposed on the auth-user payload so UI lenses can follow the server's decision.

- Express routers are mounted in sequence in `routes/index.ts`; a duplicate path added in a later-mounted router is silently dead (first match wins). Grep existing route paths before adding endpoints — document/statement reads already live in the customers router.

## Demo reset verification
- The seeded opening state already includes one shared scenario ("You shared a scenario with Robert Chen" on Today), the beneficiary gap, and the pending address change. **Why:** Robert's advisor dashboard needs signals on day one, so reset restores this populated baseline — never an empty world. **How to apply:** verify a reset with a session-created marker (save a scenario → tab count bumps → reset → count returns to seeded baseline). Testing for the absence of seeded items is a guaranteed false positive.
