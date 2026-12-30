---
kind: "issue"
number: 219
title: "Save the final job status when the job file cannot be written"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:33Z"
updated_at: "2026-12-30T22:41:57Z"
closed_at: "2026-12-25T16:27:07Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/219"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,51]
---

# Issue #219: Save the final job status when the job file cannot be written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/219

## Problem

`updateRunningJob` (`plugins/copilot/scripts/lib/tracked-jobs.mjs:101`) writes the job file inside the state update, before it changes `state.json`. When the job file cannot be written, neither record changes. A finished job then stays `running` with its old process id. The system can give that id to another program, and a later cancel would stop that program (see also #114).

Reproduced on 2026-12-22: a run ended with exit status 0 while its job file could not be written. `state.json` still said `running` and still had the pid.

A second case is in the same place: when a run fails and its job file is damaged, the new job file is built from `runningRecord` (line 250), which has no `copilotPid`. A Copilot process that could not be stopped is then missing from the job file.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

`state.json` gets the final status, and the ids of ended processes are removed. The id of a Copilot that still runs is kept in both records.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- The status in `state.json` is saved also when the job file cannot be written.
- The job's error message says that the result is only in the job log, when the log has it.
- A `copilotPid` that is still needed is taken from the `state.json` entry when the job file is damaged.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A test proves that a finished job is not `running` when its job file could not be written.
- [x] A test proves that a damaged job file does not lose the pid of a Copilot that still runs.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** the job file is written inside the state update, so its error stops the state update too. The error is caught inside the same locked update, and the state entry gets the final status. A damaged job file takes the id of a Copilot that still runs from the state entry. A failed progress write is tried again as before.
- **Different:** Codex also wants the state lock to need only the state folder, not the `jobs` folder. Copilot looked at writing the state first and the job file later, and dropped it, because a cancel could come between the two.
- **Taken:** the catch inside the locked update, only for the final status. The state lock stays as it is: a deleted `jobs` folder is made again, and a folder that was replaced by something else is another case.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: more tests on failed runs and damaged job files, the README entry, and a lower severity. Rejected: Codex: a `jobs` folder that was replaced by something else still stops the update: not what the issue describes. Codex: `/copilot:result` stops on a job file that is damaged and cannot be replaced: it needs both faults at once, and `main` reports a damaged file in the same way.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/219-save-final-job-status/
