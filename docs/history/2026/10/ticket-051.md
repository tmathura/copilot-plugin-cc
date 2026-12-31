# #51 Upgrade Spec Kit to the v1.1.3 release

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#51](../../github/2026/10/issue-051.md), label `enhancement`
- PR: [#52](../../github/2026/10/pull-052.md), merged 2026-10-13
- Commit on `main`: `b86c089f5e5de6277fb6768bb642801cc083e6d3`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #51 and PR #52. The session transcripts were not read.
- Searched again: 2026-12-31 (#163). The memory files and the prompt history of the first PC were searched too. They do not give the missing fact, and the transcripts of that time are gone.

## What changed

See `## Change` in [PR #52](../../github/2026/10/pull-052.md).

## Why

See `## Problem` and `## Change` in [PR #52](../../github/2026/10/pull-052.md).

## Options dropped

Installing Spec Kit from the main branch was dropped: a build from main is unreleased work, and its version ends in `.dev0`. (Source: `## Problem` in [PR #52](../../github/2026/10/pull-052.md).) Upgrades use `uv tool install --force` with the new tag, not `uv tool upgrade`, because `uv tool upgrade` does not move a pinned tag. (Source: `## Change` in [PR #52](../../github/2026/10/pull-052.md).)

## What was checked

See `## Testing` in [PR #52](../../github/2026/10/pull-052.md).

## Review result

See `## Review rounds` in [PR #52](../../github/2026/10/pull-052.md).

## Left open

not recorded
