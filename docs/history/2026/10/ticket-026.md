# #26 Make the workflow and release docs match how the owner works

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#26](../../github/2026/10/issue-026.md), label `documentation`
- PR: [#36](../../github/2026/10/pull-036.md), merged 2026-10-12
- Commit on `main`: `343a8ee826d752ce70dc9a2c9d2ab038971c241f`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #26 and PR #36. The session transcripts were not read.
- Searched again: 2026-12-31 (#163). The memory files and the prompt history of the first PC were searched too. They do not give the missing fact, and the transcripts of that time are gone.

## What changed

See `## Change` in [PR #36](../../github/2026/10/pull-036.md).

## Why

See `## Problem` and `## Change` in [PR #36](../../github/2026/10/pull-036.md).

## Options dropped

The manual run on macOS or Linux before each release was dropped from Principle VI, because the owner has only Windows. CI's automated tests cover macOS and Linux instead. (Source: `## Problem` in [issue #26](../../github/2026/10/issue-026.md); `## Change` in [PR #36](../../github/2026/10/pull-036.md).) CodeRabbit's `--notes` in place of `--notes-file` was rejected, because the v1.0.1 release used this command and its notes show the `CHANGELOG.md` entry first. Its point that the PR loop must not end on rejected findings was rejected, because each rejected finding's thread is answered and resolved. (Source: the owner's comments in [PR #36](../../github/2026/10/pull-036.md).)

## What was checked

See `## Testing` in [PR #36](../../github/2026/10/pull-036.md).

## Review result

See `## Review rounds` in [PR #36](../../github/2026/10/pull-036.md).

## Left open

not recorded
