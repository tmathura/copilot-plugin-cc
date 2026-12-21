# #158 Move the spec folders to .specify/specs

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#158](../../github/2026/11/issue-158.md), label `enhancement`
- PR: [#164](../../github/2026/11/pull-164.md), merged 2026-11-15
- Commit on `main`: `a71df10aa777d92b63417af802b9650442b59f3c`
- State: merged, not a release
- Planning notes: the `## Plan comparison` of [issue #158](../../github/2026/11/issue-158.md)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #158 and PR #164. The session transcripts were not read.

## What changed

See `## Change` in [PR #164](../../github/2026/11/pull-164.md).

## Why

See `## Problem` and `## Change` in [PR #164](../../github/2026/11/pull-164.md).

## Options dropped

See `## Plan comparison` in [PR #164](../../github/2026/11/pull-164.md).

## What was checked

See `## Testing` in [PR #164](../../github/2026/11/pull-164.md).

## Review result

See `## Review rounds` in [PR #164](../../github/2026/11/pull-164.md).

## Left open

Not checked: the issue-body part of `workflow-ticket` step 4 (it needs a real issue), and a first end-to-end run of `/speckit-specify` and `/speckit-plan` with the new path in this repo. (Source: `## Testing` in [PR #164](../../github/2026/11/pull-164.md).) The managed Spec Kit templates, `speckit-specify` and `create-new-feature.sh` still default to the root `specs/` folder, because the issue forbids edits to managed files. A branch that still has a folder in `specs/` must move it by hand; none existed at the merge. (Source: `## Change` and `## Review rounds` in [PR #164](../../github/2026/11/pull-164.md).)
