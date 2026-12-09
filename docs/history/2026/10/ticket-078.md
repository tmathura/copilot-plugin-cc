# #78 Read the review verdict when Copilot writes text before the JSON

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#78](../../github/2026/10/issue-078.md), label `bug`
- PR: [#102](../../github/2026/10/pull-102.md), merged 2026-10-20
- Commit on `main`: `24510281d4c8faee74b0d1215d90d9de3401fa00`
- State: released as v1.0.16 ([release](../../github/2026/10/release-v1.0.16.md), [release run](release-run-v1.0.16.md))
- Planning notes: [`.specify/bugs/078-read-verdict-text-before-json/`](../../../../.specify/bugs/078-read-verdict-text-before-json)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #78 and #103 and PR #102, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #102](../../github/2026/10/pull-102.md).

## Why

See `## Problem` and `## Change` in [PR #102](../../github/2026/10/pull-102.md).

## Options dropped

See `## Plan comparison` in [PR #102](../../github/2026/10/pull-102.md).

## What was checked

See `## Testing` in [PR #102](../../github/2026/10/pull-102.md).

## Review result

See `## Review rounds` in [PR #102](../../github/2026/10/pull-102.md).

## Left open

`~~~` fences, fences of four or more backticks, a fence on one line, and words or a space around the language word stay out of scope, as before. (Source: `## Change` in [PR #102](../../github/2026/10/pull-102.md).) An answer with a verdict block and a code-sample block still fails, on purpose, because the issue wants exactly one block. (Source: "Risks & Considerations" in [assessment.md](../../../../.specify/bugs/078-read-verdict-text-before-json/assessment.md).) The fix was checked with the fake Copilot CLI only; the release run checks a live answer. (Source: [test.md](../../../../.specify/bugs/078-read-verdict-text-before-json/test.md).) Later issue #103 records a Windows CI failure of a SessionEnd test on PR #102, which that PR did not cause. (Source: `## Problem` in [issue #103](../../github/2026/10/issue-103.md).)
