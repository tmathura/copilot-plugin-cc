# #59 Add Spec Kit bug notes for the bugs fixed before the bug extension

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#59](../../github/2026/10/issue-059.md), label `documentation`
- PR: [#62](../../github/2026/10/pull-062.md), merged 2026-10-13
- Commit on `main`: `890ca46dee7c58c608d203c2da3449bacdd03737`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #59 and PR #62. The session transcripts were not read.

## What changed

See `## Change` in [PR #62](../../github/2026/10/pull-062.md).

## Why

See `## Problem` and `## Change` in [PR #62](../../github/2026/10/pull-062.md).

## Options dropped

The bug skills were not run to write the notes: assess reads the current code, where each bug is already fixed, and fix and test run only for a ticket that used bug triage. So the files were written by hand in the skills' format. (Source: `## Solution requirements` in [issue #59](../../github/2026/10/issue-059.md); `## Change` in [PR #62](../../github/2026/10/pull-062.md).) Keeping the port spec at `001` was dropped by an owner decision: it became `005-copilot-plugin-port`, because #5 created it. (Source: `## Solution requirements` in [issue #59](../../github/2026/10/issue-059.md); round 8 in `## Review rounds` of [PR #62](../../github/2026/10/pull-062.md).)

## What was checked

See `## Testing` in [PR #62](../../github/2026/10/pull-062.md).

## Review result

See `## Review rounds` in [PR #62](../../github/2026/10/pull-062.md).

## Left open

Two new tickets came from this work: #60 (a new worktree has no `node_modules`, so `npm run build` fails) and #61 (an untracked file's content and the first line of the diff stat are still trimmed). Three of the twelve checks are `partial`: the live symptom of #22 was not run, no process was killed at that moment for #33, and real Copilot reviews with the merged prompt were not run for #34. (Source: `## Change` in [PR #62](../../github/2026/10/pull-062.md).)
