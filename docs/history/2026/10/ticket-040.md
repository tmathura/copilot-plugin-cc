# #40 Keep a trailing no-break space on the last file name of a large branch review

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#40](../../github/2026/10/issue-040.md), label `bug`
- PR: [#49](../../github/2026/10/pull-049.md), merged 2026-10-12
- Commit on `main`: `e7a6b8060fb6cdfc2a09f9f43c8aa493eeb489aa`
- State: released as v1.0.11 ([release](../../github/2026/10/release-v1.0.11.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/040-keep-trailing-nbsp-branch/`](../../../../.specify/bugs/040-keep-trailing-nbsp-branch)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #40 and #61 and PR #49, the bug folder `.specify/bugs/040-keep-trailing-nbsp-branch/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #49](../../github/2026/10/pull-049.md).

## Why

See `## Problem` and `## Change` in [PR #49](../../github/2026/10/pull-049.md).

## Options dropped

Relying on the single trailing new line that `formatSection` leaves was rejected: the explicit form does not depend on it. (Source: `## Review rounds` in [PR #49](../../github/2026/10/pull-049.md).)

## What was checked

See `## Testing` in [PR #49](../../github/2026/10/pull-049.md).

## Review result

See `## Review rounds` in [PR #49](../../github/2026/10/pull-049.md).

## Left open

An untracked file's content and the first line of the diff stat are still trimmed. The code review before commit turned these down as outside this ticket, and #61 was opened for them later, in #59. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/040-keep-trailing-nbsp-branch/fix.md); `## Problem` in [issue #61](../../github/2026/10/issue-061.md).)
