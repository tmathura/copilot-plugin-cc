---
kind: "issue"
number: 185
title: "Read every review thread and every finding in a Copilot review body"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:47Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/185"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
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

- [ ] The thread query uses `last:100` and checks `totalCount`.
- [ ] `PR-REVIEW-LOOP.md` lists what counts as a Copilot body finding and what does not.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
