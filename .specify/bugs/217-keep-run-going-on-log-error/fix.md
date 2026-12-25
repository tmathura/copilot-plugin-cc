# Bug Fix: A healthy run fails when its job log cannot be written

- **Slug**: 217-keep-run-going-on-log-error
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

An error of a write to the job log no longer ends the run. The run goes on, and its progress updates are still
saved. A run that shows its progress on stderr shows the first log error there, once. Patch release 1.0.35.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | only `createProgressReporter`: each of the two log writes has its own `catch`, and `onEvent` always runs. The notice at the top of the file names the change |
| `tests/tracked-jobs.test.mjs` | tests added | six tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.35 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.35 |

## Tests Added or Updated

All are in `tests/tracked-jobs.test.mjs`. No existing test changed.

- "a run goes on and saves its progress when its log cannot be written": right after the event, the state entry
  has the phase and the session id. Then the job is `completed`, and the caller gets the result.
- "only the first log error is shown, and each event is still shown and passed on": three events, two different
  errors.
- "a failed log line does not lose the log block of the same event".
- "the error of an event with only a log block is shown".
- "the log gets the next line when it can be written again".
- "a reporter without stderr prints nothing when the log cannot be written".

The tests were written first. On the old code all six failed, because the error of the log write came out of the
reporter. The other 25 tests in the file passed.

## Local Verification

- `node --test tests/tracked-jobs.test.mjs` → 31 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.35."
- The reproduction from the assessment, with a folder as the log file: each of the three events is reported,
  `onEvent` gets all three, and the log error (`EISDIR`) is shown once.
- The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-25, review round 1: the code stays as it is. The changelog and the README now say that the message is about
  the progress lines. `runTrackedJob` writes the final output to the log itself and shows no error of that write, as
  before this fix. The run then still gives its result.

## Follow-ups

None.
