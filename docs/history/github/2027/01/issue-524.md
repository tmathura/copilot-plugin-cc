---
kind: "issue"
number: 524
title: "Name the error in the summary of a job that ended with an error"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T09:03:25Z"
updated_at: "2027-01-01T13:04:10Z"
closed_at: "2027-01-01T12:55:18Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/524"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,57]
---

# Issue #524: Name the error in the summary of a job that ended with an error

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T09:03:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/524

## Problem

A job can end with an error that stops its run, for example when a run failed and its Copilot could not be stopped. The job is then `failed`, and the error is saved in `errorMessage`. But its summary stays the text of the request. `runTrackedJob` in `plugins/copilot/scripts/lib/tracked-jobs.mjs` does not change the summary in that case. Tasks and reviews share this code.

Reproduced on 2027-01-01 with the fake Copilot (a failed result, and a stop that fails). `/copilot:status task-x` prints:

```text
- task-x | failed | rescue | Copilot Task
  Summary: look at the null check
  Phase: failed
```

It gives no reason, and it does not say that a Copilot may still run. Only `/copilot:result` shows the error.

Found in the code review of #517, which is about a run that fails with no such error.

## Expected behaviour

The summary of a job that ended with an error names that error, so that `/copilot:status` says what went wrong.

## Solution requirements

- Change it once, where the failed job is saved, so that it holds for tasks and for reviews.
- When Copilot could not be stopped, the summary is that error, as for a run that succeeded and whose Copilot could not be stopped.
- For any other error, the summary says that the job failed and gives the first line of the reason, in the form that #502 and #517 use.
- When a later `/copilot:cancel` stops that Copilot, the summary must not name a process that is gone.
- `errorMessage`, the printed output and the exit code do not change.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [x] A test shows that a failed run whose Copilot cannot be stopped has the stop error as its summary, in the job list and in the job file.
- [x] A test shows that a job that ended with another error has a summary that names the reason.
- [x] A test shows the summary after a later cancel that worked.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: the `catch` in `runTrackedJob` also saves a summary, in the job list and in the job file. When Copilot still runs, it is the error of the stop, and `runSummary` keeps the earlier summary. For any other error it is `Task failed: ` or `Review failed: ` and the first line.
- All three use the code of `/copilot:cancel` that is there: it puts the earlier summary back after a stop that worked.
- Taken from Codex: a test with an error of two lines. Taken from Copilot CLI: the change in `docs/operations.md` and in the README row.
- Added by Claude: a test with a Copilot CLI that is too old, which shows the fault in both commands, and the limits of the change in the bug notes.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Bug notes: .specify/bugs/524-name-error-in-job-summary/

***

**Comment** by `tmathura`, 2027-01-01T12:29:19Z, https://github.com/tmathura/copilot-plugin-cc/issues/524#issuecomment-8281004670

Plan review round 1 (2027-01-01): Codex needs-attention, 2 findings; Copilot CLI approve

fixed: Codex: the plan says that the printed output stays, but `result` prints the saved summary, and no listed test guards what the failing command prints and its exit code

fixed: Codex: the root cause gives history in place of what the code shows

loop ended: no finding changed a requirement or a contract
