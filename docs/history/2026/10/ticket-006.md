# #6 Add the base layout, version check, CI and test setup

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#6](../../github/2026/10/issue-006.md), label `enhancement`
- PR: [#14](../../github/2026/10/pull-014.md), merged 2026-10-08
- Commit on `main`: `0a7233fd22c9bb72ac3cae50443a715b2bae9e10`
- State: merged with version 0.1.0, not released
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #6 and PR #14. The session transcripts were not read.

## What changed

See `## Change` in [PR #14](../../github/2026/10/pull-014.md).

## Why

See `## Problem` and `## Change` in [PR #14](../../github/2026/10/pull-014.md).

## Options dropped

Upstream's shell in the test helper `run()` was dropped, because with a shell a temp path with a space split in two on Windows. Upstream's `.gitignore` was read but not ported; this repo keeps its own. (Source: `## Change` in [PR #14](../../github/2026/10/pull-014.md).) Rejected in review: listing `.gitignore` in `NOTICE` (it holds no upstream text), and removing `cache: npm` from CI (`npm ci` writes its logs to the npm folder, and ticket 4 adds devDependencies). (Source: `## Review rounds` in [PR #14](../../github/2026/10/pull-014.md).)

## What was checked

See `## Testing` in [PR #14](../../github/2026/10/pull-014.md).

## Review result

See `## Review rounds` in [PR #14](../../github/2026/10/pull-014.md).

## Left open

Three fake-CLI points were left to ticket 4 of the port, because nothing starts the fake yet: the Windows launch shape, the duplicate PATH key in `buildEnv`, and failure modes. `typescript` and `@types/node` were also left to ticket 4, with `build` (T041). (Source: `## Change` and `## Review rounds` in [PR #14](../../github/2026/10/pull-014.md).)
