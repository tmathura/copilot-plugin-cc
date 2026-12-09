# #25 Do not report a failed cancel when taskkill names children that already exited

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#25](../../github/2026/10/issue-025.md), label `bug`
- PR: [#43](../../github/2026/10/pull-043.md), merged 2026-10-12
- Commit on `main`: `1e29b929be29682e3d836a9a4ed8cb57eb007735`
- State: released as v1.0.7 ([release](../../github/2026/10/release-v1.0.7.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/025-cancel-taskkill-exited-children/`](../../../../.specify/bugs/025-cancel-taskkill-exited-children)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #25 and #44 and PR #43, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #43](../../github/2026/10/pull-043.md).

## Why

See `## Problem` and `## Change` in [PR #43](../../github/2026/10/pull-043.md).

## Options dropped

Checking every PID on a `taskkill` line was dropped: a later PID is the parent, which can be the caller itself. Pids on `SUCCESS` lines are not checked, because they may already be reused. (Source: `## Deviations from Assessment` in [fix.md](../../../../.specify/bugs/025-cancel-taskkill-exited-children/fix.md).) Skipping `SUCCESS` lines in other languages was rejected: the worst case needs a pid reused within 5 s, and it gives a reported failure, as before. (Source: `## Review rounds` in [PR #43](../../github/2026/10/pull-043.md).)

## What was checked

See `## Testing` in [PR #43](../../github/2026/10/pull-043.md).

## Review result

See `## Review rounds` in [PR #43](../../github/2026/10/pull-043.md).

## Left open

A retry runs `taskkill` only on the stored root pid, so a child that survives after its root exits is never reached. This became #44. (Source: `## Review rounds` in [PR #43](../../github/2026/10/pull-043.md); `## Follow-ups` in [fix.md](../../../../.specify/bugs/025-cancel-taskkill-exited-children/fix.md); [issue #44](../../github/2026/10/issue-044.md).) The tests use a fake `taskkill` and a fake `kill`; a real cancel during Copilot's start on Windows was not repeated. (Source: `## Residual Risks` in [test.md](../../../../.specify/bugs/025-cancel-taskkill-exited-children/test.md).)
