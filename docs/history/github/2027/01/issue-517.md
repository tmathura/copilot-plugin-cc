---
kind: "issue"
number: 517
title: "Name the failure in the summary of a failed task"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T05:15:28Z"
updated_at: "2027-01-01T09:03:23Z"
closed_at: "2027-01-01T09:02:47Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/517"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #517: Name the failure in the summary of a failed task

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T05:15:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/517

## Problem

A task of `/copilot:rescue` can fail after Copilot has sent some text. The summary of the job is then the first line of that text, and it does not say that the task failed. In `/copilot:status`, a failed task can so look like one that did its work.

Shown with the fake Copilot, behaviour `fail`, and the answer "I fixed the null check.": the task ends with exit 1 and the job is `failed`, but its summary is "I fixed the null check."

The cause is in `executeTaskRun` in `plugins/copilot/scripts/copilot-companion.mjs`: the summary takes the first line of the answer, with no look at the status. The reason of the failure is used only when there is no answer. The printed output of the task is right: it ends with "The Copilot run failed: ...".

#502 corrected the same fault for `/copilot:review`.

## Expected behaviour

The summary of a failed task says that the task failed, and why.

## Solution requirements

- Look at the status first, in the summary of `executeTaskRun`. Use the reason that `explainFailedRun` gives, and the form that a failed review has (`Review failed: <first line of the reason>`).
- When Copilot cannot be stopped, the summary stays that error, as today.
- The summary of a task that succeeded, the printed output and the JSON output stay as they are.
- Patch release.

## Acceptance criteria

- [x] A test shows that a task that fails after Copilot sent a text has a summary that names the failure, and not the text.
- [x] A test shows the same for a failed task with no error text: the summary names the exit code of Copilot.
- [x] The tests for a task that succeeded, and for a Copilot that cannot be stopped, pass with no change.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: `executeTaskRun` looks at the status first. For a failed task, the summary is `Task failed: ` and the first line of the reason that `explainFailedRun` gives. The stop error stays the summary when Copilot cannot be stopped.
- Taken from Codex: the reason that the JSON output has already is used again, and a test checks that `status <job id>` shows the summary.
- Added by Claude: a test for a failed task with no answer, the text in `docs/operations.md`, and a row in the README on the difference from the Codex plugin.
- Refactor: none.
- Taken from the plan review (Codex): a task that succeeded keeps its present summary in full, also the use of a warning on stderr.

Plan review: 1 round, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/517-name-failure-in-task-summary/

***

**Comment** by `tmathura`, 2027-01-01T08:29:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/517#issuecomment-8277006133

Plan review round 1 (2027-01-01): Codex needs-attention, 3 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: the plan for a task that succeeded drops the use of a warning on stderr as the summary

fixed: Codex: the assessment does not say that `status --json` shows the corrected summary

fixed: Codex: the reason for principle IV is wrong, because the first line of the reason now also goes to the job list

fixed: Copilot CLI: the reason for principle IV is wrong, because the saved and shown summary changes

rejected: Copilot CLI: the summary of a failed task must start with `Review failed:` and not with `Task failed:`: wrong: the issue takes the form of that text, and asks for a summary that says that the task failed

loop ended: no finding changed a requirement or a contract
