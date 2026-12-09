# #5 Choose the Copilot transport and map the Codex calls

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#5](../../github/2026/10/issue-005.md), label `documentation`
- PR: [#13](../../github/2026/10/pull-013.md), merged 2026-10-08
- Commit on `main`: `4084591b0fe25e67aeab7516417fd34cddd5eb4a`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #5 and PR #13, the port spec folder (research.md). The session transcripts were not read.

## What changed

See `## Change` in [PR #13](../../github/2026/10/pull-013.md).

## Why

See `## Problem` and `## Change` in [PR #13](../../github/2026/10/pull-013.md).

## Options dropped

ACP was the owner's first choice and was dropped. A live check showed that ACP runs the reviewed repository's `.github/hooks`, and no documented flag stops it. (Source: `## Change` in [PR #13](../../github/2026/10/pull-013.md); [research.md](../../../../.specify/specs/005-copilot-plugin-port/research.md) §6.) Rejected in review: a general run deadline (upstream has none), plugin-side output redaction on top of `--secret-env-vars` (the documented flag is the control), refusing `--write` without a confirmed sandbox (the owner chose best effort), and turning off git clean and process filters (a correct diff needs them). A supervisor process that gates every Copilot start, and the tracking of every descendant process, were also rejected. (Source: `## Review rounds` in [PR #13](../../github/2026/10/pull-013.md); [research.md](../../../../.specify/specs/005-copilot-plugin-port/research.md) §7.)

## What was checked

See `## Testing` in [PR #13](../../github/2026/10/pull-013.md).

## Review result

See `## Review rounds` in [PR #13](../../github/2026/10/pull-013.md).

## Left open

An outside `kill -9` that lands inside the step that starts Copilot and records its pid is recorded as not covered. Programs that a write task deliberately detaches are a recorded limit (FR-024 and SC-007). (Source: `## Review rounds` in [PR #13](../../github/2026/10/pull-013.md); [research.md](../../../../.specify/specs/005-copilot-plugin-port/research.md) §7.) The `--write` sandbox is best effort, by the owner's choice. (Source: `## Change` in [PR #13](../../github/2026/10/pull-013.md).)
