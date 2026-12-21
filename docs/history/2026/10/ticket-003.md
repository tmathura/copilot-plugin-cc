# #3 Ratify the constitution and add lean project docs

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#3](../../github/2026/10/issue-003.md), label `documentation`
- PR: [#4](../../github/2026/10/pull-004.md), merged 2026-10-08
- Commit on `main`: `7c6785542a5e2f80dded3a7ea4e4aed9d651a973`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #3 and PR #4. The session transcripts were not read.

## What changed

See `## Change` in [PR #4](../../github/2026/10/pull-004.md).

## Why

See `## Problem` and `## Change` in [PR #4](../../github/2026/10/pull-004.md).

## Options dropped

Node.js 18.18 was not kept as the lowest version. The docs ask for Node 22, because the Copilot CLI needs it. A retry limit for the review gate was not added, because upstream has none; the code review before the commit removed such a rule. (Source: `## Change` and `## Review rounds` in [PR #4](../../github/2026/10/pull-004.md).)

## What was checked

See `## Testing` in [PR #4](../../github/2026/10/pull-004.md).

## Review result

See `## Review rounds` in [PR #4](../../github/2026/10/pull-004.md).

## Left open

The architecture, design decision, configuration and operations docs were left for the port ticket. (Source: `## Solution requirements` in [issue #3](../../github/2026/10/issue-003.md).) The choice of the Copilot controls that keep a review read-only was left to the transport spec. (Source: `## Change` in [PR #4](../../github/2026/10/pull-004.md).) The repo had no CI yet. (Source: `## Testing` in [PR #4](../../github/2026/10/pull-004.md).)
