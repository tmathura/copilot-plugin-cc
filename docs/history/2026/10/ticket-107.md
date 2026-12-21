# #107 Read Copilot JSON events that hold a line or paragraph separator

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#107](../../github/2026/10/issue-107.md), label `bug`
- PR: [#144](../../github/2026/10/pull-144.md), merged 2026-10-26
- Commit on `main`: `48df75f20e39a6888637061a7e3dcd21fddfd7cc`
- State: released as v1.0.19 ([release](../../github/2026/10/release-v1.0.19.md), [release run](release-run-v1.0.19.md))
- Planning notes: [`.specify/bugs/107-split-events-at-lf-only/`](../../../../.specify/bugs/107-split-events-at-lf-only)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #107 and #103 and PR #144, the bug folder, the release run entry v1.0.19. The session transcripts were not read.

## What changed

See `## Change` in [PR #144](../../github/2026/10/pull-144.md).

## Why

See `## Problem` and `## Change` in [PR #144](../../github/2026/10/pull-144.md).

## Options dropped

See `## Plan comparison` in [PR #144](../../github/2026/10/pull-144.md).

## What was checked

See `## Testing` in [PR #144](../../github/2026/10/pull-144.md).

## Review result

See `## Review rounds` in [PR #144](../../github/2026/10/pull-144.md).

## Left open

The same defect is in upstream codex-plugin-cc; the owner was to report it there. No source in the repo records the report. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/107-split-events-at-lf-only/fix.md); the owner's comment on [issue #107](../../github/2026/10/issue-107.md).) A lone CR no longer ends a line; the README records this difference. (Source: [test.md](../../../../.specify/bugs/107-split-events-at-lf-only/test.md).) A partial line flushed at stdout end after a forced stop is still reported as a parse failure, as on `main`. (Source: `## Review rounds` in [PR #144](../../github/2026/10/pull-144.md).) The CI run on `main` for the merge commit failed once in the Windows SessionEnd test, the flake that #103 tracks; the rerun passed. (Source: [release run v1.0.19](release-run-v1.0.19.md); [issue #103](../../github/2026/10/issue-103.md).)
