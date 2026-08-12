# Memory Index

- [OpenAPI codegen zod version trap](openapi-orval-zod.md) — orval emits zod-v4-only `.int()` for `type: integer`; this zod-3 workspace must use `type: number` in specs.
- [TS project references stale declarations](ts-project-references.md) — after editing a composite lib (e.g. lib/db schema), rebuild it with `tsc --build` or dependents typecheck against stale dist `.d.ts`.
- [Clarity demo conventions](clarity-conventions.md) — synthetic-world rules that keep the Brighthouse Clarity prototype coherent (single source of numbers, no-watch API server, educational-only copy).
- [Brighthouse business facts](brighthouse-business.md) — real product lineup (Shield Level II, SecureKey, FlexChoice, SmartCare), independent-only distribution, FY25 $10.3B sales, pending Aquarian deal (Aug 2026).
- [Backslash open redirect](url-backslash-open-redirect.md) — `new URL()` turns `/\evil.example` into `https://evil.example/`; returnTo checks must reject `\` and control chars, or redirect with the relative path.
- [Mobile guest auth uses bearer token](mobile-guest-auth.md) — cross-origin Expo clients can't use the SameSite=Lax cookie; guest endpoint returns the sid as a bearer token, and each guest session is an isolated world.
- [React types must come from the catalog](react-types-catalog.md) — every package uses `catalog:`, and the catalog's @types/react minor must match the runtime react minor (Expo enforces it).
- [pg DO-block params](pg-do-block-params.md) — node-postgres can't bind `$1` params inside `DO $$` blocks; inline trusted constants with `sql.raw` or the statement fails at runtime.
- [Browser console log triage](console-log-triage.md) — console logs accumulate across merges/codegen; timestamp-check errors against those windows before treating them as live bugs.
- [Mobile right-edge clipping triage](mobile-clipping-triage.md) — clipped text with no scrollbar = intrinsic width under overflow-hidden; fix with min-w-0 + wrapping shadcn Buttons; break-words not break-all for values.
- [Validation workflows vs configureWorkflow](validation-workflows.md) — test-* suites are validation commands; use setValidationCommand, not configureWorkflow; 10-workflow cap includes artifact services.
- [Stranded-session cascade](stranded-session-cascade.md) — clearing persona/session state without navigating unmounts all chrome; later e2e "missing element" failures cascade — check the header first.
- [Identity keys for display joins](identity-joins.md) — never join UI data by text equality (identical questions borrowed each other's notes); use the stored id the write flow already keeps.
- [Orval react-query cache keys](orval-query-keys.md) — generated hooks key by URL; invalidate via get<Op>QueryKey helpers, never hand-written `['opName']` keys (they silently no-op).
- [Client state needs owner stamps](client-state-ownership.md) — localStorage seat/lens choices must be stamped with the account that wrote them and validated on read, or a new session inherits the old world's view.
