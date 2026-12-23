---
kind: "issue"
number: 103
title: "Make the SessionEnd stop test pass reliably on Windows CI"
state: "open"
state_reason: null
labels: ["enhancement","question"]
author: "tmathura"
created_at: "2026-10-20T10:03:10Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/103"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #103: Make the SessionEnd stop test pass reliably on Windows CI

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T10:03:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/103

## Problem

The test "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs" (`tests/runtime-hooks.test.mjs:358`) fails now and then on Windows.

- In CI, on PR #102 (#78), job `CI (windows-latest)`, run 39403301635 attempt 1: `Condition not met within 2000 ms` at `tests/runtime-hooks.test.mjs:401`, the wait for every stopped pid to be gone (`waitFor(() => pids.every((pid) => !isAlive(pid)), 2000)`). The hook itself ended within its 5 s limit. The rerun of the same job passed. PR #102 changed no code on this path.
- Locally (Windows 11), on 2026-10-20, it failed twice in full `npm test` runs that came right after `npm ci`, and passed when run alone and in later full runs. In the same way, "above the inline limit, the gate passes the patch folder to Copilot and removes it after success and failure" (`tests/runtime-hooks.test.mjs:250`) failed once.

#72 fixed an earlier timing failure of the same test (the 5 s limit). This failure is at the next step. Two causes are possible, and neither is shown yet: a stopped process takes more than 2 s to go away on a busy Windows runner, or Windows gives one of the recorded pids to a new process, so `isAlive` sees a live pid that is not the test's process (the same pid reuse that the v1.0.15 release run met).

A flaky test hides real failures and costs a CI rerun.

## Expected behaviour

The test passes on every run on Windows, macOS and Linux, and it still fails when a process that the hook should stop stays running.

## Solution requirements

- Find which of the two causes it is, from the code and a reproduction under load, before changing anything.
- Do not weaken what the test checks: every stopped job's processes must be gone, and only those jobs are removed.
- If the cause is pid reuse, check a pid together with its process start time, or another identity check, not the pid alone.
- No plugin change unless the cause is in the plugin; then it is a patch release.

## Acceptance criteria

- [ ] The cause is named in the PR, with evidence.
- [ ] The test passes in 20 full `npm test` runs in a row on Windows, also right after `npm ci`.
- [ ] The test still fails when one of the processes is left running on purpose.
- [ ] CI passes on ubuntu, macOS and Windows.

***

**Comment** by `tmathura`, 2026-10-21T08:51:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-6311972542

Review notes from a code read on 2026-10-21 (main at 960d3c1). Not reproduced under load; this is from the code and the evidence in the body.

**A third cause fits the evidence better than the two named.** The hook does not fail when a stop runs out of time: it keeps the job with its pids (`session-lifecycle-hook.mjs:139-146`, the `stoppedPids` branch) and still exits 0. The failing assertion is line 401, which runs before the lines 403-405 check that the jobs are gone. So "Condition not met within 2000 ms" is also exactly what a *taskkill that did not finish* looks like. The stop window is `STOP_WAIT_MS` = 2000 ms, shared by five parallel `taskkill /PID n /T /F` runs (the SIGKILLed companion returns "not found" fast). Each gets `timeoutMs = deadline - now` (`process.mjs:281`), and an `ETIMEDOUT` with the root still alive throws and keeps the pid (`process.mjs:318-334`). The comment at `process.mjs:292` budgets about 1 s per taskkill on an idle machine. A loaded runner, or Defender scanning a fresh `node_modules`, fits "right after `npm ci`". The other test that failed at the same time (line 250) is also a timing test.

**"A stopped process takes more than 2 s to go away" is unlikely as written.** `taskkill /F` is `TerminateProcess`, and `process.kill(pid, 0)` on Windows checks `GetExitCodeProcess`, which reports the exit at once. What is slow is the taskkill *run time*, not the exit.

**Pid reuse is real here, and the test itself causes it.** While the hook kills 8 processes, the test starts the `resumed` and `other` companions, each a node companion plus worker, fake copilot and its child, so about 8 new processes. A new process that gets an old pid makes `isAlive` true for the rest of the wait.

**To tell the causes apart with one test change:** on failure, print `readJobs(tasks.dataDir)` and `isAlive(pid)` per pid. Jobs still present with pids means the taskkill timeout. Jobs gone but a pid alive means reuse. In both cases the plugin behaves as designed, so the fix is in the test (a longer wait, or a pid plus start-time check), unless you decide the shared 2 s stop window is too short for real sessions with several background jobs.

***

**Comment** by `tmathura`, 2026-10-26T18:44:24Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-6424463248

Seen again on 2026-10-26: the CI run on `main` for the #141 merge commit 9279e55 (run 40379878474, attempt 1, job `CI (windows-latest)`) failed in "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs". PR #142 changed no code on this path (workflow skills and a new script only). The same job passed on the PR's own run.

***

**Comment** by `tmathura`, 2026-10-26T22:50:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-6429196074

workflow-auto: waits for the owner

**Why it stopped.** The issue asks to find the cause from the code and a reproduction under load before anything changes. The reproduction did not give the evidence:

- The one test alone, 6 copies at once, 30 runs: 0 failures.
- Full `npm test` suites, 3 at once, right after `npm ci` each round: 1 failure in 15 runs (its output was not kept, so the failing test is unknown), then 0 failures in 24 more runs. The test carried a local diagnostic that prints, on failure, each live pid with its name and start time, and the jobs left with their pids.
- Full suites 6 at once: stopped by Claude Code because the machine ran low on memory, with no result.

So neither cause (pid reuse, a slow stop, or the taskkill timeout named in the review notes above) is shown yet. Branch `feature/103-sessionend-stop-test-windows` exists with no commits; the diagnostic edit was undone.

**Decision needed.** Options:

1. **Land the diagnostic first (recommended).** A test-only PR that keeps every check and only makes the line-401 failure message print the live pids with their image name and start time (through `tasklist`, not PowerShell), and the jobs left with their pids. The next CI failure then names the cause; this issue stays open for the fix.
2. **Fix both causes without proof:** a pid plus start-time check, and the existing 10 s helper wait in place of 2 s. Closes the flake sooner, but the PR cannot name the cause, as the acceptance criteria ask.
3. **Leave it** until the flake shows again; the CI rerun rule already covers one failure.

Answer with a comment that starts with `decision:` and then remove the `question` label. Only a comment from the owner counts.

***

**Comment** by `tmathura`, 2026-10-26T23:56:56Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-6430187911

Seen again on 2026-10-27: the CI run on `main` for the #107 merge commit 48df75f (run 40422272973, attempt 1, job `CI (windows-latest)`) failed in "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs". PR #144 changed the Copilot event reader in `prompt-mode.mjs`, not the SessionEnd path. That makes 2 failures in the last 3 merge runs on `main`.

***

**Comment** by `tmathura`, 2026-12-22T22:55:01Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-7970874692

Seen again on 2026-12-22, twice in a row: PR #230 (#184), run 51188945261, job `CI (windows-latest)`, attempts 1 and 2. Both failed in "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs", with `Condition not met within 2000 ms` at `tests/runtime-hooks.test.mjs:419` (the wait for every stopped pid to be gone). The Linux and macOS jobs of the run passed. The PR changes only workflow text, and the same job passed on its previous commit (run 51186854044).

One rerun was not enough this time, so the test blocked a finished PR until the owner allowed more reruns.

***

**Comment** by `tmathura`, 2026-12-23T16:14:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-7999812355

Seen again on 2026-12-23, twice in a row: PR #240 (#199), run 51371545266, job `CI (windows-latest)`, attempts 1 and 2. Both failed in "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs", with `Condition not met within 2000 ms` at `tests/runtime-hooks.test.mjs:419`. Attempt 3 passed with no change. The PR changes only workflow text and `tests/shared-settings.test.mjs`, and the same job passed on its previous commit (run 51369353280).

This is the second PR in two days that the test blocked after its one rerun.

***

**Comment** by `tmathura`, 2026-12-23T23:10:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/103#issuecomment-8012484258

Seen again on 2026-12-23 in the CI of #259, which changed only rule text: the Windows job failed in "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs" (https://github.com/tmathura/copilot-plugin-cc/actions/runs/51452959522). The next push passed.
