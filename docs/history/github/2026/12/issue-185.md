---
kind: "issue"
number: 185
title: "Read every review thread and every finding in a Copilot review body"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:47Z"
updated_at: "2026-12-30T22:40:53Z"
closed_at: "2026-12-27T18:24:33Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/185"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,42]
---

# Issue #185: Read every review thread and every finding in a Copilot review body

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:47Z, https://github.com/tmathura/copilot-plugin-cc/issues/185

## Problem

- PR review loop step 2 lists threads with `reviewThreads(first:100)` and does not check `totalCount` (`.claude/skills/workflow-common/PR-REVIEW-LOOP.md:47-51`). On a PR with more than 100 threads, the newest ones are not read.
- The bot table names only Copilot's "previously missed" list as body findings (`PR-REVIEW-LOOP.md:14`). A Copilot body can also hold a defect sentence under "Needs a closer look", or an "N open issues" list, with no thread.

Another repo with a similar workflow reads threads from the end, checks the count, and treats these body parts as findings.

## Expected behaviour

The loop reads every thread and every finding in a Copilot review body.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Use `reviewThreads(last:100)` with `totalCount`, and page when there are more than 100.
- In `PR-REVIEW-LOOP.md`, a Copilot body finding is: a "Previously missed" item; a defect sentence under "Needs a closer look"; an item in an "open issues" list.
- Not a finding: a file named only in the change-summary table or under "Files not reviewed"; a "Needs a closer look" sentence that only asks a person to check the change as a whole.

## Acceptance criteria

- [x] The thread query uses `last:100` and checks `totalCount`.
- [ ] `PR-REVIEW-LOOP.md` lists what counts as a Copilot body finding and what does not.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: read the threads page by page, compare the number of ids with `totalCount`, and list what counts as a finding in a review body.
- Difference: Codex puts that list in the loop file. Copilot and Claude put it in the file of the reviewer, because since #188 each reviewer's file says how to read its review. The loop file points to it by name.
- Taken from the plan review: older reviews and older comments of a thread are read by their cursor too (both); an "open issues" item counts also after its thread was resolved (Codex); the four checks are named (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied, but the copy of the list in the loop file (Codex, see above).

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T22:40:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/185#issuecomment-8236914987

Acceptance criteria that are not met

- `PR-REVIEW-LOOP.md` lists what counts as a Copilot body finding and what does not.
  Reason: The list is in `reviewers/copilot-github.md`. `PR-REVIEW-LOOP.md` points to that file, as the plan decided.
