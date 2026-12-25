# Bug Fix: A cancel stops nothing when the job file cannot be written

- **Slug**: 283-stop-job-on-file-error
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

An error of the job file write no longer keeps the state entry from being saved. A cancel then stops the processes
of the job, and a background worker that stops early leaves its job `failed`. Patch release 1.0.36.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | only `updateJobRecord`: a `catch` around the `writeJobFile` call |
| `tests/runtime-jobs.test.mjs` | tests added | four tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.36 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.36 |

## Tests Added or Updated

All are in `tests/runtime-jobs.test.mjs`. No existing test changed.

- "a cancel stops both processes and saves its status when the job file cannot be written": both pids get a stop with
  their marks. At the first stop the state entry says `cancelled` and has both pids. After it, both are gone.
- "a cancel fails and stops nothing when the job state cannot be written": the job stays `running` with its pids.
- "a cancel without its job file keeps only the pid whose stop failed, and a second cancel stops only that one".
- "a worker that claimed its job marks it failed when the job file cannot be written": the write fails in the worker's
  own process, through a small module that it loads first.

The tests were written first. On the old code the three tests on the job file failed. Both cancels ended with the error
of the write, and the worker's job stayed `running`. The test on `state.json` passes before and after the fix, because
that behaviour does not change.

## Local Verification

- `node --test tests/runtime-jobs.test.mjs` → 22 pass, 0 fail
- `node --test tests/tracked-jobs.test.mjs` → 31 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.36."
- The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None.

## Follow-ups

None.
