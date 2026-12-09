# #149 Read no untracked file that git reaches only through a link

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#149](../../github/2026/10/issue-149.md), label `bug`
- PR: [#154](../../github/2026/10/pull-154.md), merged 2026-10-28
- Commit on `main`: `18421a3dc7a75a2dfbe3a7eb3dc6966bd56c3c61`
- State: released as v1.0.25 ([release](../../github/2026/10/release-v1.0.25.md), [release run](release-run-v1.0.25.md))
- Planning notes: [`.specify/bugs/149-skip-files-through-links/`](../../../../.specify/bugs/149-skip-files-through-links)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #149, PR #154 and issue #153, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #154](../../github/2026/10/pull-154.md).

## Why

See `## Problem` and `## Change` in [PR #154](../../github/2026/10/pull-154.md).

## Options dropped

See `## Plan comparison` in [PR #154](../../github/2026/10/pull-154.md).

## What was checked

See `## Testing` in [PR #154](../../github/2026/10/pull-154.md).

## Review result

See `## Review rounds` in [PR #154](../../github/2026/10/pull-154.md).

## Left open

The README states two limits that the plugin cannot remove: git still walks into a junction (slow for a big folder), and Copilot's own `view` tool can open a file through a link. (Source: `## Change` in [PR #154](../../github/2026/10/pull-154.md).) A junction made between the `ls-files` and `status` calls can reach Git Status unfiltered; `fix.md` records this window. (Source: `## Review rounds` in [PR #154](../../github/2026/10/pull-154.md).) Copilot's `view` tool also opens `.git/config` with no link at all; that gap is older than this ticket and became [issue #153](../../github/2026/10/issue-153.md). (Source: `## Change` in [PR #154](../../github/2026/10/pull-154.md); "Follow-ups" in [fix.md](../../../../.specify/bugs/149-skip-files-through-links/fix.md).)
