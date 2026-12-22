---
kind: "issue"
number: 222
title: "Review against the default branch when a tag has the same name"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:43Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/222"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
---

# Issue #222: Review against the default branch when a tag has the same name

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:43Z, https://github.com/tmathura/copilot-plugin-cc/issues/222

## Problem

`detectDefaultBranch` (`plugins/copilot/scripts/lib/git.mjs:118`) gives the short name of the branch, for example `main`. When the repo also has a tag with that name, git takes the tag first. The review then compares with the wrong commit, and it can be empty.

Reproduced on 2026-12-22: a branch with one new commit and a tag `main` on that commit gives a review with 0 files.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

A default branch that the plugin detects itself is always read as the branch.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Give git the full name (`refs/heads/<name>` or `refs/remotes/origin/<name>`) for a detected branch. Show the short name to the user.
- A value that the user gives with `--base` stays as it is.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a tag named like the default branch does not change the review.
- [ ] A test proves that `--base <tag>` still uses the tag.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
