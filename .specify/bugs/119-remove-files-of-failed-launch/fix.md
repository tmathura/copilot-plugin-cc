# Bug Fix: A background launch that fails leaves its files

- **Slug**: 119-remove-files-of-failed-launch
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

When a background launch fails before its job is in the job list, the plugin now removes the job file and the log of that job.
Each file is removed on its own, and the user still sees the launch error. Patch release 1.0.58.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `enqueueBackgroundTask`: one `try` around the steps up to the save of the job list; the notice at the top |
| `tests/runtime-jobs.test.mjs` | tests added | two tests, see below |
| `README.md` | modified | the difference from the Codex plugin, in the entry on background tasks |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.58 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.58 |

## Tests Added or Updated

Both are in `tests/runtime-jobs.test.mjs`. No existing test changed.

- "a background launch that fails before its job is in the list leaves no files". It has seven cases: a closed session, a held
  lock, a `state.json` that cannot be read, and a failure of the first line of the new log, the "Queued" line, the job
  file or the save. Each case checks the error, that no worker starts, and that `jobs/` is as it was.
- "a file of a failed launch that cannot be removed does not keep the other file or hide the launch error". It has one
  case for the job file and one for the log.

Before each failed launch, both tests make a launch that works and check that it has both files.

The tests were written first. All nine cases failed on the old code, because the files of the failed launch stayed.

## Local Verification

- `node --test tests/runtime-jobs.test.mjs` → 40 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.58."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: the old code leaves a `.json` and a `.log` file of a job that no list
  names. The new code gives the same error and leaves no file.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The assessment names `tests/runtime-background-cancel.test.mjs` or the file with the launch tests. The first one does
  not exist, so the tests are in `tests/runtime-jobs.test.mjs`.
- 2026-12-27, PR review round 1: only texts changed. The README and the changelog say that a file that cannot be deleted stays.
  The notice in the companion, the name of the first test and this file now say "before its job is in the list". A worker that
  cannot start comes after that save, and its files stay.

## Follow-ups

None.
