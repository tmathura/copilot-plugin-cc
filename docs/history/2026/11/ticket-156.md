# #156 Copy the logged-in accounts into the plugin's Copilot folder so setup finds a keyring login

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#156](../../github/2026/11/issue-156.md), label `bug`
- PR: [#157](../../github/2026/11/pull-157.md), merged 2026-11-09
- Commit on `main`: `23adb5b5866d206cad037826c080a697a08070f4`
- State: released as v1.0.26 ([release](../../github/2026/11/release-v1.0.26.md), [release run](release-run-v1.0.26.md))
- Planning notes: [`.specify/bugs/156-copy-logged-in-accounts/`](../../../../.specify/bugs/156-copy-logged-in-accounts)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #156, PR #157 and issue #137, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #157](../../github/2026/11/pull-157.md).

## Why

See `## Problem` and `## Change` in [PR #157](../../github/2026/11/pull-157.md).

## Options dropped

See `## Plan comparison` in [PR #157](../../github/2026/11/pull-157.md).

## What was checked

See `## Testing` in [PR #157](../../github/2026/11/pull-157.md).

## Review result

See `## Review rounds` in [PR #157](../../github/2026/11/pull-157.md).

## Left open

The bug test result is `partial`: the Linux keyring reproduction needs the reporter's Linux system and was not run, and the owner can check there that setup reports ready. (Source: `## Testing` in [PR #157](../../github/2026/11/pull-157.md); "Follow-ups" in [fix.md](../../../../.specify/bugs/156-copy-logged-in-accounts/fix.md).) The two copied keys are not in the Copilot docs, and a race with a Copilot process that writes the plugin's file is an accepted risk. (Source: `## Change` and `## Review rounds` in [PR #157](../../github/2026/11/pull-157.md).) A drift of the review page's snapshot, found while reviewing this PR, was added to [issue #137](../../github/2026/10/issue-137.md). (Source: the comment of 2026-11-09 in [issue #137](../../github/2026/10/issue-137.md).)
