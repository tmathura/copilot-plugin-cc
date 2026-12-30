---
kind: "issue"
number: 345
title: "Do not wait in the SessionEnd tests for a program that the hook kept"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T21:52:37Z"
updated_at: "2026-12-30T22:43:18Z"
closed_at: "2026-12-26T22:32:39Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/345"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,52]
---

# Issue #345: Do not wait in the SessionEnd tests for a program that the hook kept

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T21:52:37Z, https://github.com/tmathura/copilot-plugin-cc/issues/345

## Problem

Tests in `tests/runtime-hooks.test.mjs` fail now and then on Windows with `Condition not met within 10000 ms`. They run the SessionEnd hook and then wait until the worker of the job has ended.

The hook has 2 seconds for all stops (`STOP_WAIT_MS` in `plugins/copilot/scripts/session-lifecycle-hook.mjs`). When `taskkill` needs longer, the hook stops waiting for it and keeps the cancelled job with its process number, so that a later cancel can stop the program. That is the design. Nobody stops the program in the test, so the wait can never end.

#340 changed the check of the job in these tests: a kept job that is `cancelled` is accepted. It did not change the wait for the end of the worker.

Seen twice on 2026-12-26 in full test runs on Windows, after #340 was merged:

- "after SessionEnd, a companion from before the close cannot create, claim or start a job, while a new one can" (line 1133);
- "SessionEnd with core.worktree in a repository that has its own core.worktree stops the job that the companion made" (line 986, in `assertClosesTheCompanionsJob`).

Each file passed when it ran alone after the first case. CI never failed there.

## Expected behaviour

These tests pass when a stop needs longer than the hook waits. They still fail when the hook finds the job but neither stops its program nor keeps its process number.

## Solution requirements

- After the hook has ended, the worker has ended, or the job is still there, is `cancelled` and still names the process number of the worker. Both are right.
- A worker that still runs, with a job that is gone or that no longer names it, fails the test.
- Look at each wait for the end of a program after a real stop in this file, and change only those that have the problem.
- No sleep and no retry in a test. No change under `plugins/copilot/`.

## Acceptance criteria

- [x] A test run in which the hook keeps the cancelled job and its program still runs passes these tests.
- [x] A hook that removes the job but leaves its program running fails them.
- [ ] No program that a test started still runs after the test.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the hook keeps a cancelled job when a stop takes longer than it waits, and then nobody ends the program that the test waits for. Only the tests change. One helper checks the job and its worker together, in the same four places.
- Different: Codex and Claude also change "SessionEnd keeps a job whose stop fails ...", where the worker gets a real stop with the same time limit. Copilot leaves it. Codex checks once if the worker is alive, Copilot and Claude keep the wait for its end when the job does not name it any more.
- Not taken: a wait in `finally` for the end of each killed worker (Codex): `kill("SIGKILL")` ends it, and no later check needs its end.
- Taken from the plan review: the test with a job file that cannot be written checks the end of its worker also when the stop worked (Copilot); an import that is no longer used goes away (Copilot); the checks by hand run on the changed tests only, and one of them clears the process number (Codex, Copilot).
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Rejected: do not use the existing `waitFor`, because it looks again every 20 ms (Codex; `main` uses it in the same places, and no new wait is added); wait in `finally` for each killed worker, and a clean-up in the test with three jobs (Codex; as on `main`, and the second matters only when that test fails).

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T22:43:18Z, https://github.com/tmathura/copilot-plugin-cc/issues/345#issuecomment-8236970310

Acceptance criteria that are not met

- No program that a test started still runs after the test.
  Reason: The changed tests end their programs in a finally block, but the test "SessionEnd stops three running jobs within 5 s" has no clean-up, so its programs can still run when that test fails, and the PR says that this clean-up was left out.
