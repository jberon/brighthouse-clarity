---
name: Mobile right-edge clipping triage
description: Why text clips on phones with NO horizontal scrollbar in this app, and the fix pattern
---

Rule: when text clips at the right edge on mobile but `scrollWidth === innerWidth`, the cause is intrinsic content width being silently clipped by an `overflow-hidden` ancestor (the Shell main wrapper clips everything). Look for (1) grid/flex children missing `min-w-0`, and (2) shadcn `Button`s with long dynamic labels — the Button base has `whitespace-nowrap`, so a long label forces the button wider than the viewport no matter what the parents do.

**Why:** the advisor client page shipped with narrative text cut mid-word on phones (CXO-bound screenshot). Two rounds of fixes were needed: `min-w-0` on the column grid items, then `whitespace-normal h-auto max-w-full` on topic buttons whose labels were full sentences. The no-scrollbar symptom misleads — measurement tools report the page as fine.

**How to apply:** for value/identifier text prefer `break-words` (wraps at hyphens/spaces, still contains overflow) — reserve `break-all` for non-semantic tokens like hashes; currency and contract numbers must never split mid-token. For `dvh` viewport sizing, keep a `vh` base class plus `supports-[height:100dvh]:` override for older Safari. E2E checks for "no clipping" must measure element bounding boxes against the viewport, not just document scrollWidth.
