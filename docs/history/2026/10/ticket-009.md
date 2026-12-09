# #9 Add /copilot:review and /copilot:adversarial-review

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#9](../../github/2026/10/issue-009.md), label `enhancement`
- PR: [#20](../../github/2026/10/pull-020.md), merged 2026-10-09
- Commit on `main`: `425aef9354c5da463061ab382dbe869b495f43ed`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #9 and #16 and PR #20. The session transcripts were not read.

## What changed

See `## Change` in [PR #20](../../github/2026/10/pull-020.md).

## Why

See `## Problem` and `## Change` in [PR #20](../../github/2026/10/pull-020.md).

## Options dropped

Copilot's own `/review` cannot collect the diff, because it needs a shell for `git` and reviews have none. So the diff goes in the prompt. (Source: `## Change` in [PR #20](../../github/2026/10/pull-020.md).) Rejected in review: parsing and ignoring `--write` in reviews (upstream treats it as focus text), printing Copilot's raw text (upstream renders too), and a pid check for a hard-killed review (it would change the job lifecycle for every job type). (Source: `## Review rounds` in [PR #20](../../github/2026/10/pull-020.md).)

## What was checked

See `## Testing` in [PR #20](../../github/2026/10/pull-020.md).

## Review result

See `## Review rounds` in [PR #20](../../github/2026/10/pull-020.md).

## Left open

A hard-killed review stays `running`, so pruning keeps its patch folder until the `SessionEnd` cleanup of ticket 7 removes it. Quotes in single-argument focus text are still removed, because `args.mjs` is upstream's unchanged copy. (Source: `## Review rounds` in [PR #20](../../github/2026/10/pull-020.md).) After this PR and PR #21, the staged, unstaged and branch name lists still showed git's quoted form of non-ASCII names; #16 kept that work. (Source: the comment of 2026-10-09 on [issue #16](../../github/2026/10/issue-016.md).)
