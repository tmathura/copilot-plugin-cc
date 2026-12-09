# #93 Escape backslashes in status table cells

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#93](../../github/2026/10/issue-093.md), label `bug`
- PR: [#104](../../github/2026/10/pull-104.md), merged 2026-10-20
- Commit on `main`: `829d37fec00fef39df98ba9dd4049ccca7885e24`
- State: released as v1.0.17 ([release](../../github/2026/10/release-v1.0.17.md), [release run](release-run-v1.0.17.md))
- Planning notes: [`.specify/bugs/093-escape-backslashes-status-table/`](../../../../.specify/bugs/093-escape-backslashes-status-table)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #93 and PR #104, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #104](../../github/2026/10/pull-104.md).

## Why

See `## Problem` and `## Change` in [PR #104](../../github/2026/10/pull-104.md).

## Options dropped

See `## Plan comparison` in [PR #104](../../github/2026/10/pull-104.md).

## What was checked

See `## Testing` in [PR #104](../../github/2026/10/pull-104.md).

## Review result

See `## Review rounds` in [PR #104](../../github/2026/10/pull-104.md).

## Left open

A known cost: on GitHub, a `\|` inside a code span in a cell shows one extra backslash. (Source: `## Change` in [PR #104](../../github/2026/10/pull-104.md); [test.md](../../../../.specify/bugs/093-escape-backslashes-status-table/test.md).) A lone CR, HTML in a cell and a backslash before punctuation behave as on `main` and were left outside the issue. (Source: `## Review rounds` in [PR #104](../../github/2026/10/pull-104.md).) A step after the merge was to check that CodeQL alert #1 is closed; no source in the repo records the result. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/093-escape-backslashes-status-table/fix.md); `## Testing` in [PR #104](../../github/2026/10/pull-104.md).) The defect was reported upstream as openai/codex-plugin-cc#823. (Source: the comment on [issue #93](../../github/2026/10/issue-093.md).)
