# Brighthouse Clarity

An independent concept prototype of a personalized understanding-and-action layer for (fictional) Brighthouse Financial annuity customers: "Know what you have. Know what changed. Know what to do next." All data is synthetic; every surface is labeled as a demonstration.

## Run & Operate

- Workflows: `artifacts/api-server: API Server` (Express, mounted at `/api`) and `artifacts/clarity: web` (React+Vite at `/`)
- The API server dev script **compiles once at startup (no watch)** — restart its workflow after backend edits
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate hooks (`@workspace/api-client-react`) and Zod schemas (`@workspace/api-zod`) from `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- After changing `lib/db` schema: run `pnpm exec tsc --build lib/db` (or root typecheck) so dependent packages see fresh declarations
- `POST /api/demo/reset` — wipe + reseed the synthetic world (also available from the Demo page "Reset Environment" button)
- Required env: `DATABASE_URL`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 · DB: PostgreSQL + Drizzle ORM · Zod validation on every route response
- API codegen: Orval from OpenAPI spec (spec-first: edit `lib/api-spec/openapi.yaml`, then codegen)
- Frontend: React 18 + Vite + TanStack Query (generated hooks only — no hand-written fetches)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for the API contract (14 route groups)
- `lib/db/src/schema/` — 9 tables: consents, service_requests, scenarios, conversations, handoffs, interaction_events, comprehension_records, audit_events, ai_audit_entries
- `artifacts/api-server/src/lib/clarity/` — the synthetic world + engines:
  - `world.ts` — ALL synthetic facts (contract values, personas, documents, statements, intents, clients, product rules). Never re-hardcode a number elsewhere; import from here.
  - `rules.ts` — deterministic scenario engine (5 scenario types, no LLM)
  - `assistant.ts` — curated Q&A retrieval with citations + advice-boundary refusals; every answer logged to `ai_audit_entries`
  - `customer.ts` / `advisor.ts` / `insights.ts` / `demo.ts` — per-surface builders (live-adaptive: DB state changes ripple into responses)
  - `seed.ts` — `seedIfNeeded()` on boot, `resetDemo()`
  - `serialize.ts` — DB row → API response mapping + handoff brief builder
- `artifacts/api-server/src/routes/` — thin route files; every response is `.parse()`d against `@workspace/api-zod`
- `artifacts/clarity/src/pages/` — Landing, Today, Contract, Statements, Explore, Actions, Assistant, AdvisorDashboard, AdvisorClient, Insights, Admin (in components), Demo
- `docs/research/` — condensed discovery/validation repository (assumptions, interview guides, risks, measurement, pilot)

## Architecture decisions

- **Generative with a deterministic cage**: `assistantAI.ts` answers with a real model (`gpt-5.6-terra` via the workspace AI integration) but inside hard guardrails — advice-refusal regex runs BEFORE the model, retrieval limits it to the synthetic corpus, citations are verified to exist, a post-generation advice scan runs, and ANY failure falls back to the curated engine in `assistant.ts`. Every answer (and refusal) is audited in `ai_audit_entries`.
- **Real accounts, per-user worlds**: the whole API sits behind Replit Auth (cookie `sid` or `Authorization: Bearer <sid>`); every signed-in user gets an isolated copy of the synthetic world (owner_id on all 9 mutable tables), provisioned on first authenticated touch (`ensureSeeded`), reset scoped to the caller. For curl testing, insert a `users` + `sessions` row and pass the sid as a Bearer token.
- **Guest mode**: `POST /api/auth/guest` mints a throwaway user (`guest-<hex>`) with a real session (no OIDC) — the landing page's primary "Explore the demo" CTA. Same per-owner world isolation. Guest logout redirects same-origin (relative path) instead of the OIDC end-session URL. Guards on the open endpoint: in-memory rate limit (5/min/IP, 30/min global) and opportunistic hourly cleanup of guests older than the session TTL (dynamic owner_id table discovery).
- **One synthetic world per owner**: in-app "today" is Aug 6, 2026; Linda Walker (`linda-walker`) is the only live customer, Robert Chen (`robert-chen`) the only advisor. Personas remain a client-side lens (localStorage) *within* your own sandbox — auth decides whose world, persona decides which surface.
- **Live ripple**: submitting the beneficiary request flips Today status → ok, appears in the contract story, advisor dashboard, CX metrics narrative, and audit log — all derived from the same DB rows.
- **Canonical IDs in pages**: customer pages fetch `CUSTOMER_ID`, advisor pages `ADVISOR_ID` (from `@/lib/store`) so deep links work in a fresh browser; `activePersonaId` is only UI chrome.
- **OpenAPI spec uses `type: number` (never `integer`)** — orval emits zod-v4-only `.int()` calls that break the zod-3 workspace.

## Product

- **/today, /contract, /statements, /explore, /actions, /assistant** — Linda's surfaces: plain-English status, contract story, statement explainers, scenario studio, guided service requests with tracker + call-ready cards, cited Q&A with human handoff briefs.
- **/advisor** — Robert's workspace: attention queue, shared scenarios, client book, explanation composer (draft-for-review, disclosures attached).
- **/insights** — executive CX intelligence: comprehension lift, funnel, friction, voice of customer, opportunity backlog (all labeled simulated; live signals from real in-app events).
- **/admin** — governance: product rules registry, AI audit (every assistant answer with citations/validation), tamper-evident-style audit log, access roles.
- **/demo** — 10-minute guided walkthrough with presenter notes and environment reset.

- **Presenter role gate on governance**: every `/api/admin/*` route goes through `requirePresenter` (`api-server/src/lib/presenter.ts`). `OPEN_ADMIN_SANDBOX=true` (set in the development environment) keeps the demo sandbox open — every session is effectively a presenter. Unset (pilot/production default) only `users.role = 'presenter'` passes; others get 403. Role is granted at login via the `PRESENTER_EMAILS` comma-list allowlist (grant-only; direct DB grants are never revoked by the allowlist). `/api/auth/user` returns the effective `role`; the web app hides the governance lens and shows an access-denied card for non-presenters. Regression: `pnpm --filter @workspace/api-server run test:admin-gate`.

## User preferences

- Time-to-first-output prioritized for the first build; no session plan / e2e testing round requested.

## Gotchas

- Educational-only tone everywhere: the product never says "you should" — keep copy educational, cite sources, and preserve refusal behavior in `assistant.ts`.
- Every page carries the "Independent concept demonstration — synthetic data" label; keep it on new surfaces.
- Restart the API Server workflow after backend changes (no file watch).
- `zod.parse()` strips unknown keys — intentional (e.g. INTENTS' internal `fields[]` never leaves the API).
- **Live-pilot honesty rule**: `/insights/live-pilot` counts only activity with timestamps on/after the world's fixed "today" (Aug 6, 2026). Anything seeded into a demo world must be dated BEFORE that, or it pollutes the "measured, not modeled" band. Guests appear as a separate "Guest demo worlds" stat — never fold them into "Pilot accounts" or any "sign-in" claim (deck copy says "sign-ins and guest sessions").
- `returnTo` validation in `routes/auth.ts` must keep rejecting backslashes/control chars — `new URL()` treats `\` as `/`, so `/\evil.example` would otherwise resolve cross-origin (open redirect).
- All narrative dates derive from `WORLD_TODAY_ISO` in `world.ts` (`todayIso()` is frozen to Aug 6, 2026 — never use the host clock for story content, and never date story content after the fixed date). Live telemetry rows still use the real clock.
- Seeding, demo reset, and evidence sealing all serialize on the SAME per-owner advisory lock (`hashtext(ownerId)`). Never introduce a namespaced variant lock — a seal racing a reset under a different key can write a stale-epoch anchor and cause a false "chain broken" verdict.
- CSV export cells that are text and start with `= + - @` are apostrophe-prefixed (spreadsheet formula-injection guard) — keep this in `csvCell` in `evidence.ts`.
- The OpenAPI spec must avoid `type: integer` and `format: email`/`format: uri` — orval emits zod-v4-only code for them and the workspace pins zod 3.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
