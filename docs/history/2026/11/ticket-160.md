# #160 Accept the release run table on the PR when the local record is missing

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#160](../../github/2026/11/issue-160.md), label `enhancement`
- PR: [#161](../../github/2026/11/pull-161.md), merged 2026-11-14
- Commit on `main`: `e00ab3a2df705f29fed56b1d3cf84b2b328bd049`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #160](../../github/2026/11/issue-160.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #160 and PR #161. The session transcripts were not read.

## What changed

See `## Change` in [PR #161](../../github/2026/11/pull-161.md).

## Why

See `## Problem` and `## Change` in [PR #161](../../github/2026/11/pull-161.md).

## Options dropped

See `## Plan comparison` in [PR #161](../../github/2026/11/pull-161.md).

## What was checked

See `## Testing` in [PR #161](../../github/2026/11/pull-161.md).

## Review result

See `## Review rounds` in [PR #161](../../github/2026/11/pull-161.md).

## Left open

Not covered: two machines that start a release run for the same version at the same time. Not run: a full `workflow-auto` start on a second machine. (Source: `## Change` and `## Testing` in [PR #161](../../github/2026/11/pull-161.md).) A no-paths `waits` record of version 1.0.12 or lower still cannot finish without the owner, as on `main`. (Source: `## Review rounds` in [PR #161](../../github/2026/11/pull-161.md).)
