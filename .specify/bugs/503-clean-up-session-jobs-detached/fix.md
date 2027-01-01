# Bug Fix: The end of a session can leave Copilot running

- **Slug**: 503-clean-up-session-jobs-detached
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The `SessionEnd` hook now only starts the cleanup as a detached process and exits. The cleanup has 12 seconds, so the stops can take longer
than the 1.5 seconds that Claude Code gives the hook. The close counts from the time of the hook, and a job of a companion that started after that
time stays. Patch release 1.0.65.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | `handleSessionEnd` starts the new mode `cleanup` and passes it the root found without git; `cleanupSessionJobs` takes `endedAt` and `rootAtEnd`; new time limits; file notice |
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `createJobRecord` saves `launchedAt`; file notice |
| `plugins/copilot/scripts/lib/process.mjs` | modified | `forceKillAfterWait` waits until the earlier of the deadline and `forceKillAfterMs`; comments |
| `plugins/copilot/scripts/lib/state.mjs` | modified | comments only |
| `plugins/copilot/hooks/hooks.json` | modified | no `timeout` for `SessionEnd` |
| `tests/runtime-hooks.test.mjs`, `tests/process.test.mjs` | added and changed tests | see below |
| `docs/operations.md` | modified | "End of a Claude session", "Cancel", the job fields, "Limits", "Troubleshooting" |
| `docs/architecture.md` | modified | the table of the modules, and the diagram in "Hooks" |
| `README.md` | modified | one row in "Differences from the Codex plugin" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.65 |

`launchedAt` is saved as `processStartedAtMs` gives it, with its fraction. So the cleanup compares the same kind of value as `assertSessionOpen`.

## Tests Added or Updated

In `tests/runtime-hooks.test.mjs`, but for the last new one. New:

- "SessionEnd returns within 1.5 s while a stop takes longer, and the job is then stopped and removed": written first. On the unchanged code it
  failed with `AssertionError [ERR_ASSERTION]: the hook took 2139 ms`.
- "a job that a resumed session starts before the cleanup stays, while the jobs of companions from before the end are stopped": also the arguments
  with spaces and shell characters, the working folder and the time of the close.
- "the cleanup of SessionEnd stops the jobs of companions from before the end, and no job from the same millisecond or later": the limits, with
  records that the test makes.
- "the cleanup of SessionEnd keeps a job whose processes cannot be stopped, with their pids".
- "SessionEnd fails with the error when its cleanup cannot start".
- "a session whose folder, .git or link is deleted before the cleanup runs is closed under the folder from before, and its job is stopped and
  removed": a linked worktree inside its repository that is deleted, or that loses only its `.git`, and a folder behind a link where the folder or only
  the link is deleted. Written first: each case failed, with a second state folder, for the outer repository or for the path of the link.
- "terminateProcessTree on macOS and Linux sends SIGKILL after forceKillAfterMs when its deadline is later", in `tests/process.test.mjs`. Written
  first: it failed with `6013 ms`, the deadline of the test.

Changed, as the assessment names them:

- The mode `cleanup` in place of the hook: the tests with a fake git (`endSessionWithGit`), the broken git, the held state lock, the workspace with no
  state yet, and the companion from before the close.
- The hook, and then a wait for the result: the two tests of the data folder, and the test with three jobs.
- The new limit of 12 seconds: "ends inside its budget when taskkill never ends".

Changed in the code review: the test with three jobs stops its processes also when it fails early.

## Local Verification

On Windows 11 only.

- `node --test tests/runtime-hooks.test.mjs` → 52 passed, 1 skipped (Windows does not allow its file name), exit 0
- `node --test tests/process.test.mjs tests/state.test.mjs tests/tracked-jobs.test.mjs` → 184 passed, 10 skipped, exit 0
- `npm run build`, `git diff --check` → exit 0
- `npm run check-version` → exit 0, before code review round 1; no version changed after it

## Deviations from Assessment

- The fake git that blocks now ends after 60 seconds, not after 10. The limit in `endSessionWithGit` grew to 20 seconds. With the old value, a cleanup
  that waits for that git would end in time, and the tests would no longer show that git has a limit.
- The test of the held state lock keeps a time limit, now 20 seconds: the 12 of the cleanup and the start of Node.
- "Troubleshooting" in `docs/operations.md` also says that a cleanup is a process of `session-lifecycle-hook.mjs`, because the reader looks for these
  processes there.
- 2027-01-01, code review round 1: the hook now finds the root of the session's folder with the file system, and passes it to the cleanup as one
  more argument. When that root is gone, the cleanup uses it in place of its own lookup (round 2 changes this rule). Without this, a folder that was deleted right after the end
  put the close under another folder, and the job ran on. The test of a resumed session checks the new argument.
- 2027-01-01, code review round 1: on macOS and Linux, the cleanup kills a process that ignores SIGTERM after 2 seconds, as before this ticket, and
  not after the 10 seconds for all stops. Windows does not change.
- 2027-01-01, code review round 1: the test of the slow stop makes its preload before it takes the start time.
- 2027-01-01, code review round 2: the cleanup no longer checks whether the root from the hook exists. It does the lookup of the hook again, and
  when the answer is another folder, it uses the root from the hook. So this also holds for a deleted worktree whose empty folder stays on Windows,
  because a job works in it, and for a link that is removed or changed.
- 2027-01-01, code review round 2: the test with three jobs stops its left processes in a teardown.

## Follow-ups

- Before the merge, as the assessment says: `npm test` 5 times in a row, `claude plugin validate .`, and trial 1 again with the fix.
