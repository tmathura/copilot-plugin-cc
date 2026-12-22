---
kind: "issue"
number: 219
title: "Save the final job status when the job file cannot be written"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:33Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/219"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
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

- [ ] A test proves that a finished job is not `running` when its job file could not be written.
- [ ] A test proves that a damaged job file does not lose the pid of a Copilot that still runs.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
