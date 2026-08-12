---
name: Mobile right-edge clipping triage
description: Why text clips on phones with NO horizontal scrollbar in this app, and the fix pattern
---

Rule: when text clips at the right edge on mobile but `scrollWidth === innerWidth`, the cause is intrinsic content width being silently clipped by an `overflow-hidden` ancestor (the Shell main wrapper clips everything). Look for (1) grid/flex children missing `min-w-0`, and (2) shadcn `Button`s with long dynamic labels — the Button base has `whitespace-nowrap`, so a long label forces the button wider than the viewport no matter what the parents do.

**Why:** the advisor client page shipped with narrative text cut mid-word on phones (CXO-bound screenshot). Two rounds of fixes were needed: `min-w-0` on the column grid items, then `whitespace-normal h-auto max-w-full` on topic buttons whose labels were full sentences. The no-scrollbar symptom misleads — measurement tools report the page as fine.

**How to apply:** for value/identifier text prefer `break-words` (wraps at hyphens/spaces, still contains overflow) — reserve `break-all` for non-semantic tokens like hashes; currency and contract numbers must never split mid-token. For `dvh` viewport sizing, keep a `vh` base class plus `supports-[height:100dvh]:` override for older Safari. E2E checks for "no clipping" must measure element bounding boxes against the viewport, not just document scrollWidth.

- shadcn Badge hard-codes `whitespace-nowrap` (comment says "Badges should never wrap") — citation-style chips holding long dynamic text need the override recipe: `break-words h-auto text-left whitespace-normal py-1`. When one chip surface gets the fix, grep for sibling render sites of the same data (e.g. documentTitle/sectionTitle) — a missed copy of the same pattern caused a repeat user report.

- Tailwind `text-wrap` does NOT reliably override shadcn's baked-in `whitespace-nowrap`: tailwind-merge treats them as separate groups (both classes survive, stylesheet order decides) and older Safari lacks `text-wrap` support entirely. Always use `whitespace-normal` — twMerge then drops the nowrap deterministically in every browser. A "wrap fix" using text-wrap can pass in Chrome-based e2e and still clip for the user.
