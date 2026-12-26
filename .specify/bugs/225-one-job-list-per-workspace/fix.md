# Bug Fix: A folder that is opened by another name gets a second job list

- **Slug**: 225-one-job-list-per-workspace
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The readable part of the name of a state folder now comes from the real path, and is cut at 64 characters. When that
folder does not exist, the plugin uses a folder of an older version with the same hash. When the new folder appears
before the list of folders is read, the new folder is used. The choice is kept while the process runs. Patch release
1.0.40.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/state.mjs` | modified | `resolveStateDir`, the new function `findStateDir` and the new map `stateDirs`; the map of the roots now holds only the real path |
| `tests/state.test.mjs` | tests added | thirteen tests, see below |
| `README.md` | modified | the difference from the Codex plugin |
| `docs/configuration.md`, `docs/operations.md` | modified | how the state folder is named, and which one is used when there are two |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.40 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.40 |

## Tests Added or Updated

All are in `tests/state.test.mjs`. No existing test changed.

- "a folder and a link to it have one state folder and one job list".
- "a folder with a name of 250 characters can save a job".
- "the state folder that an older version named after a link stays in use".
- "the state folder of the real name wins over an older one, which is not changed".
- "the state folder of the real name wins over an older one with jobs, also when it is empty".
- "of two older state folders, the one with the whole real name is used".
- "of two older state folders, the one with the whole real name in other letter case is used".
- "of two older state folders whose names differ only in letter case, the one with the exact real name is used" (only on
  Linux).
- "of two older state folders with link names, the first by name is used".
- "an update stays in the older state folder when the new one appears while it holds the lock".
- "the new state folder wins when it appears just before the list is read".
- "a folder with another hash, and a file or a link that ends in the hash, are not used as the state folder".
- "an error of the list of state folders comes out, and no folder is made".

The tests were written first. Nine of them came with the first fix. On the old code seven of these failed. The one on the
whole real name and the one on another hash, a file or a link pass before and after the fix: the old code never looked for
another folder. The tenth, on the new folder that appears just before the list is read, came with the early review. It
failed on the code of the first fix. The eleventh, on the whole real name in other letter case, came with code review
round 4. It failed on the code before that round. The twelfth, on two names that differ only in letter case, came in the
same round. It runs only on Linux, so it did not run on Windows. The thirteenth, on the folder of the real name with
no job, came with the PR review. It covers a bare folder, and a `state.json` with one closed session and no job. For each,
the first lookup is by the real path in one workspace and by the link in another. It passes on the present code, on
purpose: the code was right, but no test held this rule. It failed when `findStateDir` was changed for a moment so that a
folder with no job in its `state.json` did not win.

## Local Verification

`tests/state.test.mjs`, the build and the version check ran on 2026-12-26, after the new test of PR review round 1. The
other test files ran on 2026-12-26, after the change of code review round 4. The script of the assessment ran on
2026-12-25, before the change of the early review.

- `node --test tests/state.test.mjs` → 69 pass, 0 fail, 4 skipped (not for Windows)
- `node --test tests/runtime-hooks.test.mjs` → 38 pass, 0 fail
- `node --test tests/state-modes.test.mjs` → 18 skipped (not for Windows)
- `node --test tests/job-control.test.mjs tests/tracked-jobs.test.mjs` → 41 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.40."
- The script of the assessment: the folder and the junction to it have the same state folder. The folder with a name of
  250 characters has a state folder with a name of 81 characters, and its job is saved.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The assessment does not list `docs/configuration.md` and `docs/operations.md`. They say how the state folder is named
  and that a workspace has one, so they changed too.
- The map of the roots holds only the real path. The chosen folder is in a second map, because the choice also depends
  on the data folder.
- 2026-12-26, early review: the new folder can appear after the check that it does not exist, and before the list is read.
  For a workspace name of more than 64 characters, an older folder then won, and later processes used the new one. Now
  the new name wins when it is in the list. The whole real name comes next, then the first by name.
- 2026-12-26, code review rounds 1 to 3: round 1 found that an empty folder of the real name hides the jobs and the review
  gate setting of an older folder with a link name. The assessment accepts that a second folder is not used, but the change
  of round 1 let the plugin choose by what the folders hold. Then the choice could change later, and it depended on state
  files that can be busy or damaged. Rounds 2 and 3 found more such cases after each repair. So round 3 took the changes of
  rounds 1 and 2 back. The rule is again the one of the assessment: the folder of the real name wins when it exists. That
  choice reads no state file and does not change later. It concerns only a folder outside git that was opened by two names
  before 1.0.40. The changelog and `docs/operations.md` now say that an empty list wins too, and what to do.
- 2026-12-26, code review round 4: an older version could name the folder in other letter case than the real path. For a
  name of more than 64 characters, that folder was missed and one with a link name was used. Now an exact name
  comes first, then the whole real name in any letter case, then the first by name.
- 2026-12-26, PR review round 1: no test held the rule that the folder of the real name wins also when it has no job and
  an older folder has jobs. A test for it was added, and the code did not change.

## Follow-ups

None.
