# #8 Add the Copilot adapter and /copilot:setup

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#8](../../github/2026/10/issue-008.md), label `enhancement`
- PR: [#19](../../github/2026/10/pull-019.md), merged 2026-10-08
- Commit on `main`: `5eb8ec88a1d8786d2afdd38bd413b38da362666e`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #10 and PR #19. The session transcripts were not read.

## What changed

See `## Change` in [PR #19](../../github/2026/10/pull-019.md).

## Why

See `## Problem` and `## Change` in [PR #19](../../github/2026/10/pull-019.md).

## Options dropped

Rejected in the code review: waiting on `exit` instead of `close` (it could lose the final `result` line), one version check instead of two (upstream has two), and no login check when only the gate changes (research §7 accepts one request for each setup run). Codex's idea to kill Copilot's process group after a normal exit was rejected: upstream does nothing there, and a kill after the leader is reaped could signal a reused pid. (Source: `## Review rounds` in [PR #19](../../github/2026/10/pull-019.md).)

## What was checked

See `## Testing` in [PR #19](../../github/2026/10/pull-019.md).

## Review result

See `## Review rounds` in [PR #19](../../github/2026/10/pull-019.md).

## Left open

The write-default rule in `skills/copilot-cli-runtime/SKILL.md` was left as upstream wrote it, for #10, which adds the rescue agent. #10 also had to add a hook that saves `copilotPid` in the same locked step that starts Copilot. (Source: `## Review rounds` in [PR #19](../../github/2026/10/pull-019.md); the comment "Two notes from #8" on [issue #10](../../github/2026/10/issue-010.md).)
