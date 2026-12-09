# #22 Show the /copilot:setup step when rescue cannot run Copilot

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#22](../../github/2026/10/issue-022.md), label `bug`
- PR: [#46](../../github/2026/10/pull-046.md), merged 2026-10-12
- Commit on `main`: `861853c359ca3bcb44fcefd0d98b363aa823195d`
- State: released as v1.0.8 ([release](../../github/2026/10/release-v1.0.8.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/022-rescue-setup-step/`](../../../../.specify/bugs/022-rescue-setup-step)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #22 and #45 and PR #46, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #46](../../github/2026/10/pull-046.md).

## Why

See `## Problem` and `## Change` in [PR #46](../../github/2026/10/pull-046.md).

## Options dropped

A helper (`task-resume-candidate`) that reports readiness was rejected. It would cost a version check on every rescue, and it would miss `--resume`, `--fresh` and a subagent that Claude starts on its own. (Source: `## Change` in [PR #46](../../github/2026/10/pull-046.md); `## Deviations from Assessment` in [fix.md](../../../../.specify/bugs/022-rescue-setup-step/fix.md).)

## What was checked

See `## Testing` in [PR #46](../../github/2026/10/pull-046.md).

## Review result

See `## Review rounds` in [PR #46](../../github/2026/10/pull-046.md).

## Left open

A `/copilot:setup` hint for a missing login needs a change in the companion, outside this ticket's files. It became #45. (Source: `## Change` in [PR #46](../../github/2026/10/pull-046.md); `## Follow-ups` in [fix.md](../../../../.specify/bugs/022-rescue-setup-step/fix.md); [issue #45](../../github/2026/10/issue-045.md).) A model can still ignore the instruction, and no live `/copilot:rescue` with Copilot missing was run. (Source: `## Residual Risks` in [test.md](../../../../.specify/bugs/022-rescue-setup-step/test.md).)
