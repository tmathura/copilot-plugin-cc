# #63 Run CI on main after merge and require it before merge

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#63](../../github/2026/10/issue-063.md), label `enhancement`
- PR: [#79](../../github/2026/10/pull-079.md), merged 2026-10-14
- Commit on `main`: `8d592e0aee180c1d0daac10a6f20fb17681a5a0f`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #63 and PR #79. The session transcripts were not read.

## What changed

See `## Change` in [PR #79](../../github/2026/10/pull-079.md).

## Why

See `## Problem` and `## Change` in [PR #79](../../github/2026/10/pull-079.md).

## Options dropped

Renaming the workflow was optional in the issue and was not done: the file maps 1:1 to upstream in `UPSTREAM.md`, and the required checks match the job names. A cap on the update rounds was rejected, because it is a solo repo where `main` moves only by the owner's merges. (Source: `## Change` and `## Review rounds` in [PR #79](../../github/2026/10/pull-079.md).) When a slow machine failed a timing test, the run stopped with three options: end old processes, accept CI as the proof, or a ticket for the test. The owner instead merged `main`, where #75 and #77 had fixed the timing tests. (Source: the comments of 2026-10-14 in [issue #63](../../github/2026/10/issue-063.md).)

## What was checked

See `## Testing` in [PR #79](../../github/2026/10/pull-079.md).

## Review result

See `## Review rounds` in [PR #79](../../github/2026/10/pull-079.md).

## Left open

The approved plan left `UNKNOWN` merge-state handling in `workflow-manual` out of scope. (Source: the approved plan in the comment of 2026-10-14 in [issue #63](../../github/2026/10/issue-063.md).)
