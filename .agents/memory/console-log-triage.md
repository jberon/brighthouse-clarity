---
name: Browser console log triage
description: How to judge console errors reported by e2e testers or RefreshAllLogs in this workspace
---

Rule: the browser console log is an accumulating session-wide file — before treating an error as a live bug, check its timestamp against known edit/merge/codegen windows and only trust errors that appear after a fresh hard reload.

**Why:** task-agent merges and spec codegen briefly delete/replace source and generated files, producing bursts of vite "Failed to reload …", "Invalid hook call", and 404 chunk errors that persist in the log long after the app is healthy. Two e2e audits in one session (Aug 2026) flagged these as failures; both times every error predated the tester's own reload and fresh loads were clean.

**How to apply:** when a tester fails a "no console errors" check, correlate the cited errors' timestamps with merge/codegen/edit times before fixing anything; instruct testers to hard-reload first and only count errors after their reload. A dev-only "uncontrolled to controlled" React warning during an HMR session usually means you just edited that component live, not a real defect.
