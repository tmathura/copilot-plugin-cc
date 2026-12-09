# #10 Add /copilot:rescue and the background job commands

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#10](../../github/2026/10/issue-010.md), label `enhancement`
- PR: [#21](../../github/2026/10/pull-021.md), merged 2026-10-09
- Commit on `main`: `cf0edda88bbd2a77f45c8dc15f956c5c1cc3c980`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #10, #18 and #22 and PR #21. The session transcripts were not read.

## What changed

See `## Change` in [PR #21](../../github/2026/10/pull-021.md).

## Why

See `## Problem` and `## Change` in [PR #21](../../github/2026/10/pull-021.md).

## Options dropped

Rejected in review: a pid-reuse check when a stale job is cancelled (upstream behaviour, and no portable way to check that a pid is the same process), and keeping a Copilot pid after the state save itself failed (there is nowhere to keep it; the error now names the pid). (Source: `## Review rounds` in [PR #21](../../github/2026/10/pull-021.md).)

## What was checked

See `## Testing` in [PR #21](../../github/2026/10/pull-021.md).

## Review result

See `## Review rounds` in [PR #21](../../github/2026/10/pull-021.md).

## Left open

A worker whose final status save fails has no test of its own. (Source: `## Testing` in [PR #21](../../github/2026/10/pull-021.md).) `/copilot:result` with the id of an active job was left to #18. (Source: `## Review rounds` in [PR #21](../../github/2026/10/pull-021.md); [issue #18](../../github/2026/10/issue-018.md).) The Copilot review of this PR found that the `/copilot:setup` guidance in rescue could never show. It was left for its own ticket, #22, because it changes upstream behaviour. (Source: [issue #22](../../github/2026/10/issue-022.md).)
