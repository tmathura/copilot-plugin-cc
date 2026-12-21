# #84 Keep a stopped gate job cancelled when its companion saves it as failed first

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#84](../../github/2026/10/issue-084.md), label `bug`
- PR: [#97](../../github/2026/10/pull-097.md), merged 2026-10-20
- Commit on `main`: `223b6350bb88b08417a35fdcbd8ff8ae6053893c`
- State: released as v1.0.15 ([release](../../github/2026/10/release-v1.0.15.md), [release run](release-run-v1.0.15.md))
- Planning notes: [`.specify/bugs/084-keep-stopped-gate-job-cancelled/`](../../../../.specify/bugs/084-keep-stopped-gate-job-cancelled)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #84 and #98 and PR #97, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #97](../../github/2026/10/pull-097.md).

## Why

See `## Problem` and `## Change` in [PR #97](../../github/2026/10/pull-097.md).

## Options dropped

See `## Plan comparison` in [PR #97](../../github/2026/10/pull-097.md).

## What was checked

See `## Testing` in [PR #97](../../github/2026/10/pull-097.md).

## Review result

See `## Review rounds` in [PR #97](../../github/2026/10/pull-097.md).

## Left open

When the gate's companion ends by itself, the gate still skips a `failed` job that kept its `copilotPid`, so that Copilot is not stopped. The code there is the same as on `main`, so it got its own ticket, #98. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/084-keep-stopped-gate-job-cancelled/fix.md); `## Review rounds` in [PR #97](../../github/2026/10/pull-097.md); `## Problem` in [issue #98](../../github/2026/10/issue-098.md).) An accepted limit: a run that failed for its own reason just before the limit also ends `cancelled`, with the gate's reason. (Source: "Risks & Considerations" in [assessment.md](../../../../.specify/bugs/084-keep-stopped-gate-job-cancelled/assessment.md).) The real race cannot be made to happen on demand; the test forces the same state through a seam. (Source: [test.md](../../../../.specify/bugs/084-keep-stopped-gate-job-cancelled/test.md).)
