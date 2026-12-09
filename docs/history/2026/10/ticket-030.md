# #30 Skip headings and label lines when picking a job summary

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#30](../../github/2026/10/issue-030.md), label `bug`
- PR: [#48](../../github/2026/10/pull-048.md), merged 2026-10-12
- Commit on `main`: `7b12f5378b5110029138bdf1991ecf35744c763e`
- State: released as v1.0.10 ([release](../../github/2026/10/release-v1.0.10.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/030-skip-headings-job-summary/`](../../../../.specify/bugs/030-skip-headings-job-summary)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #30 and PR #48, the bug folder `.specify/bugs/030-skip-headings-job-summary/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #48](../../github/2026/10/pull-048.md).

## Why

See `## Problem` and `## Change` in [PR #48](../../github/2026/10/pull-048.md).

## Options dropped

Setext headings are not skipped, because the issue defines a heading as `#` to `######`. Removing all markers was also rejected, because it would keep `## Review` as "Review". (Source: `## Review rounds` in [PR #48](../../github/2026/10/pull-048.md).) CodeRabbit's idea to skip all text inside a code fence was rejected: Copilot often wraps its whole answer in one fence, and then the first line inside it is the summary. (Source: the CodeRabbit review thread in [PR #48](../../github/2026/10/pull-048.md); "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/030-skip-headings-job-summary/fix.md).)

## What was checked

See `## Testing` in [PR #48](../../github/2026/10/pull-048.md).

## Review result

See `## Review rounds` in [PR #48](../../github/2026/10/pull-048.md).

## Left open

Copilot's output format changes from run to run, so a new kind of opening line could still become a summary. (Source: "Residual Risks" in [test.md](../../../../.specify/bugs/030-skip-headings-job-summary/test.md).) The fix notes list no follow-up. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/030-skip-headings-job-summary/fix.md).)
