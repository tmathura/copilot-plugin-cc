# #167 Split the workflow reference into files read at the step that needs them

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#167](../../github/2026/11/issue-167.md), label `enhancement`
- PR: [#171](../../github/2026/11/pull-171.md), merged 2026-11-18
- Commit on `main`: `3e606f90bcd9211b8ef20fda33f1c9e733aad497`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #167](../../github/2026/11/issue-167.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #167, PR #171, issue #172 and issue #173. The session transcripts were not read.

## What changed

See `## Change` in [PR #171](../../github/2026/11/pull-171.md).

## Why

See `## Problem` and `## Change` in [PR #171](../../github/2026/11/pull-171.md).

## Options dropped

See `## Plan comparison` in [PR #171](../../github/2026/11/pull-171.md).

## What was checked

See `## Testing` in [PR #171](../../github/2026/11/pull-171.md).

## Review result

See `## Review rounds` in [PR #171](../../github/2026/11/pull-171.md).

## Left open

A finer split, so that an auto run of a ticket that is not a release loads only "Record", Setup step 1 and step 9 of "Release run", got its own ticket, [issue #172](../../github/2026/11/issue-172.md). `workflow-manual/SKILL.md` and `workflow-auto/SKILL.md` were not split. (Source: `## Change` in [PR #171](../../github/2026/11/pull-171.md); [issue #172](../../github/2026/11/issue-172.md).) The bug folder check reads the files on disk, so a bug note that was staged before the check can still reach a commit with a token; this gap, found by the reviews, became [issue #173](../../github/2026/11/issue-173.md). (Source: `## Review rounds` in [PR #171](../../github/2026/11/pull-171.md); `## Problem` in [issue #173](../../github/2026/11/issue-173.md).)
