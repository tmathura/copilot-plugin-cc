# #34 Get a verdict when a Copilot review ends without valid JSON

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#34](../../github/2026/10/issue-034.md), label `bug`
- PR: [#42](../../github/2026/10/pull-042.md), merged 2026-10-12
- Commit on `main`: `c2552e6d91016204d4927add83d1b665ca63456f`
- State: released as v1.0.6 ([release](../../github/2026/10/release-v1.0.6.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/034-verdict-without-valid-json/`](../../../../.specify/bugs/034-verdict-without-valid-json)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #34 and #159 and PRs #42 and #62, the bug folder `.specify/bugs/034-verdict-without-valid-json/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #42](../../github/2026/10/pull-042.md).

## Why

See `## Problem` and `## Change` in [PR #42](../../github/2026/10/pull-042.md).

## Options dropped

The issue's second fix, to ask the same Copilot session again for only the JSON, was not used: the prompt change alone removed the failures in the runs of 2026-10-12. (Source: the comment of 2026-10-12 in [issue #34](../../github/2026/10/issue-034.md); "Deviations from Assessment" in [fix.md](../../../../.specify/bugs/034-verdict-without-valid-json/fix.md).) Applying the last-turn rule to `/copilot:review`, tasks and the review gate was rejected: it is outside this ticket, and in 28 real job logs every JSON answer was in Copilot's last turn. (Source: `## Change` and `## Review rounds` in [PR #42](../../github/2026/10/pull-042.md).)

## What was checked

See `## Testing` in [PR #42](../../github/2026/10/pull-042.md).

## Review result

See `## Review rounds` in [PR #42](../../github/2026/10/pull-042.md).

## Left open

Copilot can still call a tool or end without an answer; the review then fails with a clear error, not a verdict. (Source: "Residual Risks" in [test.md](../../../../.specify/bugs/034-verdict-without-valid-json/test.md).) Real Copilot reviews with the merged prompt were not run in the later check, so its result is `partial`. (Source: `## Change` in [PR #62](../../github/2026/10/pull-062.md).) Issue #159 takes up a last turn with no answer: since #34 the plugin reports it clearly, but the caller must run the review again by hand. (Source: `## Problem` in [issue #159](../../github/2026/11/issue-159.md).)
