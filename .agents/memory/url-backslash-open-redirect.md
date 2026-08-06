---
name: Backslash open redirect in returnTo validation
description: Why "starts with / and not //" is insufficient validation for redirect paths — new URL() treats \ as /.
---

# Backslash open redirect in `returnTo`-style params

Rule: when validating a relative redirect path, rejecting only `//` prefixes is NOT enough. Also reject backslashes and ASCII control chars, or better, respond with the *relative* path (`res.redirect(path)`) so the target is same-origin by construction instead of building an absolute URL.

**Why:** WHATWG `new URL("/\\evil.example", origin)` normalizes `\` to `/`, so `/\evil.example` becomes `https://evil.example/` — a working open redirect that passed a "must start with `/`, must not start with `//`" check. Tabs/newlines are silently stripped by the URL parser too. Caught by an architect review of a guest-logout redirect; confirmed exploitable, then fixed and verified with a curl attack test (`returnTo=%2F%5Cattacker.example` → same-origin `/`).

**How to apply:** any handler that takes a user-controllable return/redirect/next path:
1. Require `startsWith('/')`, reject `startsWith('//')`, reject `value.includes('\\')`, reject `/[\u0000-\u001f]/`.
2. Prefer redirecting with the validated relative path; only build absolute URLs when a protocol flow (e.g. OIDC `post_logout_redirect_uri`) demands one.
3. Test with `%2F%5C` payloads, not just `//` ones.
