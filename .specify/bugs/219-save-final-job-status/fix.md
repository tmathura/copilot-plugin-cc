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
| `plugins/copilot/scripts/lib/tracked-jobs.mjs` | modified | `updateRunningJob` gets `onFileError` and gives the state entry to `buildRecord`; the error message gives the path of the log; the job file error of a run that throws goes to the log after the update; file notice updated |
| `tests/tracked-jobs.test.mjs` | tests added | twelve tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.34 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.34 |

## Tests Added or Updated

All are in `tests/tracked-jobs.test.mjs`. No existing test changed.

- "a run with exit status 0 is saved as completed when its job file cannot be written", and the same with exit
  status 1 and `failed`: no process ids, the caller gets the result, the message names the log, and
  `renderStoredJobResult` shows the message.
- "the error message does not claim that the log has the result": the log cannot be written, and the message
  says only that the log can have the result.
- "the error message does not name a log when the job has none".
- "a log write that fills the disk does not stop the final status of a run that returns", and the same for a
  run that throws: the log write fails, and after it every rename fails too. The state entry still says
  `completed` or `failed` and has no process ids.
- "a run that throws is saved as failed without its job file, and the log says why", and the same "also without
  a log": the state entry keeps the runner's own error and has no process ids.
- "a job file that is empty does not lose the pid of a Copilot that still runs", and the same for a file that
  holds only `{}`: both records keep `copilotPid` and its mark.
- "a Copilot that still runs keeps its pid when its job file cannot be written", and the same for a damaged
  job file: the state entry says `failed` and keeps `copilotPid` and its mark, and the caller gets the runner's
  own error.

The first version of this fix came with seven of these tests, and all seven failed before it. In five of them,
the state entry still said `running`. In the two on a damaged job file that can be replaced, the new job file
did not have `copilotPid` (empty file) or the job's `id` (`{}`).

Review round 1 added the other four. The two tests on the full disk each failed before their part of the fix,
because the state entry still said `running`. The two on a job file that cannot be written already passed there.

Review round 2 added the test on a job without a log, which already passed before that change. It also changed
the expected message in four tests, and these failed until the message changed.

## Local Verification

- `node --test tests/tracked-jobs.test.mjs` → 25 pass, 0 fail
- `node --test tests/state.test.mjs` → 45 pass, 0 fail, 3 skipped (run on the first version of the fix)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.34."
- A script that shows both cases of the issue (run on the first version of the fix): before the fix, case 1 stayed `running` and the job file of case 2
  had no `copilotPid`. After the fix, case 1 is `completed` with no process ids, and both records of case 2 have
  `copilotPid`.
- The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

**2026-12-25**, after review round 1. The final output goes to the log after the final update, not before it.
On an almost full disk, a log write that fails halfway can use the last free space. Then `state.json` could not
be saved, and the job stayed `running`. The same holds for a run that
throws: the line on the job file error goes to the log after the update.

**2026-12-25**, after review round 2. The assessment names the log only when the log has the result. But the
final update comes before the log write, so it cannot know that. Round 1 added the path with a second update.
That update can fail on a full disk or come late when the state lock is busy, and then `/copilot:result` did not
name the log. Now there is one update, with a message that is true in both cases: "If the job log has it, it is
only there", with the path. A job without a log or without an output gets only the first sentence.

## Follow-ups

None.
