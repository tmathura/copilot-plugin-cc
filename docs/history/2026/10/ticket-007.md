# #7 Port the shared runtime modules

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#7](../../github/2026/10/issue-007.md), label `enhancement`
- PR: [#15](../../github/2026/10/pull-015.md), merged 2026-10-08
- Commit on `main`: `4029bcd2f5f7c8719e4ab99a43c476b7c919ae98`
- State: merged, not a release
- Planning notes: [`.specify/specs/005-copilot-plugin-port/`](../../../../.specify/specs/005-copilot-plugin-port)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #7, #10, #16, #17 and #18 and PR #15. The session transcripts were not read.

## What changed

See `## Change` in [PR #15](../../github/2026/10/pull-015.md).

## Why

See `## Problem` and `## Change` in [PR #15](../../github/2026/10/pull-015.md).

## Options dropped

`--no-optional-locks` alone was not enough, because `git diff` still refreshed `.git/index`; the T031 test found that. (Source: `## Change` in [PR #15](../../github/2026/10/pull-015.md).) Rejected in review: a guard against a symlink swap race (the swapping process already runs as the user), and one shared job-file read (it would create an import cycle). (Source: `## Review rounds` in [PR #15](../../github/2026/10/pull-015.md).)

## What was checked

See `## Testing` in [PR #15](../../github/2026/10/pull-015.md).

## Review result

See `## Review rounds` in [PR #15](../../github/2026/10/pull-015.md).

## Left open

Three upstream bugs in code that this ticket copied were left for their own tickets: quoted non-ASCII untracked file names (#16), `--option=a=b` cut at the second `=` (#17), and the prefix clash in `result` (#18). The same prefix clash in `cancel` was left to #10, which reworks cancel. (Source: `## Review rounds` in [PR #15](../../github/2026/10/pull-015.md); [issue #16](../../github/2026/10/issue-016.md), [issue #17](../../github/2026/10/issue-017.md), [issue #18](../../github/2026/10/issue-018.md) and the first comment on [issue #10](../../github/2026/10/issue-010.md).)
