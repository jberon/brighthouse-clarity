---
name: Orval react-query cache keys
description: Generated hooks key caches by URL path — hand-written operation-name keys silently no-op on invalidation.
---

Orval-generated react-query hooks derive their cache keys from the request URL, e.g. `getListScenariosQueryKey(customerId)` → `["/api/customers/<id>/scenarios"]`. They are NOT keyed by operation name.

**Why:** a Save feature looked broken because `queryClient.invalidateQueries({ queryKey: ['listScenarios'] })` matched nothing — the list never refreshed even though the server write succeeded. The same dead key had been sitting in the share flow for weeks without anyone noticing; invalidation failures are silent.

**How to apply:** after any mutation in the web app, invalidate with the generated `get<Operation>QueryKey(...)` helper exported by `@workspace/api-client-react` — never a hand-written string key. When a list/tab "doesn't update until reload" but the POST returns 2xx, grep the invalidation keys first.
