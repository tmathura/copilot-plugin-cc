---
kind: "issue"
number: 81
title: "Split the runtime tests into smaller files so the suite runs in parallel"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-15T19:24:42Z"
updated_at: "2026-10-15T20:16:58Z"
closed_at: "2026-10-15T20:16:58Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/81"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,49]
---

# Issue #81: Split the runtime tests into smaller files so the suite runs in parallel

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-15T19:24:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/81

## Problem

`npm test` takes about 186 s. One file, `tests/runtime.test.mjs`, takes 183 s of it. `node --test`
runs files in parallel, but the tests inside one file run one after the other, and this file has 97
tests. 51 of them take more than 1 s each; the slowest takes 20 s.

The workflow runs the tests again after each fix and after each review round, so this cost repeats
many times per ticket.

## Expected behaviour

The tests in `tests/runtime.test.mjs` are spread over several smaller test files, so `node --test`
runs them at the same time. The local suite takes about 20 to 40 s.

## Solution requirements

- Split `tests/runtime.test.mjs` into several files by area, for example setup, review, task, job and
  cancel, and the gate and SessionEnd tests.
- Keep the gate and SessionEnd tests together in one file. Two of them check that work ends within
  5 s (`tests/runtime.test.mjs:2101`, `tests/runtime.test.mjs:2311`), and more parallel load can make
  them fail on the small CI runners.
- Move shared helpers (`isAlive`, `waitFor`, `runSetup`, `withCompanionEnv` and others) to a shared
  module in `tests/`, or keep them in the one file that uses them. Do not copy a helper into more
  than one file.
- Keep each file serial. Do not set `concurrency` inside a file: `withCompanionEnv`
  (`tests/runtime.test.mjs:1168`) changes `process.env` for the whole process while a test runs.
- Keep every test and every assertion as it is. Do not make a timing limit longer to make the split
  pass.
- Keep the upstream note at the top of each new file that holds tests from upstream.

## Acceptance criteria

- [ ] `tests/runtime.test.mjs` is split into several files, and the test count is still 285 (271
      pass, 14 skipped on Windows).
- [ ] No test or assertion was removed or made weaker, and no timing limit was changed.
- [ ] `npm test` takes less than 60 s on the owner's machine.
- [ ] CI passes on ubuntu, macOS and Windows on at least three runs of the PR.


Scope change, 2026-10-15: the five gate tests that stop a gate run (a short limit, past its limit twice, a killed companion, SIGTERM) move to their own file, and the review tests are cut in two. With all gate and SessionEnd tests in one file, that file alone takes about 75 s, so the 60 s limit cannot be met. The SessionEnd tests stay in one file with the other gate tests. The owner chose this in the hold comment of this issue (option 1).

***

**Comment** by `tmathura`, 2026-10-15T19:43:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/81#issuecomment-6200810886

workflow-auto: waits for the owner

**Why it stopped.** Two parts of this issue cannot both be met.

- "Keep the gate and SessionEnd tests together in one file."
- "`npm test` takes less than 60 s on the owner's machine."

Measured on the owner's machine (32 cores):

| Layout | `npm test` |
| --- | --- |
| Before (one `tests/runtime.test.mjs`) | 182.9 s |
| The five areas named in the issue (setup, review, task, jobs, gate + SessionEnd) | 75.8 s. The gate + SessionEnd file alone takes about 75 s (gate tests 62 s, SessionStart and SessionEnd 13 s). |
| Seven files: the review tests cut in two, and the five gate tests that stop a gate run in their own file | 42.3 s |

Every layout ran the same 285 tests (271 pass, 14 skipped). No test, assertion or time limit was changed. The five gate-stop tests (41 s together) are: "the whole gate hook, with a short limit ...", the two "a gate run past its limit ..." tests, "a gate whose companion is killed outright ..." and "a gate hook stopped with SIGTERM ...". In the seven-file layout the SessionEnd tests stay in one file with the other 14 gate tests.

Codex and Copilot reviewed the plan. Both said that moving the gate-stop tests out breaks the grouping rule, and that it puts process-killing tests next to the two 5 s SessionEnd tests. Only the owner can change that rule.

**Decision needed.** Choose one:

1. **Seven files (recommended).** Move the five gate-stop tests to `tests/runtime-gate-stop.test.mjs` and cut the review tests in two. `npm test` takes about 42 s. The issue gets a dated scope line. The PR runs CI three times and compares the test counts on each OS with `main`. It also checks the 5 s SessionEnd tests and the gate-stop time limits on all three runs.
2. **Keep gate + SessionEnd in one file.** Split the rest as the issue says (with the review tests cut in two). `npm test` takes about 75 s. The 60 s criterion changes to about 80 s.
3. **Something else.** Say what.

The work is in the branch `feature/81-split-runtime-tests-parallel`, in its worktree (not committed, not pushed). The worktree holds the seven-file layout and the `UPSTREAM.md` row.

To answer: write a comment on this issue that starts with `decision:`, then remove the `question` label. Only a comment from the owner's account counts.

***

**Comment** by `tmathura`, 2026-10-15T19:52:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/81#issuecomment-6200957539

workflow-auto: resumed. The owner chose option 1 (seven files) in the Claude Code session. The scope line is now in the issue body.
