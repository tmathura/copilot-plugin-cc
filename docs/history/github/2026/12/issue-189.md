---
kind: "issue"
number: 189
title: "Stop workflow-pr from committing changes that no review round saw"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-18T23:41:01Z"
updated_at: "2026-12-25T20:51:19Z"
closed_at: "2026-12-25T20:51:19Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/189"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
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


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: check 4 of `workflow-pr` never commits; it reads `git status --porcelain --untracked-files=all`; a change of the ticket stops the push and is named; an unrelated untracked file is named and the push goes on; the caller commits the change and runs a review round first; the commit of the spec review page still pushes.
- Taken from the plan review: an unattended run holds the ticket, and does not repair it by itself (Codex); the other rules that would still stop on an unrelated untracked file get the same exception: the page step, the resume rule, the empty round commit, `workflow-commit` with a file list, and the tables of `workflow-manual` and `workflow-auto` (Codex, Copilot); the checks name `npm test` (Codex, Copilot).
- Rejected: an unrelated file that shows up while the review page is built should not stop the step (Codex): nobody can tell then whose file it is.
- Not taken: tests that look for words in rule texts. They only repeat the text.
- Plan review: 3 rounds, Codex and Copilot `needs-attention` in each. In round 3 both asked that only a page that the skill built is free of a review round; applied. The other findings are applied or rejected as above.

loop ended: no finding changed a requirement or a contract
