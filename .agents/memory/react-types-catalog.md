---
name: React types must come from the catalog
description: Duplicate @types/react versions across workspace packages break typecheck in unrelated web apps.
---

Rule: every workspace package (including Expo mobile artifacts) must declare `"@types/react": "catalog:"` — never a hard pin like `~19.1.x`.

**Why:** A mobile artifact pinned `@types/react@~19.1` while the catalog had `^19.2`; pnpm installed both, and shared deps (radix, vaul, react-remove-scroll) split into two peer flavors. The *web* app's typecheck then failed with baffling "two different types with this name exist" errors in untouched UI files.

**How to apply:** If `pnpm run typecheck` suddenly fails in ui components with unrelated-type errors, check `ls node_modules/.pnpm | grep '@types+react@'` for duplicates and align the offending package.json to `catalog:`, then `pnpm install`.
