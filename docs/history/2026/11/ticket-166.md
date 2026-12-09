# #166 Add the after-compaction hook and the 400k compaction window to the shared settings

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#166](../../github/2026/11/issue-166.md), label `enhancement`
- PR: [#170](../../github/2026/11/pull-170.md), merged 2026-11-18
- Commit on `main`: `a68e070d60a92204ca783af27de7cd97913a6adf`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #166](../../github/2026/11/issue-166.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #166 and PR #170. The session transcripts were not read.

## What changed

See `## Change` in [PR #170](../../github/2026/11/pull-170.md).

## Why

See `## Problem` and `## Change` in [PR #170](../../github/2026/11/pull-170.md).

## Options dropped

See `## Plan comparison` in [PR #170](../../github/2026/11/pull-170.md).

## What was checked

See `## Testing` in [PR #170](../../github/2026/11/pull-170.md).

## Review result

See `## Review rounds` in [PR #170](../../github/2026/11/pull-170.md).

## Left open

Not done: a real `/compact` in a live session, because the run that made the change cannot compact a second session. (Source: `## Testing` in [PR #170](../../github/2026/11/pull-170.md).) The hook named `REFERENCE.md` only, because the split of #167 had not landed. A ticket worktree made before this PR has no `.claude/settings.json`, and a change to the Resume steps for it was left outside the issue; if automated `/speckit-bug-test` refuses an existing `test.md`, that needs its own ticket. (Source: `## Change` and `## Review rounds` in [PR #170](../../github/2026/11/pull-170.md).)
