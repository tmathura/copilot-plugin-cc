# #17 Keep equals signs in long option values

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#17](../../github/2026/10/issue-017.md), label `bug`
- PR: [#38](../../github/2026/10/pull-038.md), merged 2026-10-12
- Commit on `main`: `19fbe3fdfd156943e0c01f686d7cb8bb237b0b26`
- State: released as v1.0.3 ([release](../../github/2026/10/release-v1.0.3.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/017-keep-equals-option-values/`](../../../../.specify/bugs/017-keep-equals-option-values)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #17 and PR #38, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #38](../../github/2026/10/pull-038.md).

## Why

See `## Problem` and `## Change` in [PR #38](../../github/2026/10/pull-038.md).

## Options dropped

The code review asked to change how `--wait=0` (it counts as true) and `-C=dir` are read. They were kept, because they are older upstream behaviour that the issue says not to change. (Source: `## Review rounds` in [PR #38](../../github/2026/10/pull-038.md).)

## What was checked

See `## Testing` in [PR #38](../../github/2026/10/pull-038.md).

## Review result

See `## Review rounds` in [PR #38](../../github/2026/10/pull-038.md).

## Left open

The bug notes list no follow-up. (Source: `## Follow-ups` in [fix.md](../../../../.specify/bugs/017-keep-equals-option-values/fix.md).)
