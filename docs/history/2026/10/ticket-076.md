# #76 Keep the SessionEnd hook inside its timeout when taskkill is slow

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#76](../../github/2026/10/issue-076.md), label `bug`
- PR: [#77](../../github/2026/10/pull-077.md), merged 2026-10-14
- Commit on `main`: `6d4e36b4b82ef3f7a5528e42a5955649fb09b2f2`
- State: released as v1.0.14 ([release](../../github/2026/10/release-v1.0.14.md), [release run](release-run-v1.0.14.md))
- Planning notes: [`.specify/bugs/076-sessionend-hook-taskkill-timeout/`](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #76 and PR #77, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #77](../../github/2026/10/pull-077.md).

## Why

See `## Problem` and `## Change` in [PR #77](../../github/2026/10/pull-077.md).

## Options dropped

Making `forceKillAfterMs` bound the whole Windows stop for every caller was rejected: a cancel whose `taskkill` takes 1 s would get only 4 s for the alive check, and each stop would start its own clock. Racing `taskkill` against a timer only in `terminateProcessTree` was rejected, because the stalled `taskkill` would keep the hook's event loop open. (Source: "Alternatives" in [assessment.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/assessment.md).) Keeping every pid after a timed-out `taskkill`, as first planned, was dropped, because Windows can reuse a pid that has exited. (Source: "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/fix.md).) Keeping the timed-out `taskkill` running was rejected, because its behaviour with a closed pipe is not documented. (Source: `## Review rounds` in [PR #77](../../github/2026/10/pull-077.md).)

## What was checked

See `## Testing` in [PR #77](../../github/2026/10/pull-077.md).

## Review result

See `## Review rounds` in [PR #77](../../github/2026/10/pull-077.md).

## Left open

If the root process has exited but children it started are still alive, a new `taskkill` cannot reach them. This case is rare and is not solved here. (Source: "Risks & Considerations" in [assessment.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/assessment.md).) After a timed-out `taskkill`, a complete last output line with no line end is dropped too; this is an accepted limit. (Source: "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/fix.md).) A follow-up is to watch, in CI, the Windows SessionEnd tests that run the real `taskkill` under the 2000 ms stop deadline. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/fix.md); [test.md](../../../../.specify/bugs/076-sessionend-hook-taskkill-timeout/test.md).) The defect was reported upstream as openai/codex-plugin-cc#815. (Source: the comment on [issue #76](../../github/2026/10/issue-076.md).)
