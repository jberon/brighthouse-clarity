# Memory Index

- [OpenAPI codegen zod version trap](openapi-orval-zod.md) — orval emits zod-v4-only `.int()` for `type: integer`; this zod-3 workspace must use `type: number` in specs.
- [TS project references stale declarations](ts-project-references.md) — after editing a composite lib (e.g. lib/db schema), rebuild it with `tsc --build` or dependents typecheck against stale dist `.d.ts`.
- [Clarity demo conventions](clarity-conventions.md) — synthetic-world rules that keep the Brighthouse Clarity prototype coherent (single source of numbers, no-watch API server, educational-only copy).
