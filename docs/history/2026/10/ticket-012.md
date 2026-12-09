# #12 Release version 1.0.0

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#12](../../github/2026/10/issue-012.md), label `enhancement`
- PR: [#24](../../github/2026/10/pull-024.md), merged 2026-10-11
- Commit on `main`: `c7271ad61dc97d4231b8d5a6eaf571dc168b5331`
- State: released as v1.0.0 ([release](../../github/2026/10/release-v1.0.0.md), no release run table on the PR)
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #12, #25 and #26 and PR #24. The session transcripts were not read.

## What changed

See `## Change` in [PR #24](../../github/2026/10/pull-024.md).

## Why

See `## Problem` and `## Change` in [PR #24](../../github/2026/10/pull-024.md).

## Options dropped

Ignoring `CLAUDE_PLUGIN_DATA` in the companion was rejected: it would still split commands from hooks in a session where `SessionStart` never ran. The README says to start a new session after an in-session install instead. Hardening the fallback folder on read-only paths was rejected, because the design hardens it before each state write. Dropping the dated history notes in `research.md` was rejected, because the constitution requires them. (Source: `## Review rounds` in [PR #24](../../github/2026/10/pull-024.md).)

## What was checked

See `## Testing` in [PR #24](../../github/2026/10/pull-024.md).

## Review result

See `## Review rounds` in [PR #24](../../github/2026/10/pull-024.md).

## Left open

T083 stayed unticked: steps 2 and 3 on macOS or Linux, and the owner's own run (Principle VI), were not done. (Source: `## Change` and the owner's comment on the CodeRabbit T083 finding in [PR #24](../../github/2026/10/pull-024.md).) #26 later said that it stays open for every release, because the owner has only Windows. (Source: [issue #26](../../github/2026/10/issue-026.md).) A cancel during Copilot's start on Windows could exit 1 while nothing was left running; this became #25. (Source: `## Testing` in [PR #24](../../github/2026/10/pull-024.md); [issue #25](../../github/2026/10/issue-025.md).)
