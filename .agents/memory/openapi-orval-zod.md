---
name: OpenAPI codegen zod version trap
description: Orval zod output is zod-v4 flavored; workspaces on zod 3 break on integer types
---

Rule: in OpenAPI specs consumed by orval in this workspace, declare numeric fields as `type: number`, never `type: integer`.

**Why:** orval's zod generator emits `.int()` in a zod-v4-only style for `type: integer`; the workspace pins zod 3, so generated `@workspace/api-zod` fails typecheck. Cost a debugging round during the Clarity build (Aug 2026).

**How to apply:** when editing `lib/api-spec/openapi.yaml` (or any orval-fed spec), use `type: number` everywhere, then run the api-spec codegen script. If integer semantics matter, enforce them in route logic, not the spec type.
