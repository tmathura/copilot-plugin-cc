---
kind: "issue"
number: 196
title: "Let workflow-auto start from a new task text"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:26Z"
updated_at: "2026-12-30T22:41:19Z"
closed_at: "2026-12-28T20:01:37Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/196"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #196: Let workflow-auto start from a new task text

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:26Z, https://github.com/tmathura/copilot-plugin-cc/issues/196

## Problem

`/workflow-auto` takes only an issue number or nothing (`.claude/skills/workflow-auto/SKILL.md:22-29`). To run a new idea without questions, the owner must first run `/workflow-manual` Step 1, or write the issue by hand. The table row for Step 1 says "Not reached" (`:128`).

Another repo with a similar workflow has a `new <task text>` form. It plans and creates the ticket as the manual Step 1 does, approves its own plan and draft, and lists both under "To verify".

## Expected behaviour

- `/workflow-auto new <task text>` plans, creates the issue with `workflow-ticket`, then runs it as a one-ticket run. `--ask-merge` still works.
- The plan and the draft the run approved are listed under "To verify".
- `new` with no text stops before anything is done.
- A stop before the issue exists puts the task, the question and the state under "Not done".

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-auto` "Input": add the form, and say how it is told apart from `--ask-merge` and from the instruction text of #169.
- The Step 1 row of the table: answer the plan and draft questions.
- The `setup --json` check still runs before any issue is created.
- Update `docs/development.md`, the `description` and the `argument-hint`.
- Run after #169 (same "Input" section).

## Acceptance criteria

- [x] `/workflow-auto new <text>` creates and runs one issue, with the approvals under "To verify".
- [x] `/workflow-auto new` alone stops with a message.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the form is `new <task text>`, the run creates the ticket itself after the plan review, and it then goes on with that ticket.
- Difference: Copilot adds a test on the words of the rules. The plan does not, because such a test only repeats the text.
- Taken from the plan review: the same run goes on, so the plan is not made twice (Codex); the issue number is written down at once, and a failure after that never makes a second issue (Codex); the report holds only the checked text (Codex); the hold file and the version check come first (Codex); `--ask-merge` counts before `new` or as the last word (Copilot); an empty task stops (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
