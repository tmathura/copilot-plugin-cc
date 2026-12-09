# #68 Move the manual release run to after the merge

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#68](../../github/2026/10/issue-068.md), label `documentation`
- PR: [#70](../../github/2026/10/pull-070.md), merged 2026-10-13
- Commit on `main`: `abd484c1aec81aeb9714c63fda685d2984514964`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #68 and PR #70. The session transcripts were not read.

## What changed

See `## Change` in [PR #70](../../github/2026/10/pull-070.md).

## Why

See `## Problem` and `## Change` in [PR #70](../../github/2026/10/pull-070.md).

## Options dropped

Copilot asked for a revert, a warning to users or a hold on other tickets after a failed manual run. This was not taken, because the issue sets the failure rule: a new ticket and a new patch release. (Source: `## Review rounds` in [PR #70](../../github/2026/10/pull-070.md).) Copilot also asked that `bump-version` check that the next version is higher. This was not taken, because the failed version stays in the manifests on `main`, so the next bump starts from it. (Source: `## Review rounds` in [PR #70](../../github/2026/10/pull-070.md).)

## What was checked

See `## Testing` in [PR #70](../../github/2026/10/pull-070.md).

## Review result

See `## Review rounds` in [PR #70](../../github/2026/10/pull-070.md).

## Left open

The `workflow-start` Step 9 release question and `REFERENCE.md` "Publishing" did not yet name the manual run. This PR left that change to #69, which already asked for it. (Source: `## Change` ("Not in scope"), `## Review rounds` and the reply in the review thread in [PR #70](../../github/2026/10/pull-070.md).)
