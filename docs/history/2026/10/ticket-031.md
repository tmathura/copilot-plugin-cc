# #31 Fix the quickstart wording and record the 2026-10-11 manual run

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#31](../../github/2026/10/issue-031.md), label `documentation`
- PR: [#32](../../github/2026/10/pull-032.md), merged 2026-10-11
- Commit on `main`: `a43f41ea103be172cb2e5ca5b3351f1e0629aef6`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #31, #33 and #34 and PR #32, the port spec `.specify/specs/005-copilot-plugin-port/` (`tasks.md` T083). The session transcripts were not read.

## What changed

See `## Change` in [PR #32](../../github/2026/10/pull-032.md).

## Why

See `## Problem` and `## Change` in [PR #32](../../github/2026/10/pull-032.md).

## Options dropped

The contract line "Copilot CLI is not installed" in `contracts/copilot-cli-usage.md` was not changed: review and task runs throw that text, and it is still correct. (Source: `## Change` in [PR #32](../../github/2026/10/pull-032.md).)

## What was checked

See `## Testing` in [PR #32](../../github/2026/10/pull-032.md).

## Review result

See `## Review rounds` in [PR #32](../../github/2026/10/pull-032.md).

## Left open

T083 stays unticked: steps 2 and 3 of the manual run on macOS or Linux are still open. (Source: `## Change` in [PR #32](../../github/2026/10/pull-032.md); T083 in [tasks.md](../../../../.specify/specs/005-copilot-plugin-port/tasks.md).) Two later bug issues give runs of this PR as their evidence: #33 a failed macOS CI run of PR #32, and #34 two Copilot reviews of PR #32 that gave no verdict. (Source: `## Problem` in [issue #33](../../github/2026/10/issue-033.md) and [issue #34](../../github/2026/10/issue-034.md).)
