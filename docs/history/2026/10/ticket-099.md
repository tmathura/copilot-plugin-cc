# #99 Leave no timer process running after a background call ends

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#99](../../github/2026/10/issue-099.md), label `enhancement`
- PR: [#100](../../github/2026/10/pull-100.md), merged 2026-10-20
- Commit on `main`: `60f6f3f7f58e789a48f6ab2250f9405237fce35d`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #99](../../github/2026/10/issue-099.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #99 and PR #100. The session transcripts were not read.

## What changed

See `## Change` in [PR #100](../../github/2026/10/pull-100.md).

## Why

See `## Problem` and `## Change` in [PR #100](../../github/2026/10/pull-100.md).

## Options dropped

See `## Plan comparison` in [PR #100](../../github/2026/10/pull-100.md).

## What was checked

See `## Testing` in [PR #100](../../github/2026/10/pull-100.md).

## Review result

See `## Review rounds` in [PR #100](../../github/2026/10/pull-100.md).

## Left open

`exec` does not end the processes that the program starts, so the "possible leftover process" rules still apply to those. (Source: `## Change` in [PR #100](../../github/2026/10/pull-100.md).)
