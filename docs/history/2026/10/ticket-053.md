# #53 Add the Spec Kit bug extension for bug tickets

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#53](../../github/2026/10/issue-053.md), label `enhancement`
- PR: [#54](../../github/2026/10/pull-054.md), merged 2026-10-13
- Commit on `main`: `78fa63d9685f68c32a4224e72cb5a61b395a4b44`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #53 and PR #54. The session transcripts were not read.

## What changed

See `## Change` in [PR #54](../../github/2026/10/pull-054.md).

## Why

See `## Problem` and `## Change` in [PR #54](../../github/2026/10/pull-054.md).

## Options dropped

Editing Spec Kit's own files was rejected: the repo keeps them as shipped, so that upgrades stay clean. So the review points on URLs with credentials were met in `docs/development.md` instead, and the points on slug path traversal and a broken link were not changed in those files. (Source: the review threads and the owner's comments in [PR #54](../../github/2026/10/pull-054.md).) In the plan review, a docs note about hooks was rejected, because no hooks are registered. (Source: `## Review rounds` in [PR #54](../../github/2026/10/pull-054.md).)

## What was checked

See `## Testing` in [PR #54](../../github/2026/10/pull-054.md).

## Review result

See `## Review rounds` in [PR #54](../../github/2026/10/pull-054.md).

## Left open

The broken link in the bug extension's `README.md` stays; the PR says it is upstream's to fix. (Source: the review thread on `.specify/extensions/bug/README.md` in [PR #54](../../github/2026/10/pull-054.md).)
