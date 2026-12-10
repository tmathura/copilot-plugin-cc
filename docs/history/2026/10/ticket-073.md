# #73 Rename the workflow-start skill to workflow-manual

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#73](../../github/2026/10/issue-073.md), label `enhancement`
- PR: [#74](../../github/2026/10/pull-074.md), merged 2026-10-14
- Commit on `main`: `bc4f1efbde9326c80714f1d1d46b6f607e5766dc`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #73 and PR #74. The session transcripts were not read.

## What changed

See `## Change` in [PR #74](../../github/2026/10/pull-074.md).

## Why

See `## Problem` and `## Change` in [PR #74](../../github/2026/10/pull-074.md).

## Options dropped

Split the rename into 2 tickets: (1) rename the skill and fix the references in the other workflow skills (5 files), (2) fix `docs/development.md` (1 file). The hold comment recommended one ticket, because a rename cannot be split cleanly, and the owner chose one ticket with all 6 files. (Source: the `workflow-auto: waits for the owner` and `workflow-auto: resumed` comments of 2026-10-14 in the [raw copy of issue #73](../../github/2026/10/issue-073.md).)

## What was checked

See `## Testing` in [PR #74](../../github/2026/10/pull-074.md).

## Review result

See `## Review rounds` in [PR #74](../../github/2026/10/pull-074.md).

## Left open

The local `npm test` run had one failure, the Windows timing test at `tests/runtime.test.mjs:2059`. This PR did not touch it and left its fix to #72. (Source: `## Testing` and the owner's comment on the CodeRabbit finding in [PR #74](../../github/2026/10/pull-074.md).)
