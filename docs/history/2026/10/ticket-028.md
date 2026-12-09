# #28 Keep the leading status column in the review context's Git Status

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#28](../../github/2026/10/issue-028.md), label `bug`
- PR: [#39](../../github/2026/10/pull-039.md), merged 2026-10-12
- Commit on `main`: `9bd07f0f16c67ed169dc43b029acebc746424633`
- State: released as v1.0.4 ([release](../../github/2026/10/release-v1.0.4.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/028-keep-status-leading-column/`](../../../../.specify/bugs/028-keep-status-leading-column)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #29 and #61 and PR #39, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #39](../../github/2026/10/pull-039.md).

## Why

See `## Problem` and `## Change` in [PR #39](../../github/2026/10/pull-039.md).

## Options dropped

Fixing the diff stat's first line, which also loses its leading space, was turned down, because the issue says not to change the other sections. (Source: `## Review rounds` in [PR #39](../../github/2026/10/pull-039.md).) For #29, the owner chose option 1: keep `core.quotePath=false` and record the risk. The options not taken were `-z` name lists and escaping hidden characters; the issue notes that the `-z` option does not keep the characters out. (Source: `## Problem` in [PR #39](../../github/2026/10/pull-039.md); [issue #29](../../github/2026/10/issue-029.md).)

## What was checked

See `## Testing` in [PR #39](../../github/2026/10/pull-039.md).

## Review result

See `## Review rounds` in [PR #39](../../github/2026/10/pull-039.md).

## Left open

In a large branch review, `withReviewPatches` still trims the content, so the last changed file name loses white space at its end. The fix was outside this ticket's files, so it became #40, and the README names the exception. (Source: `## Review rounds` in [PR #39](../../github/2026/10/pull-039.md); `## Follow-ups` in [fix.md](../../../../.specify/bugs/028-keep-status-leading-column/fix.md).) The diff stat's first line still loses its leading space, and an untracked file's content is still trimmed; #61 was opened for these later. (Source: [fix.md](../../../../.specify/bugs/028-keep-status-leading-column/fix.md); [issue #61](../../github/2026/10/issue-061.md).)
