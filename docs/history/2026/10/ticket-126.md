# #126 Create the state folder with mode 0700 under CLAUDE_PLUGIN_DATA too

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#126](../../github/2026/10/issue-126.md), label `bug`
- PR: [#150](../../github/2026/10/pull-150.md), merged 2026-10-27
- Commit on `main`: `31863a91c0dd5d52ae6443a1075a79cce44bc02d`
- State: merged with version 1.0.23, not released ([release run](release-run-v1.0.23.md))
- Planning notes: [`.specify/bugs/126-state-folder-owner-only/`](../../../../.specify/bugs/126-state-folder-owner-only)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #126, PR #150 and PR #152, the release run entry of v1.0.23, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #150](../../github/2026/10/pull-150.md).

## Why

See `## Problem` and `## Change` in [PR #150](../../github/2026/10/pull-150.md).

## Options dropped

See `## Plan comparison` in [PR #150](../../github/2026/10/pull-150.md).

## What was checked

See `## Testing` in [PR #150](../../github/2026/10/pull-150.md).

## Review result

See `## Review rounds` in [PR #150](../../github/2026/10/pull-150.md).

## Left open

Not changed: the data folder itself, an existing `state/` folder, and the lock owner files. An `lstat` then `chmod` can follow a link swapped in between; this race is an accepted limit in the assessment. (Source: `## Change` and `## Review rounds` in [PR #150](../../github/2026/10/pull-150.md).) The release run of v1.0.23 failed at step 4: a task prompt with double quotes gave a session name that Copilot CLI refuses. So v1.0.23 was not published, and the fix came in [#151](ticket-151.md). (Source: [release run](release-run-v1.0.23.md); `## Change` in [PR #152](../../github/2026/10/pull-152.md).)
