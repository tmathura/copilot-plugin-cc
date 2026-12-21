---
kind: "issue"
number: 189
title: "Stop workflow-pr from committing changes that no review round saw"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-18T23:41:01Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/189"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
---

# Issue #189: Stop workflow-pr from committing changes that no review round saw

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:01Z, https://github.com/tmathura/copilot-plugin-cc/issues/189

## Problem

`.claude/skills/workflow-pr/SKILL.md:19` (check 4) says: "`git status --porcelain` is empty. If not, run `workflow-commit` first." `workflow-pr` then pushes that commit. The commit comes after the last review round (`workflow-manual` Step 7, or PR review loop step 6 in `PR-REVIEW-LOOP.md`), so no reviewer and no test run saw it, yet the PR can merge with it. Check 4 also fails on an untracked file that has nothing to do with the ticket, though a push sends only commits.

Another repo with a similar workflow has this rule in its PR skill: it never commits there. An uncommitted change of the ticket stops the push, and the caller commits it and runs the next review round.

## Expected behaviour

- `workflow-pr` never makes a commit.
- A tracked change, or an untracked file the ticket created, stops the push with a report. Under `workflow-auto` this is a hold.
- An untracked file that is not the ticket's is listed, and the push goes on.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `.claude/skills/workflow-pr/SKILL.md` check 4: replace "run `workflow-commit` first" with the stop and the untracked-file rule.
- `workflow-manual` Step 8 and `PR-REVIEW-LOOP.md` step 6: say that the caller commits such a change and runs a review round before it calls `workflow-pr`.
- Check that the commits exempt from review (the spec review page commit) still push.
- #190 changes the same file: run them one after the other.

## Acceptance criteria

- [ ] `workflow-pr` has no path that commits.
- [ ] A ticket change left uncommitted stops the push, and the report names it.
- [ ] An unrelated untracked file does not stop the push.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
