# Bug Assessment: The end of a session can leave Copilot running

- **Slug**: 503-clean-up-session-jobs-detached
- **Created**: 2026-12-31
- **Source**: pasted text (issue #503)
- **Verdict**: valid
- **Severity**: high

## Report (summarized)

Claude Code gives all `SessionEnd` hooks together 1.5 seconds, and a `timeout` in the hooks of a plugin does not raise that. Our hook plans 3.5
seconds, with up to 2 for the stops. On Windows one `taskkill` takes 0.7 to 1.5 seconds, and longer on a busy computer. So the hook can end before the
stops are done. The issue asks for a cleanup in a process of its own.

## Symptom

A Claude session ends while one of its jobs runs. The job is marked cancelled, but its Copilot can keep running. Expected: the hook returns within 1.5
seconds, and the processes are then stopped and the state is updated, also when a stop takes some seconds.

## Reproduction

Tried on 2026-12-31 on Windows 11 with Claude Code 2.1.358, on a computer with about 1000 processes. There, one `taskkill` of one process takes 1.5 to 2
seconds.

1. **A real session end.** `claude -p` with the plugin of `main`, and a running job of that session with two test processes in place of the companion
   and Copilot. Two of two trials left processes running. The hook ended after 2.1 seconds: `taskkill` was cut off by the hook's own limit
   of 2 seconds for all stops. In the first trial the Copilot process stayed, in the second one both.
2. **The limit of Claude Code.** A test plugin with a `SessionEnd` hook that works for 8 seconds. Claude Code cancelled it ("Hook cancelled"). Its last
   sign of life came after 2.3 seconds, the same with `timeout: 5` in `hooks.json` and without it.
3. **A detached child.** In trial 2 the hook had started a detached process. It ended together with the hook, because Claude Code stops the hook with its
   children. When the hook had exited before the cancel (after 10 ms, and after 600 ms), the same child worked on to its end, 8 seconds.
4. **The test suite.** "SessionEnd stops three running jobs within 5 s ..." fails on `main` on this computer, in each run. A log of each stop
   shows the same cause as trial 1.

An interactive session was not tried: these trials ran without a terminal.

## Suspected Code Paths

- `plugins/copilot/scripts/session-lifecycle-hook.mjs:31-39`: the time limits, made for a hook with 5 seconds.
- `plugins/copilot/scripts/session-lifecycle-hook.mjs` `handleSessionEnd`: waits for the whole cleanup.
- `plugins/copilot/scripts/session-lifecycle-hook.mjs` `cleanupSessionJobs`: takes the time of the close when it runs, and takes each job of the session.
- `plugins/copilot/scripts/lib/tracked-jobs.mjs` `createJobRecord`: a job does not say when its companion started.
- `plugins/copilot/hooks/hooks.json`: `timeout: 5` for `SessionEnd`, which Claude Code does not follow.

## Root Cause Hypothesis

The hook does slow work inside a time that is too short for it, and nothing goes on when that time is over. Two limits can cut the stops off: the hook's own 2
seconds (trials 1 and 4), and the 1.5 seconds of Claude Code (trial 2). A longer limit in the hook does not help, because Claude Code then stops the
hook. Confidence: high.

## Proposed Remediation

**Preferred**: the hook starts the cleanup as a detached process and exits at once.

1. `handleSessionEnd` takes the time (`endedAt`), and starts `session-lifecycle-hook.mjs cleanup <folder> <session id> <endedAt>` with `detached`, no
   stdio, `windowsHide`, and the script's own folder as working folder. It waits only until the process has started, so that a failed start is still an
   error of the hook. Then it calls `unref()`, so that the child does not keep the hook alive, and exits. It must not wait longer: a cancel of the hook would also stop the child (trial 3). With no session id
   it starts nothing.
2. The new mode `cleanup` runs `cleanupSessionJobs`. The close is saved with `endedAt`. The times in the cancelled jobs stay the real time of the
   cancel. If not, a job made after `endedAt` would end before it began.
3. The cleanup leaves each job alone that a companion started after `endedAt` made. For this, `createJobRecord` saves `launchedAt`, from the present
   `processStartedAtMs`. A record without it (an older version) counts by `createdAt`, and one with neither counts as older.
   The limit is the same as in `assertSessionOpen`: a start before `endedAt` counts as old, and one at the same millisecond or later as new. So each
   companion is either refused, or its job stays. The claim of a worker needs no change: the cleanup cancels the old jobs in the same locked update that
   saves the close, so a worker finds them cancelled.
   The time of the job alone is not enough: a companion from before the end can make its job after `endedAt` and before the cleanup saves the close. That
   job must be stopped, and a job of the resumed session must stay.
4. The time limits: 10 seconds for the stops, and 12 seconds for all. One slow `taskkill` took up to 2 seconds here, and the stop of Copilot
   starts after the stop of its companion, or after 1 second. 10 seconds leaves room for a computer that is much slower. git keeps its limit of 1 second:
   when it has no answer by then, the nearest folder with `.git` is used, which is right but for `core.worktree`, `GIT_DIR` and `GIT_WORK_TREE`.
5. `hooks.json`: no `timeout` for `SessionEnd`. Claude Code does not raise its limit for it, so the value misleads.

What stays: one locked update for the close and the cancel, the check of a reused pid, the kept record with its pids after a failed stop, and the notes in
the job.

**What gets worse**: an error of the cleanup after its start, such as a state lock that stays held for 12 seconds, has no place to be shown. Before, the hook
printed it. What such an error leaves behind is the same as before: the jobs keep their records with their pids. The same session shows them again
after `claude --resume`, and `/copilot:cancel <job id>` stops one from any session. The docs say this.

**Alternatives, not taken**:
- *Close the session in the hook, and only stop the jobs in the new process.* The close is then saved before the hook exits, and `launchedAt` is not needed. But the
  hook then waits for git (up to 1 second) and for the state lock, inside 1.5 seconds that it shares with the hooks of other plugins. When it is cut
  off, nothing is closed and nothing is stopped.
- *`async: true` in `hooks.json`.* The docs of Claude Code say that `claude -p` stops such a hook at its end.
- *Ask the user for `CLAUDE_CODE_SESSIONEND_HOOKS_TIMEOUT_MS`.* A plugin cannot set it.

**Files to change**: `plugins/copilot/scripts/session-lifecycle-hook.mjs`, `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `plugins/copilot/hooks/hooks.json`,
`tests/runtime-hooks.test.mjs`, `docs/architecture.md`, `docs/operations.md` (also the "Limits" table and the table of the job fields), `README.md` ("Differences from the Codex plugin", reason
"Correctness"), `plugins/copilot/CHANGELOG.md`, and the version files. Comments that speak of the hook's deadline (`lib/process.mjs`, `lib/state.mjs`) are
corrected where they are wrong after the change.

**New tests**, all in `tests/runtime-hooks.test.mjs`. The first one is written and seen to fail before any other code changes:

1. **A slow stop.** The hook as a program, with a running job whose stop takes 3 seconds: the hook exits with 0 within 1.5 seconds, while the job's processes
   still run. After that they are stopped, and the job is gone. A job of another session stays. Before the fix, the hook takes longer than 1.5 seconds.
   For the slow stop, a preload puts a wait in front of the real `taskkill`; on Linux and macOS the job ignores SIGTERM.
2. **A resumed session.** A preload holds the real cleanup process at its start and writes down its arguments and its working folder. The hook exits. Only then a
   real companion starts a job for the same session, and the test lets the cleanup go on. The new job stays and runs, and an older job is stopped and removed, so
   the cleanup did work. The saved close is exactly the time that the hook passed on, and that time lies between the start and the exit of the hook. The
   working folder is not the user's folder.
   The folder and the session id of this test hold spaces and shell characters, and reach the cleanup unchanged.
3. **An old companion.** In test 2, a real companion also starts before the hook and waits for its prompt on stdin. It gets the prompt after the hook has exited, so
   its job is made after `endedAt`. The cleanup stops and removes that job. Without a saved `launchedAt`, it would stay.
   Then the limits, with records that the test makes: a job with a `launchedAt` before `endedAt` and a `createdAt` after it is stopped, and its `completedAt` is not before its `createdAt`. A job
   with a `launchedAt` equal to `endedAt` stays. Records with no `launchedAt` count by `createdAt`. After the close, a companion from before `endedAt` is
   refused (the present test of this runs through the cleanup).
4. **A failed stop, through the program.** The preload lets `taskkill` fail (on Linux and macOS, the signal). The cleanup ends, and the job keeps its record and its
   pids.
5. **The cleanup cannot start:** the hook exits with 1 and names the error.
6. **The cleanup starts and then fails:** the test of the held state lock runs the cleanup, which exits with 1 and changes nothing.

**Existing tests that change.** The issue asks for a hook that no longer waits, so a test that reads the result right after the hook, or that checks the
old limits, checks what goes away. What each one proves stays:

- *The program is the cleanup, not the hook.* The tests of the git lookup (through `endSessionWithGit`), of the held state lock, of the workspace with no state yet, of
  the companion from before the close, and of the broken git run the mode `cleanup`. Their checks stay, but the limit in `endSessionWithGit` grows, and
  the texts "within 5 s" go.
- *Wait for the result.* The two tests of the data folder and the test with three jobs run the hook and then wait. The last one also loses its check of
  5 seconds, and its wait for the stops grows to the new limit.
- *New limit.* "ends inside its budget when taskkill never ends" checks 12 seconds in place of 3.5.

**Refactor**: none.

**Checks before the merge**: `npm test` 5 times in a row on Windows, `npm run build`, `npm run check-version`, `claude plugin validate .`, and trial 1
again with the fix.

**Release**: patch, 1.0.65.

## Risks & Considerations

- The cleanup runs up to 12 seconds after the session. It works in the plugin's folder, so Windows cannot delete that folder in this time.
- In a container that ends with `claude -p`, the system can stop the cleanup too. Then the jobs end with the container.
- `launchedAt` is a new field in the job records, and so in the `--json` output that shows them. No present field changes.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The hook differs from upstream for correctness, and the README row says so. The hook names and the file names stay.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. No Copilot call changes.
- **IV. Safe by default**: met. The process starts without a shell, with an argument array, and test 2 covers spaces and shell characters in it. It writes only
  the plugin's own state. The check of a reused pid before each stop does not change.
- **V. Cross-platform**: met. The same path on each system. The trials ran on Windows only; the tests also run on Linux in CI.
- **VI. Tested, including failure paths**: met. Tests cover a slow stop, a failed stop, a held lock, a cleanup that cannot start, and a resumed session. A
  cleanup that dies after its start is seen by nobody; "What gets worse" says what it leaves behind.

Mode: bug triage
