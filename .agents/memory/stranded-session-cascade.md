---
name: Stranded-session cascade in e2e audits
description: One state-clearing action can unmount all app chrome and make every later e2e check fail as a phantom; triage and guard rules.
---

**Rule:** Any action that clears session/persona state must either keep the user's seat or navigate somewhere that still has chrome. Never clear-and-stay.

**Why:** Demo reset nulled the active persona while staying on the page. The entire header (nav, persona picker, mode toggles) unmounted, and every subsequent check in that tester session failed as "element missing" — including features that were completely fine. One real bug produced three phantom failures.

**How to apply:**
- When an e2e audit reports several unrelated "X is missing" failures *after* a state-mutating step (reset, logout, role switch), first verify the session still has its persona and header before treating each failure as real.
- Guard in place: the web shell redirects an authed, persona-less session back to the picker — gated on the personas list having *loaded*, because redirecting while the list is still empty would bounce every hard refresh and deep link (async-hydration race).
- Mobile-viewport nuance: controls that live inside a collapsed menu (hamburger sheet) are absent from the DOM until opened; "missing at 390px" needs the menu opened before it counts as a failure.
