# #69 Add a workflow-auto skill that fixes and releases tickets without stopping

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#69](../../github/2026/10/issue-069.md), label `enhancement`
- PR: [#71](../../github/2026/10/pull-071.md), merged 2026-10-14
- Commit on `main`: `c027134912af9ebe41bd976a4fc07cc15b75e978`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #69 and #72 and PR #71. The session transcripts were not read.

## What changed

See `## Change` in [PR #71](../../github/2026/10/pull-071.md).

## Why

See `## Problem` and `## Change` in [PR #71](../../github/2026/10/pull-071.md).

## Options dropped

CodeRabbit asked to run `gh pr ready` before the `resumed` comment. This was not taken: with the order used, a failed ready leaves a draft that the owner holds, which is safe. (Source: `## Review rounds` in [PR #71](../../github/2026/10/pull-071.md).) Reading Claude Code's data folder for an inline plugin was rejected, because its location is not documented. (Source: `## Review rounds` in [PR #71](../../github/2026/10/pull-071.md).) CodeRabbit asked to ask the owner before the release run at the start. This was not taken, because that run publishes nothing, and `--ask-merge` asks before a release. (Source: `## Review rounds` in [PR #71](../../github/2026/10/pull-071.md).)

## What was checked

See `## Testing` in [PR #71](../../github/2026/10/pull-071.md).

## Review result

See `## Review rounds` in [PR #71](../../github/2026/10/pull-071.md).

## Left open

The acceptance test runs of `/workflow-auto <n>` on a small docs ticket and with `--ask-merge` did not run before the merge. They need a second Claude with blanket permissions that merges another PR, so they were left as the first use after the merge. (Source: `## Testing` and the owner's comment of 2026-10-14T07:38 in [PR #71](../../github/2026/10/pull-071.md).) Two timing tests failed now and then on Windows during this work; a ticket for them was to follow after the merge. That ticket is #72. (Source: `## Testing` in [PR #71](../../github/2026/10/pull-071.md); `## Problem` in [issue #72](../../github/2026/10/issue-072.md).)
