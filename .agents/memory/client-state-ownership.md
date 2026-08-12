---
name: Client state needs owner stamps
description: localStorage/client-persisted state that selects a view (persona, seat, lens) must be stamped with the account that wrote it and validated on read.
---

# Client-persisted state must be owned by the identity that wrote it

**Rule:** any client-persisted selection that only makes sense within one signed-in identity (chosen persona/lens/seat, last-visited world-scoped route, draft tied to server data) must be stored together with the account id that wrote it, and ignored on read when the current account differs.

**Why:** in the Clarity demo, the chosen lens was stored bare in localStorage. Sign out → press "Explore the demo" mints a NEW guest world, but the stale seat survived — a brand-new visitor world opened directly on the governance/admin console instead of the customer's Today page. Found only by an e2e tester walking the sign-out → re-enter cycle; all unit tests and the happy-path walk missed it.

**How to apply:**
- Store `<key>` plus `<key>_owner` = current account id; derive the effective value as `owner === authUser.id ? stored : null`. Treat missing owner (legacy) as stale.
- Validation on read beats cleanup on sign-out: it also covers session expiry, server-side session invalidation, and any future path that changes the account underneath the client.
- Test the cycle explicitly: sign out → re-enter must be indistinguishable from a first visit. Absence-of-cleanup bugs don't show up in single-session flows.
- Viewer-level preferences that are deliberately account-independent (e.g. an accessibility/easy-reading toggle) may stay unstamped — decide per key, and say so in a comment.
