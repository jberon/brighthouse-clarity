---
name: OpenAPI codegen zod version trap
description: Orval zod output is zod-v4 flavored; workspaces on zod 3 break on integer types
---

Rule: in OpenAPI specs consumed by orval in this workspace, declare numeric fields as `type: number` (never `type: integer`) and do NOT use `format: email` or `format: uri` on strings.

**Why:** orval's zod generator emits zod-v4-only calls for these — `.int()` for `type: integer`, `z.email()` / `z.url()` for the string formats; the workspace pins zod 3, so generated `@workspace/api-zod` fails typecheck. Cost debugging rounds during the Clarity build (Aug 2026), once for integers and again for the auth schemas' email/uri formats.

**How to apply:** when editing `lib/api-spec/openapi.yaml` (or any orval-fed spec), use `type: number` and plain `type: string` everywhere, then run the api-spec codegen script. If integer/email/url semantics matter, enforce them in route logic, not the spec type.

Generated outputs are committed, so spec edits without codegen leave client types and server zod validators silently stale (surfaces as typecheck errors about "unknown property" on both ends). The post-merge script now runs codegen automatically; for in-session spec edits, run it yourself. Codegen briefly deletes generated files — expect transient vite "failed to load generated/*" errors while it runs; verify with a fresh page load, not accumulated console history.
