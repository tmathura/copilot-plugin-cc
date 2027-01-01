---
kind: "issue"
number: 524
title: "Name the error in the summary of a job that ended with an error"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-01T09:03:25Z"
updated_at: "2027-01-01T09:03:26Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/524"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,44]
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

- [ ] A test shows that a failed run whose Copilot cannot be stopped has the stop error as its summary, in the job list and in the job file.
- [ ] A test shows that a job that ended with another error has a summary that names the reason.
- [ ] A test shows the summary after a later cancel that worked.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
