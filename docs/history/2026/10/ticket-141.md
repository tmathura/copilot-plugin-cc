# #141 Read the workflow rules again after a summary and fail loudly on a malformed rejected entry

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#141](../../github/2026/10/issue-141.md), label `enhancement`
- PR: [#142](../../github/2026/10/pull-142.md), merged 2026-10-26
- Commit on `main`: `9279e55dd4991696cdf5589e6ac1ccd60d6b83fe`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #141](../../github/2026/10/issue-141.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #141, PR #142, issue #140 and issue #103. The session transcripts were not read.

## What changed

See `## Change` in [PR #142](../../github/2026/10/pull-142.md).

## Why

See `## Problem` and `## Change` in [PR #142](../../github/2026/10/pull-142.md).

## Options dropped

See `## Plan comparison` in [PR #142](../../github/2026/10/pull-142.md).

## What was checked

See `## Testing` in [PR #142](../../github/2026/10/pull-142.md).

## Review result

See `## Review rounds` in [PR #142](../../github/2026/10/pull-142.md).

## Left open

A `Rejected:` line at column 0 is still skipped with no error, because the issue limits the check to lines not at column 0; a test pins it. The `maxBuffer` and `log.showSignature` settings have no test, because a test cannot make a signing key on every OS. (Source: `## Change` and `## Testing` in [PR #142](../../github/2026/10/pull-142.md).) A CodeRabbit rate-limit case seen on PR #142 was added to the scope of [issue #140](../../github/2026/10/issue-140.md). (Source: the scope line of 2026-10-26 in [issue #140](../../github/2026/10/issue-140.md).) The CI run on `main` for the merge commit failed once in a SessionEnd test that this PR did not change; [issue #103](../../github/2026/10/issue-103.md) records it. (Source: [issue #103](../../github/2026/10/issue-103.md).)
