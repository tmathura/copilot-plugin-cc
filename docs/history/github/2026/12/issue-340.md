---
kind: "issue"
number: 340
title: "Accept a kept job in the SessionEnd tests on a slow computer"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T19:35:24Z"
updated_at: "2026-12-30T22:43:14Z"
closed_at: "2026-12-26T20:12:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/340"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #340: Accept a kept job in the SessionEnd tests on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T19:35:24Z, https://github.com/tmathura/copilot-plugin-cc/issues/340

## Problem

Tests in `tests/runtime-hooks.test.mjs` that use `assertClosesTheCompanionsJob` fail now and then on Windows with `Expected values to be strictly equal`: the job `task-running` is still in the state, where the test expects `null`.

The job in the error is right: its status is `cancelled` and its `errorMessage` is `The Claude session ended.` The hook has 2 seconds for all stops (`STOP_WAIT_MS` in `plugins/copilot/scripts/session-lifecycle-hook.mjs`). When Windows needs longer to end the process, the hook keeps the cancelled job with its `pid`, so that a later cancel can stop it. That is the design. The test does not allow it.

Seen on 2026-12-26 in a full test run on Windows, on `main` at `f253ceb`, in two tests at once: "SessionEnd with a relative GIT_WORK_TREE, from a subfolder" and "SessionEnd with core.worktree in a folder of another repository, and a git whose start uses up the time limit". No other test run was active at the start. The same tests passed in the runs before it, and they never failed in CI.

## Expected behaviour

These tests pass when the stop needs longer than the hook waits. They still fail when the hook looks in another state folder than the companion.

## Solution requirements

- The helper accepts a job that is gone, or a job that is `cancelled`. A job that is still `running` fails the test, because then the hook did not find it.
- The check that the worker process ends stays.
- Look for the same wrong expectation in the other SessionEnd tests of the file, and change only those that have it.
- No sleep and no retry in a test. No change under `plugins/copilot/`.

## Acceptance criteria

- [x] A test run in which the hook keeps the cancelled job passes these tests.
- [x] A hook that looks in another folder still fails them.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the tests expect that the job is gone, but the hook keeps a `cancelled` job when a stop takes longer than it waits. Only the tests change.
- Different: Codex puts the check inline at each place, Copilot and Claude make one helper. Codex also names the test "after SessionEnd, a companion from before the close ...".
- Taken: the helper, and that fourth test.
- Taken from the plan review: another way to prove the change by hand, because with a wait of zero the hook stops nothing (Codex, Copilot); an extra job in the list of the fourth test still fails (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Rejected: the test with three jobs accepts a kept job too (Copilot; the removal is what it tests, and without it no test covers the removal after a real stop), the error text of the job is checked too (Copilot; only the hook cancels jobs in these tests), `findJob` hides a read error (Copilot; as today, and the check of the state folder runs first).

loop ended: no finding changed a requirement or a contract
