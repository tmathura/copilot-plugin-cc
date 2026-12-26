# Bug Fix: A locked file of a removed job stays for good

- **Slug**: 226-delete-locked-files-later
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`state.json` now has a list `leftFiles` with the ids of removed jobs that may still have a file. Each update tries to
delete those files again, and takes an id out of the list when its files are gone. Patch release 1.0.59.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `updateState` saves the list before the deletes and once more when it got shorter; `loadState` reads it; `removeFileIfExists` also removes a link whose target is gone |
| `tests/state.test.mjs` | tests added | nine tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `docs/operations.md` | modified | what `state.json` holds, and what happens to a patch folder that cannot be deleted |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.59 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.59 |

## Tests Added or Updated

All are in `tests/state.test.mjs`. No existing test changed.

- "a job file that is in use when its job is removed goes with a later update", and the same for a log and for a patch
  folder. Each also checks that an update still saves while the file stays in use.
- "the files of more than 50 removed jobs that were in use all go with a later update".
- "the files of a listed job and of a job in no list stay when left files are deleted".
- "a link in the place of a left file is removed, and its target stays". It also covers a link whose target is gone.
- "an entry of the left files that is not a plain id deletes nothing and is dropped".
- "an update succeeds when the save after the deletes fails, and a later one empties the list".
- "the files of a removed job go with a later update when the process stops right after the save".

The tests were written first. All nine failed on the old code.

## Local Verification

- `node --test tests/state.test.mjs` → 83 pass, 0 fail, 3 skipped (not for Windows)
- `node --test tests/runtime-hooks.test.mjs` → 41 pass, 0 fail
- `node --test tests/job-control.test.mjs` → 10 pass, 0 fail
- `node --test tests/tracked-jobs.test.mjs` → 32 pass, 0 fail
- `node --test tests/state-modes.test.mjs` → 18 skipped (not for Windows)
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.59."
- `git diff --check` → exit 0
- The reproduction of the assessment, as a script: on the old code the job file is still there after a later update. On
  the new code it is gone.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

None in the behaviour. `removeJobFile` did the same as `removeFileIfExists`, so it was removed and its one call uses the
other function.

## Follow-ups

None.
