---
name: Mobile guest auth uses bearer token
description: Why cross-origin clients authenticate with a token instead of the session cookie
---

- Cookies are SameSite=Lax, so any cross-origin client (e.g. Expo web preview, which runs on a different origin than the API) never sends them. Non-browser/cross-origin clients must use `Authorization: Bearer <session token>` — the guest endpoint returns the token in its response body for this reason.
- **Why:** a mobile companion silently failed auth until this was diagnosed; the middleware already accepted Bearer, so returning the sid was the minimal fix.
- **How to apply:** don't rely on cookies from any new non-browser client. Remember each guest session is an isolated synthetic world — a phone guest session is a different world from a web presenter's session.
