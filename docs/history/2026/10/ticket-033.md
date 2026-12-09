# #33 Create the state lock with its owner already written

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#33](../../github/2026/10/issue-033.md), label `bug`
- PR: [#37](../../github/2026/10/pull-037.md), merged 2026-10-12
- Commit on `main`: `a1db4229f4824811cba8f7b0d8a9fd8439917d0b`
- State: released as v1.0.2 ([release](../../github/2026/10/release-v1.0.2.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/033-state-lock-owner-written/`](../../../../.specify/bugs/033-state-lock-owner-written)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #33 and PR #37, the bug folder `.specify/bugs/033-state-lock-owner-written/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #37](../../github/2026/10/pull-037.md).

## Why

See `## Problem` and `## Change` in [PR #37](../../github/2026/10/pull-037.md).

## Options dropped

The assessment had one temporary owner file per lock attempt. The code review before commit changed this to one owner file per lock, written once, with only the link retried. (Source: "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/033-state-lock-owner-written/fix.md).) Also rejected in that review: a worry about hard links on FAT or SMB, because the issue chose `linkSync` and the data folder is in the user's home; an fsync, because the module fsyncs no file; and a shared helper for the temporary name, because two one-line uses do not need it. (Source: `## Review rounds` in [PR #37](../../github/2026/10/pull-037.md).)

## What was checked

See `## Testing` in [PR #37](../../github/2026/10/pull-037.md).

## Review result

See `## Review rounds` in [PR #37](../../github/2026/10/pull-037.md).

## Left open

The tests check the order of the file calls. A process killed at the exact moment was not reproduced, so the verification result is `partial`. (Source: "Summary" and "Residual Risks" in [test.md](../../../../.specify/bugs/033-state-lock-owner-written/test.md).) The fix notes list no follow-up. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/033-state-lock-owner-written/fix.md).)
