# #1 Initialise Spec Kit with the Claude Code integration

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#1](../../github/2026/10/issue-001.md), label `enhancement`
- PR: [#2](../../github/2026/10/pull-002.md), merged 2026-10-07
- Commit on `main`: `886afeee8cd3ca36b8481440826f7e6a278ec69e`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #1 and PR #2. The session transcripts were not read.

## What changed

See `## Change` in [PR #2](../../github/2026/10/pull-002.md).

## Why

See `## Problem` and `## Change` in [PR #2](../../github/2026/10/pull-002.md).

## Options dropped

The PowerShell scripts (`--script ps`) and the `py` option were not used. PowerShell does not run on macOS or Linux, and `py` also installs the PowerShell scripts. No Spec Kit extension was installed, because the bundled `git` extension creates branches, and branches come only from the workflow. The bundled `specify workflow run speckit` is not used, because it goes from tasks to implement in one checkout, with no ticket branch or worktree. (Source: `## Change` in [PR #2](../../github/2026/10/pull-002.md).) Review fixes that edit the managed Spec Kit skills or scripts were turned down, because a hand edit breaks the manifest hash check and `specify integration upgrade`. (Source: `## Review rounds` in [PR #2](../../github/2026/10/pull-002.md).)

## What was checked

See `## Testing` in [PR #2](../../github/2026/10/pull-002.md).

## Review result

See `## Review rounds` in [PR #2](../../github/2026/10/pull-002.md).

## Left open

The constitution stayed the placeholder template and got its own ticket. (Source: `## Change` in [PR #2](../../github/2026/10/pull-002.md).) Three CodeRabbit points on the upstream skill text (checklist question order, file paths in tasks, the `.env*` pattern) were left to upstream Spec Kit or to a later ticket that keeps a fork of the skills. (Source: the review threads in [PR #2](../../github/2026/10/pull-002.md).) Copilot's last round noted that no CI runs the scripts on macOS or Linux. (Source: `## Review rounds` in [PR #2](../../github/2026/10/pull-002.md).)
