---
kind: "issue"
number: 439
title: "Wait for the end of the worker in the GH_TOKEN test"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-30T02:35:08Z"
updated_at: "2026-12-30T03:32:06Z"
closed_at: "2026-12-30T03:32:06Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/439"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #439: Wait for the end of the worker in the GH_TOKEN test

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T02:35:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/439

## Problem

A local run of the whole test suite for #165 failed once in `tests/runtime-task.test.mjs`, "no state, job or log file holds the value of GH_TOKEN". #165 changes only `README.md`. The test ended with `ENOENT` on `state.json.lock`.

The test starts a background task, waits until `status` says `completed`, and then reads every file in the data folder with `snapshot`. The worker saves `completed` in `state.json` first and removes its lock file directly after that (`updateState` in `plugins/copilot/scripts/lib/state.mjs`). So `status` can say `completed` while the lock file is still there. When the worker removes it after `snapshot` has listed the folder and before it reads the file, the test fails.

The plugin does what it should: the lock is held until the save is done.

## Expected behaviour

The test passes also when the worker has not removed its lock file yet at the moment that `status` says `completed`. It still fails when a state, job or log file holds the token.

## Solution requirements

- The test waits until the lock file is gone before it reads the folder. It polls with a time limit, with the helper `waitFor` that the tests have already, and not with a fixed sleep.
- `snapshot` stays as it is: other tests use it to see that a review changes no file, so it must not skip a file that it cannot read.
- Change no plugin code.

## Acceptance criteria

- [ ] The test does not read the data folder while the lock file of the worker is there.
- [ ] The test still fails when a file of the data folder holds the token.
- [ ] Only the test file changes.
- [ ] `npm test` passes.

Scope, 2026-12-30: the worker takes the state lock a second time after it has saved `completed` (`failWorkerJob` in `plugins/copilot/scripts/copilot-companion.mjs`). So a wait for the lock file is not enough: the test must wait until the worker process has ended. It queues the job with the start code of the plugin, runs the worker itself, and goes on when the worker has exited, as tests in `tests/runtime-jobs.test.mjs` do. This takes the place of the first solution requirement, and no poll is needed.


## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: the worker saves `completed` before it removes its lock file, so the test must wait before it reads the folder. Only `tests/runtime-task.test.mjs` changes, and `snapshot` stays as it is.
- All three first waited with `waitFor` until the lock file is gone. Not taken after plan review round 1 (Codex): the worker takes the lock a second time, so the test now runs the worker itself and waits for its end.
- Taken from both: a check by hand with a file that holds the token.
- Taken from plan review round 2 (Copilot CLI): the check of the worker's exit shows its error text.
- Rejected: the test runs the worker with no time limit, so a worker that never ends blocks the test: by design: the helper companion has no limit in any test that uses it, and the CI job has one of 10 minutes (Codex). Rejected: the test makes the request itself, so it no longer sees a token that the task command would put in the request: by design: the issue's scope names this way, the real request has a fixed list of fields with no environment, and the plan names the loss (Codex, Copilot CLI).

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T02:38:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/439#issuecomment-8207608992

Plan review round 1 (2026-12-30): Codex needs-attention, 2 findings; Copilot CLI approve, 2 findings

fixed: Codex: the worker takes the state lock a second time after it has saved completed, so a wait for the lock can end between the two and the test fails in the same way

fixed: Copilot CLI: a wait for the lock can end between two updates of the worker

fixed: Codex: a check by hand with one lock that goes away does not test the time between the two locks of the worker

fixed: Copilot CLI: the recursive look at the folders can fail when a folder goes away during it

***

**Comment** by `tmathura`, 2026-12-30T02:40:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/439#issuecomment-8207644892

Plan review round 2 (2026-12-30): Codex needs-attention, 2 findings; Copilot CLI approve, 2 findings

fixed: Copilot CLI: the check of the worker's exit must show its error text, as the other tests do

rejected: Codex: the test runs the worker with no time limit, so a worker that never ends blocks the test: by design: the helper companion has no limit in any test that uses it, and the CI job has one of 10 minutes

rejected: Codex: the test makes the request itself, so it no longer sees a token that the task command would put in the request: by design: the issue's scope names this way, the real request has a fixed list of fields with no environment, and the plan names the loss

rejected: Copilot CLI: the test makes the request itself, so it no longer sees a token that the task command would put in the request: by design: the issue's scope names this way, the real request has a fixed list of fields with no environment, and the plan names the loss

loop ended: no finding changed a requirement or a contract
