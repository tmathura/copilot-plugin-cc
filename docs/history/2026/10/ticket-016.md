# #16 Decode quoted untracked file names in review context

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#16](../../github/2026/10/issue-016.md), label `bug`
- PR: [#27](../../github/2026/10/pull-027.md), merged 2026-10-11
- Commit on `main`: `ef019ebf5614b6fe8cd7a1e6392796b806edfda5`
- State: released as v1.0.1 ([release](../../github/2026/10/release-v1.0.1.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/016-quoted-untracked-file-names/`](../../../../.specify/bugs/016-quoted-untracked-file-names)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #16 and #29 and PR #27, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #27](../../github/2026/10/pull-027.md).

## Why

See `## Problem` and `## Change` in [PR #27](../../github/2026/10/pull-027.md).

## Options dropped

The issue asked for `-z` name lists for the staged, unstaged and branch lists. The fix used `-c core.quotePath=false` instead, because `-z` fixes only those lists, and the option also fixes the status and the patch headers in one place. (Source: `## Change` in [PR #27](../../github/2026/10/pull-027.md); `## Deviations from Assessment` in [fix.md](../../../../.specify/bugs/016-quoted-untracked-file-names/fix.md).) The code review's points on tab, quote and backslash names that stay quoted (by design) and on bidi characters shown raw (Copilot reads code points) were rejected. (Source: `## Review rounds` in [PR #27](../../github/2026/10/pull-027.md).)

## What was checked

See `## Testing` in [PR #27](../../github/2026/10/pull-027.md).

## Review result

See `## Review rounds` in [PR #27](../../github/2026/10/pull-027.md).

## Left open

Known limit: a name that is not valid UTF-8 shows U+FFFD in the status and patch headers. (Source: `## Change` in [PR #27](../../github/2026/10/pull-027.md); [fix.md](../../../../.specify/bugs/016-quoted-untracked-file-names/fix.md).) How names with hidden Unicode characters reach the prompt became #29. PR #39 closed it: keep the option and record the risk. (Source: `## Follow-ups` in [fix.md](../../../../.specify/bugs/016-quoted-untracked-file-names/fix.md); [issue #29](../../github/2026/10/issue-029.md).) The bug was reported upstream as openai/codex-plugin-cc#812. (Source: the last comment on [issue #16](../../github/2026/10/issue-016.md).)
