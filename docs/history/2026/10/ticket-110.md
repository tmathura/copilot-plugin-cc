# #110 Skip untracked files behind a directory junction on Windows

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#110](../../github/2026/10/issue-110.md), label `bug`
- PR: [#148](../../github/2026/10/pull-148.md), merged 2026-10-27
- Commit on `main`: `3f8360249cfe285b442faf052f6790fbe7aa6bbe`
- State: released as v1.0.22 ([release](../../github/2026/10/release-v1.0.22.md), [release run](release-run-v1.0.22.md))
- Planning notes: [`.specify/bugs/110-skip-files-behind-junction/`](../../../../.specify/bugs/110-skip-files-behind-junction)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #110, PR #148 and issue #149, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #148](../../github/2026/10/pull-148.md).

## Why

See `## Problem` and `## Change` in [PR #148](../../github/2026/10/pull-148.md).

## Options dropped

See `## Plan comparison` in [PR #148](../../github/2026/10/pull-148.md).

## What was checked

See `## Testing` in [PR #148](../../github/2026/10/pull-148.md).

## Review result

See `## Review rounds` in [PR #148](../../github/2026/10/pull-148.md).

## Left open

Code review found three related gaps outside the issue: the names of files behind an outside junction still reach the status and file lists, Copilot's own file tools can open such files in self-collect mode, and the text behind a junction to a git-ignored folder in the repo is still read. They were left for one new ticket after the merge, which is [issue #149](../../github/2026/10/issue-149.md). (Source: `## Review rounds` in [PR #148](../../github/2026/10/pull-148.md); `## Problem` in [issue #149](../../github/2026/10/issue-149.md).)
