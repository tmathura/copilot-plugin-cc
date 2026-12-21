# #140 Detect a dropped Copilot review request in the PR review loop

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#140](../../github/2026/10/issue-140.md), label `bug`
- PR: [#143](../../github/2026/10/pull-143.md), merged 2026-10-26
- Commit on `main`: `adfb5c28c69849b249a80e8ad945cf4a41d60b7e`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #140](../../github/2026/10/issue-140.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #140 and PR #143. The session transcripts were not read.

## What changed

See `## Change` in [PR #143](../../github/2026/10/pull-143.md).

## Why

See `## Problem` and `## Change` in [PR #143](../../github/2026/10/pull-143.md).

## Options dropped

See `## Plan comparison` in [PR #143](../../github/2026/10/pull-143.md).

## What was checked

See `## Testing` in [PR #143](../../github/2026/10/pull-143.md).

## Review result

See `## Review rounds` in [PR #143](../../github/2026/10/pull-143.md).

## Left open

Known limits, written in the script header: the 2-minute window starts at the local poll start, so a poll that starts late reports a drop 2 minutes after its own start; a late start of an earlier push's review can count as a start; a head whose first check suite comes after Copilot's start gives a false drop; and a re-trigger after exit 4 can itself be dropped. (Source: `## Change` in [PR #143](../../github/2026/10/pull-143.md).) The plan also wrote that a paused CodeRabbit that finishes between an exit-4 poll and the next is seen only after the timeout re-trigger. (Source: `## Plan comparison` in [PR #143](../../github/2026/10/pull-143.md).)
