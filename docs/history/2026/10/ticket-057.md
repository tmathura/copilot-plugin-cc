# #57 Move the cpcc-workflow skills into the repo

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#57](../../github/2026/10/issue-057.md), label `enhancement`
- PR: [#58](../../github/2026/10/pull-058.md), merged 2026-10-13
- Commit on `main`: `980356aa98fa84f66d897930bd60bcff23050c9e`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #57 and PR #58. The session transcripts were not read.

## What changed

See `## Change` in [PR #58](../../github/2026/10/pull-058.md).

## Why

See `## Problem` and `## Change` in [PR #58](../../github/2026/10/pull-058.md).

## Options dropped

"Merge anyway" was removed: a PR is ready only when every finding is fixed or rejected with its reason. (Source: `## Change` in [PR #58](../../github/2026/10/pull-058.md).) Rejected in review: a fake `gh` in the tests, because it needs a shell shim on Windows, and `claude plugin list` in place of `ls`, because the skills run in bash. (Source: `## Review rounds` in [PR #58](../../github/2026/10/pull-058.md).)

## What was checked

See `## Testing` in [PR #58](../../github/2026/10/pull-058.md).

## Review result

See `## Review rounds` in [PR #58](../../github/2026/10/pull-058.md).

## Left open

The PR lists eight items of older behaviour that the move did not change, left for follow-up tickets. Examples: the PR review reads have no pagination, the CodeRabbit "done" test can accept an older success status, and dropping a pushed but unmerged ticket uses `git branch -D`. (Source: `## Change` in [PR #58](../../github/2026/10/pull-058.md); `## Solution requirements` in [issue #57](../../github/2026/10/issue-057.md).)
