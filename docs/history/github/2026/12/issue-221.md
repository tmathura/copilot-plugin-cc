---
kind: "issue"
number: 221
title: "Pick the right review target when the working tree has nothing to review"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:40Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/221"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #221: Pick the right review target when the working tree has nothing to review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:40Z, https://github.com/tmathura/copilot-plugin-cc/issues/221

## Problem

`resolveReviewTarget` (`plugins/copilot/scripts/lib/git.mjs:266`) has two problems with the working tree:

1. An untracked folder that is a git repo of its own counts as a change, so scope `auto` picks the working tree. The review skips nested repos, so it has nothing to review, and the commits of the branch are never reviewed. Reproduced on 2026-12-22: a branch with one commit and an untracked nested repo gives `working-tree`, not `branch`.
2. The working tree is read before `--base` and `--scope branch` are looked at (line 271). A file there that git cannot read stops a branch review that does not need it. This one was found in the code, not in a run.

Related: #113 changes the same function.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

A nested repo alone does not count as a change. A review with `--base` or `--scope branch` does not read the working tree to choose its target.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Scope `auto` ignores untracked nested repos.
- The working tree is read only for scope `auto`.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a branch with commits and an untracked nested repo gets a branch review.
- [ ] A test proves that `--base` and `--scope branch` do not read the working tree to choose the target.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
