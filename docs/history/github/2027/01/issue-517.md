---
kind: "issue"
number: 517
title: "Name the failure in the summary of a failed task"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T05:15:28Z"
updated_at: "2027-01-01T05:15:29Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/517"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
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

- [ ] A test shows that a task that fails after Copilot sent a text has a summary that names the failure, and not the text.
- [ ] A test shows the same for a failed task with no error text: the summary names the exit code of Copilot.
- [ ] The tests for a task that succeeded, and for a Copilot that cannot be stopped, pass with no change.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
