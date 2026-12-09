# #81 Split the runtime tests into smaller files so the suite runs in parallel

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#81](../../github/2026/10/issue-081.md), label `enhancement`
- PR: [#83](../../github/2026/10/pull-083.md), merged 2026-10-15
- Commit on `main`: `cf49b3b338a6af79f835545e1dddfc1453b6371a`
- State: merged, not a release
- Planning notes: none in the repo
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issues #81 and #84 and PR #83. The session transcripts were not read.

## What changed

See `## Change` in [PR #83](../../github/2026/10/pull-083.md).

## Why

See `## Problem` and `## Change` in [PR #83](../../github/2026/10/pull-083.md).

## Options dropped

The five files named in the issue took 75.8 s, because the gate and SessionEnd file alone took about 75 s, so the 60 s target could not be met. Option 2, which kept that file whole and changed the target to about 80 s, was not taken. The owner chose option 1: seven files, with the five gate-stop tests in their own file. (Source: the owner's hold comment on [issue #81](../../github/2026/10/issue-081.md); `## Change` in [PR #83](../../github/2026/10/pull-083.md).)

## What was checked

See `## Testing` in [PR #83](../../github/2026/10/pull-083.md).

## Review result

See `## Review rounds` in [PR #83](../../github/2026/10/pull-083.md).

## Left open

CI attempt 2 on Windows showed a race in the plugin: a gate job stopped past its limit could end `failed`, not `cancelled`. A bug ticket was to follow after the merge; that ticket is #84. (Source: `## Testing` in [PR #83](../../github/2026/10/pull-083.md); `## Problem` in [issue #84](../../github/2026/10/issue-084.md).)
