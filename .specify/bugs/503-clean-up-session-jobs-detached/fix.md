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
| `plugins/copilot/scripts/session-lifecycle-hook.mjs` | modified | `handleSessionEnd` starts the new mode `cleanup`; `cleanupSessionJobs` takes `endedAt`; new time limits; file notice |
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `createJobRecord` saves `launchedAt`; file notice |
| `plugins/copilot/scripts/lib/process.mjs`, `lib/state.mjs` | modified | comments only |
| `plugins/copilot/hooks/hooks.json` | modified | no `timeout` for `SessionEnd` |
| `tests/runtime-hooks.test.mjs` | added and changed tests | see below |
| `docs/operations.md` | modified | "End of a Claude session", "Cancel", the job fields, "Limits", "Troubleshooting" |
| `docs/architecture.md` | modified | the table of the modules, and the diagram in "Hooks" |
| `README.md` | modified | one row in "Differences from the Codex plugin" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.65 |

`launchedAt` is saved as `processStartedAtMs` gives it, with its fraction. So the cleanup compares the same kind of value as `assertSessionOpen`.

## Tests Added or Updated

All in `tests/runtime-hooks.test.mjs`. New:

- "SessionEnd returns within 1.5 s while a stop takes longer, and the job is then stopped and removed": written first. On the unchanged code it
  failed with `AssertionError [ERR_ASSERTION]: the hook took 2139 ms`.
- "a job that a resumed session starts before the cleanup stays, while the jobs of companions from before the end are stopped": also the arguments
  with spaces and shell characters, the working folder and the time of the close.
- "the cleanup of SessionEnd stops the jobs of companions from before the end, and no job from the same millisecond or later": the limits, with
  records that the test makes.
- "the cleanup of SessionEnd keeps a job whose processes cannot be stopped, with their pids".
- "SessionEnd fails with the error when its cleanup cannot start".

Changed, as the assessment names them:

- The mode `cleanup` in place of the hook: the tests with a fake git (`endSessionWithGit`), the broken git, the held state lock, the workspace with no
  state yet, and the companion from before the close.
- The hook, and then a wait for the result: the two tests of the data folder, and the test with three jobs.
- The new limit of 12 seconds: "ends inside its budget when taskkill never ends".

## Local Verification

On Windows 11 only.

- `node --test tests/runtime-hooks.test.mjs` → 51 passed, 1 skipped (Windows does not allow its file name), exit 0
- `node --test tests/tracked-jobs.test.mjs tests/state.test.mjs` → 126 passed, 4 skipped, exit 0
- `npm run build`, `npm run check-version`, `git diff --check` → exit 0

## Deviations from Assessment

- The fake git that blocks now ends after 60 seconds, not after 10. The limit in `endSessionWithGit` grew to 20 seconds. With the old value, a cleanup
  that waits for that git would end in time, and the tests would no longer show that git has a limit.
- The test of the held state lock keeps a time limit, now 20 seconds: the 12 of the cleanup and the start of Node.
- "Troubleshooting" in `docs/operations.md` also says that a cleanup is a process of `session-lifecycle-hook.mjs`, because the reader looks for these
  processes there.

## Follow-ups

- Before the merge, as the assessment says: `npm test` 5 times in a row, `claude plugin validate .`, and trial 1 again with the fix.
