# #72 Make two timing tests pass reliably on Windows

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#72](../../github/2026/10/issue-072.md), label `bug`
- PR: [#75](../../github/2026/10/pull-075.md), merged 2026-10-14
- Commit on `main`: `28a38d694a3b7d80bcdee694d4c8a6cca4fc61a4`
- State: released as v1.0.13 ([release](../../github/2026/10/release-v1.0.13.md), [release run](release-run-v1.0.13.md))
- Planning notes: [`.specify/bugs/072-timing-tests-pass-windows/`](../../../../.specify/bugs/072-timing-tests-pass-windows)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #72 and #76 and PR #75, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #75](../../github/2026/10/pull-075.md).

## Why

See `## Problem` and `## Change` in [PR #75](../../github/2026/10/pull-075.md).

## Options dropped

Three other fixes were weighed and not taken. One `taskkill` call with several `/PID` arguments would change the hook and the one-pid contract of `terminateProcessTree`, and one failed pid would mix its error with the others. A larger test limit was ruled out by the issue, because the real hook timeout is 5 s. A `deadPid()` that spawns and checks until the pid is dead still has a race between the check and the use. (Source: "Alternatives" in [assessment.md](../../../../.specify/bugs/072-timing-tests-pass-windows/assessment.md).) In the plan review, Copilot asked to resolve the runner only on `close`. This was not taken, because Node does not promise a `close` after every `error`. (Source: `## Review rounds` in [PR #75](../../github/2026/10/pull-075.md).)

## What was checked

See `## Testing` in [PR #75](../../github/2026/10/pull-075.md).

## Review result

See `## Review rounds` in [PR #75](../../github/2026/10/pull-075.md).

## Left open

`taskkill` has no time limit, and the SessionEnd stop wait is computed before it runs. This was left for a follow-up ticket, which is #76. (Source: `## Review rounds` in [PR #75](../../github/2026/10/pull-075.md); "Follow-ups" in [fix.md](../../../../.specify/bugs/072-timing-tests-pass-windows/fix.md); `## Problem` in [issue #76](../../github/2026/10/issue-076.md).) The pid reuse behind the reclaim-lock failure cannot be caused on demand, so that reproduction was not run, and the bug test result is `partial`. (Source: [test.md](../../../../.specify/bugs/072-timing-tests-pass-windows/test.md).) The defect was reported upstream as openai/codex-plugin-cc#815. (Source: the comment on [issue #72](../../github/2026/10/issue-072.md).)
