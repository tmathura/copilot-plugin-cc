# #108 Give Copilot reviews the whole diff of a large change

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#108](../../github/2026/10/issue-108.md), label `enhancement`
- PR: [#134](../../github/2026/10/pull-134.md), merged 2026-10-26
- Commit on `main`: `2309776b3fd670d67b59183b2506597464de0e43`
- State: released as v1.0.18 ([release](../../github/2026/10/release-v1.0.18.md), [release run](release-run-v1.0.18.md))
- Planning notes: [`.specify/specs/108-copilot-reviews-whole-diff/`](../../../../.specify/specs/108-copilot-reviews-whole-diff)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #108, PR #134 and issue #61, the spec folder. The session transcripts were not read.

## What changed

See `## Change` in [PR #134](../../github/2026/10/pull-134.md).

## Why

See `## Problem` and `## Change` in [PR #134](../../github/2026/10/pull-134.md).

## Options dropped

See `## Plan comparison` in [PR #134](../../github/2026/10/pull-134.md).

## What was checked

See `## Testing` in [PR #134](../../github/2026/10/pull-134.md).

## Review result

See `## Review rounds` in [PR #134](../../github/2026/10/pull-134.md).

## Left open

Code review found that a `color.diff=always` git setting puts colour codes in the diff, so the split finds no `diff --git` header and a large diff is one patch again. It is `main`'s behaviour and was left for its own ticket; it became item 3 of [issue #061](../../github/2026/10/issue-061.md). (Source: `## Review rounds` in [PR #134](../../github/2026/10/pull-134.md); [issue #061](../../github/2026/10/issue-061.md).) Accepted limits: the patch of one file above about 40 KB is still one file that Copilot must read in line ranges, and the text of untracked files does not count toward the 256 KB limit. (Source: [research.md](../../../../.specify/specs/108-copilot-reviews-whole-diff/research.md) §2 and §3.)
