# Bug Fix: A finished job stays running when its job file cannot be written

- **Slug**: 219-save-final-job-status
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The final status of a job is now saved in `state.json` also when its job file cannot be written. When a run
fails and its Copilot still runs, the new job file takes the id of that process from the state entry. Patch
release 1.0.34.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `updateRunningJob` gets `onFileError` and gives the state entry to `buildRecord`; the final output goes to the log before the final update; file notice updated |
| `tests/tracked-jobs.test.mjs` | tests added | seven tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.34 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.34 |

## Tests Added or Updated

All are in `tests/tracked-jobs.test.mjs`. No existing test changed.

- "a run with exit status 0 is saved as completed when its job file cannot be written", and the same with exit
  status 1 and `failed`: no process ids, the caller gets the result, the message names the log, and
  `renderStoredJobResult` shows the message.
- "the error message does not name the log when the log does not have the result".
- "a run that throws is saved as failed without its job file, and the log says why", and the same "also without
  a log": the state entry keeps the runner's own error and has no process ids.
- "a job file that is empty does not lose the pid of a Copilot that still runs", and the same for a file that
  holds only `{}`: both records keep `copilotPid` and its mark.

All seven failed before the fix. In the first five, the state entry still said `running`. In the last two, the
new job file did not have `copilotPid` (empty file) or the job's `id` (`{}`).

## Local Verification

- `node --test tests/tracked-jobs.test.mjs` → 20 pass, 0 fail
- `node --test tests/state.test.mjs` → 45 pass, 0 fail, 3 skipped
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.34."
- A script that shows both cases of the issue: before the fix, case 1 stayed `running` and the job file of case 2
  had no `copilotPid`. After the fix, case 1 is `completed` with no process ids, and both records of case 2 have
  `copilotPid`.
- The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
