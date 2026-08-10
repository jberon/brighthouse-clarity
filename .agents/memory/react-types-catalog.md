---
name: React types must come from the catalog
description: Duplicate @types/react versions across workspace packages break typecheck in unrelated web apps.
---

Rule (two halves):
1. Every workspace package (including Expo mobile artifacts) must declare `"@types/react": "catalog:"` — never a hard pin like `~19.1.x`.
2. The catalog entry itself must stay on the same minor as the runtime `react` version in the catalog. Expo SDK enforces this (`expo start` warns "expected version ~X.Y.Z"); a newer types line than the runtime creates a second @types/react copy via the RN/Expo ecosystem even when every package correctly uses `catalog:`.

**Why:** Two incidents. (a) A mobile artifact pinned `@types/react@~19.1` while the catalog had `^19.2`; pnpm installed both, and shared deps (radix, vaul, react-remove-scroll) split into two peer flavors — the *web* app's typecheck failed in untouched UI files. (b) Later, with all packages on `catalog:`, the catalog itself said `^19.2` while runtime react was 19.1 — the Expo app's typecheck broke (TS2786 "BlurView cannot be used as a JSX element", TS2607) because expo/react-native components resolved 19.1 types while app JSX used 19.2.

**How to apply:** On "not a valid JSX element type" / "two different types with this name exist" errors, run `ls node_modules/.pnpm | grep '@types+react@'`. If two versions appear: first align any hard-pinned package.json to `catalog:`; if all are already `catalog:`, align the catalog's `@types/react` (and `@types/react-dom`) minor to the catalog's runtime `react` minor, then `pnpm install`. Confirm with `grep '@types/react@' pnpm-lock.yaml` — stale dirs under `node_modules/.pnpm` are unpruned leftovers and can be ignored.
