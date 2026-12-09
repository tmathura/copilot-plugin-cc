# #117 Free a reclaim lock whose owner is dead

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#117](../../github/2026/10/issue-117.md), label `bug`
- PR: [#145](../../github/2026/10/pull-145.md), merged 2026-10-27
- Commit on `main`: `757e52bb3bcabed55e02aaf2c5c550d48dc1cacf`
- State: released as v1.0.20 ([release](../../github/2026/10/release-v1.0.20.md), [release run](release-run-v1.0.20.md))
- Planning notes: [`.specify/bugs/117-free-dead-reclaim-lock/`](../../../../.specify/bugs/117-free-dead-reclaim-lock)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #117, PR #145 and issue #114, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #145](../../github/2026/10/pull-145.md).

## Why

See `## Problem` and `## Change` in [PR #145](../../github/2026/10/pull-145.md).

## Options dropped

See `## Plan comparison` in [PR #145](../../github/2026/10/pull-145.md).

## What was checked

See `## Testing` in [PR #145](../../github/2026/10/pull-145.md).

## Review result

See `## Review rounds` in [PR #145](../../github/2026/10/pull-145.md).

## Left open

Known limit: a dead reclaim level whose pid the OS gives to a new process looks live, and blocks the freeing of the lock until that process ends. It is the same pid-only limit as every lock owner check, and [issue #114](../../github/2026/10/issue-114.md) now notes the lock owners. (Source: `## Change` in [PR #145](../../github/2026/10/pull-145.md); [issue #114](../../github/2026/10/issue-114.md).) Dead reclaim levels are never cleaned; `docs/operations.md` names the small reclaim files that a killed process can leave. (Source: `## Change` and `## Review rounds` in [PR #145](../../github/2026/10/pull-145.md).)
