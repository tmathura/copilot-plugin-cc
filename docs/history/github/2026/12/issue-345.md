---
kind: "issue"
number: 345
title: "Do not wait in the SessionEnd tests for a program that the hook kept"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T21:52:37Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/345"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,41]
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

- [ ] A test run in which the hook keeps the cancelled job and its program still runs passes these tests.
- [ ] A hook that removes the job but leaves its program running fails them.
- [ ] No program that a test started still runs after the test.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
