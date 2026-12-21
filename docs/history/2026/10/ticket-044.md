# #44 Keep the pids of child processes that survive a cancel, so a retry can stop them

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#44](../../github/2026/10/issue-044.md), label `bug`
- PR: [#50](../../github/2026/10/pull-050.md), merged 2026-10-12
- Commit on `main`: `871329de310308fa373007c97da6178886f6ea49`
- State: released as v1.0.12 ([release](../../github/2026/10/release-v1.0.12.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/044-name-surviving-child-pids/`](../../../../.specify/bugs/044-name-surviving-child-pids)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #44 and PR #50, the bug folder `.specify/bugs/044-name-surviving-child-pids/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #50](../../github/2026/10/pull-050.md).

## Why

See `## Problem` and `## Change` in [PR #50](../../github/2026/10/pull-050.md).

## Options dropped

Storing the surviving child pids and stopping them on a retry was rejected, because Windows reuses pids quickly, so a stop signal could hit another process. The fix names the child in the error instead. (Source: `## Change` in [PR #50](../../github/2026/10/pull-050.md); "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/044-name-surviving-child-pids/fix.md).) Also rejected: stopping the children directly, because `taskkill` had just failed on them, and advice to force `taskkill /T /F`, because of pid reuse. (Source: `## Review rounds` in [PR #50](../../github/2026/10/pull-050.md).)

## What was checked

See `## Testing` in [PR #50](../../github/2026/10/pull-050.md).

## Review result

See `## Review rounds` in [PR #50](../../github/2026/10/pull-050.md).

## Left open

The tests use injected stop results. A real child that `taskkill` cannot stop on Windows was not reproduced. (Source: "Residual Risks" in [test.md](../../../../.specify/bugs/044-name-surviving-child-pids/test.md).) PR review round 10 rejected one case: a retry after a failed clear could signal a reused pid. It needs a write that fails now and works later, plus a reused pid. (Source: `## Review rounds` in [PR #50](../../github/2026/10/pull-050.md).)
