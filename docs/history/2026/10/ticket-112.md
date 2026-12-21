# #112 Use the remote branch when the default branch has no local ref

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#112](../../github/2026/10/issue-112.md), label `bug`
- PR: [#146](../../github/2026/10/pull-146.md), merged 2026-10-27
- Commit on `main`: `802053ce720265ff3ee474ce00f5eef3950a7e52`
- State: released as v1.0.21 ([release](../../github/2026/10/release-v1.0.21.md), [release run](release-run-v1.0.21.md))
- Planning notes: [`.specify/bugs/112-use-remote-default-branch/`](../../../../.specify/bugs/112-use-remote-default-branch)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #112 and PR #146, the bug folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #146](../../github/2026/10/pull-146.md).

## Why

See `## Problem` and `## Change` in [PR #146](../../github/2026/10/pull-146.md).

## Options dropped

See `## Plan comparison` in [PR #146](../../github/2026/10/pull-146.md).

## What was checked

See `## Testing` in [PR #146](../../github/2026/10/pull-146.md).

## Review result

See `## Review rounds` in [PR #146](../../github/2026/10/pull-146.md).

## Left open

An `origin/HEAD` that points at a missing ref still fails at `merge-base` and does not fall through to the candidate loop. This is `main`'s behaviour; the review called it a real but rare gap that can get its own ticket. (Source: `## Change` and `## Review rounds` in [PR #146](../../github/2026/10/pull-146.md).) Upstream codex-plugin-cc v1.0.6 has the same code, and the owner may report it there. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/112-use-remote-default-branch/fix.md).)
