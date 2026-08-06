---
name: TS project references stale declarations
description: Composite workspace libs emit declarations to dist; dependents typecheck against stale output after source edits
---

Rule: after adding exports to a composite library package (e.g. new tables in `lib/db`), rebuild its declarations before typechecking dependents: `pnpm exec tsc --build lib/<pkg>` (root `pnpm run typecheck` also does it via `typecheck:libs`).

**Why:** artifact tsconfigs use project references; `tsc -p` resolves `@workspace/db` to `lib/db/dist/*.d.ts`, not source. Stale dist made brand-new schema exports appear "missing" (TS2305) during the Clarity build even though runtime (tsx, which reads source via package `exports`) was fine.

**How to apply:** if a `@workspace/*` import errors with TS2305 for something you just exported, suspect stale composite output first — rebuild the lib, don't chase phantom export bugs.
