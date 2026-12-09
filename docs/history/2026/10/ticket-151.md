# #151 Fix release run step 4 of v1.0.23

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#151](../../github/2026/10/issue-151.md), label `bug`
- PR: [#152](../../github/2026/10/pull-152.md), merged 2026-10-27
- Commit on `main`: `a4be2470d73733cad5d39a5d30dd2bfc601e031a`
- State: released as v1.0.24 ([release](../../github/2026/10/release-v1.0.24.md), [release run](release-run-v1.0.24.md))
- Planning notes: [`.specify/bugs/151-safe-session-name/`](../../../../.specify/bugs/151-safe-session-name)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #151 and PR #152, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #152](../../github/2026/10/pull-152.md).

## Why

See `## Problem` and `## Change` in [PR #152](../../github/2026/10/pull-152.md).

## Options dropped

See `## Plan comparison` in [PR #152](../../github/2026/10/pull-152.md).

## What was checked

See `## Testing` in [PR #152](../../github/2026/10/pull-152.md).

## Review result

See `## Review rounds` in [PR #152](../../github/2026/10/pull-152.md).

## Left open

A prompt given as one string is split again like a shell line, which drops most of its quotes but can keep one in a single-quoted span. That is `main`'s behaviour and the scope of [issue #111](../../github/2026/10/issue-111.md), open at the time; this fix keeps the session name valid when #111 keeps every quote. (Source: `## Change` in [PR #152](../../github/2026/10/pull-152.md); "Deviations from Assessment" and "Follow-ups" in [fix.md](../../../../.specify/bugs/151-safe-session-name/fix.md).)
