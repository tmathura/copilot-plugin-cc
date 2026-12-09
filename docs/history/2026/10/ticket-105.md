# #105 Add the spec review page to the ticket workflow

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#105](../../github/2026/10/issue-105.md), label `enhancement`
- PR: [#106](../../github/2026/10/pull-106.md), merged 2026-10-21
- Commit on `main`: `960d3c10a76ac35e48215399217da2a3f31db17a`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #105](../../github/2026/10/issue-105.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #105, #107, #108 and #137 and PR #106. The session transcripts were not read.

## What changed

See `## Change` in [PR #106](../../github/2026/10/pull-106.md).

## Why

See `## Problem` and `## Change` in [PR #106](../../github/2026/10/pull-106.md).

## Options dropped

See `## Plan comparison` in [PR #106](../../github/2026/10/pull-106.md).

## What was checked

See `## Testing` in [PR #106](../../github/2026/10/pull-106.md).

## Review result

See `## Review rounds` in [PR #106](../../github/2026/10/pull-106.md).

## Left open

Found along the way: the companion's prompt-mode reader splits a JSON line at a raw U+2028. This got its own ticket, #107. (Source: `## Review rounds` in [PR #106](../../github/2026/10/pull-106.md).) The skill was not run by hand on macOS or Linux; CI runs the build tests there. (Source: `## Testing` in [PR #106](../../github/2026/10/pull-106.md).) Later issue #108 says that Copilot's reviews of PR #106 read only part of its diff, and that the blind plan for #105 could not read the kit outside the repo. (Source: `## Problem` in [issue #108](../../github/2026/10/issue-108.md).) Later issue #137 asks the owner to decide whether a page with an empty snapshot counts as a previous page; a test from #105 says it does. (Source: `## Problem` in [issue #137](../../github/2026/10/issue-137.md).)
