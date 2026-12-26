# Bug Fix: A --cwd folder that does not exist gives a wrong answer

- **Slug**: 327-check-working-folder
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`resolveCommandCwd` now looks at the folder of `--cwd`. When the path does not exist or is not a folder, the command
stops with an error that names the full path, and exit code 1. It starts no Copilot and saves nothing. The worker of a
background task does not make this check. `status`, `result` and `cancel` still accept a deleted folder that has jobs
of its own and lies in no other repo. Patch release 1.0.63.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | the check in `resolveCommandCwd`, `hasOwnJobs` for a deleted folder, one line in `handleTaskWorker`, and the notice of changes from upstream |
| `tests/runtime-cwd.test.mjs` | added | seven tests, see below |
| `README.md` | modified | the `--cwd` text in "Usage", and one row in "Differences from the Codex plugin" |
| `docs/companion-cli.md` | modified | the rules of `--cwd` |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.63 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.63 |

## Tests Added or Updated

No existing test changed. All new tests are in `tests/runtime-cwd.test.mjs`:

- "each command refuses a --cwd that is missing or is a file, and starts and saves nothing": one table with 20 cases.
- "a missing --cwd folder is named before a missing prompt file".
- "a relative --cwd is resolved from the current folder, and an empty one means the current folder".
- "a worker whose --cwd subfolder is gone still runs its job, in the root of the repo".
- "status, result and cancel still reach the jobs of a deleted folder outside git, and a task refuses it", and the
  same test for a linked worktree next to its repo. They also check that a missing folder with no jobs, and a file at
  the path of the deleted folder, still give the error.
- "status, result and cancel refuse a deleted folder that has saved settings but no jobs".

The first four tests were written first. On the old code, all 20 cases of the table and the test with the prompt file failed. Each
one stopped at its first check, the error text, so the later checks of a case did not run on the old code. The old code
gave these answers:

- the two reviews: "git is not installed. Install Git and retry.";
- `setup`, `status` and `task-resume-candidate`: no error;
- `result` and `cancel`: no jobs found;
- `task --write`: Copilot ran;
- `task --background`: the worker could not start, with `ENOENT` for `node`;
- the missing prompt file: `ENOENT` for the prompt file.

The test with the relative folder and the worker test pass before and after the fix, because they keep today's
behaviour. The worker test failed when the
worker made the check too. This was tried by hand and then undone.

The two tests for a deleted folder were written before the change of the early review. They failed on the check as it
was then: `status`, `result` and `cancel` all gave the error of the folder.

The test with the saved settings was written before `hasOwnJobs` looked at the jobs. It failed on the error text:
`status` gave no error, and `result` and `cancel` said that there are no jobs.

## Local Verification

- `node --test tests/runtime-cwd.test.mjs` → 27 pass, 0 fail (the 20 cases count as tests)
- `node --test tests/runtime-setup.test.mjs` → 12 pass, 0 fail, 2 skipped (not for Windows)
- `node --test tests/runtime-task.test.mjs` → 31 pass, 0 fail
- `node --test tests/runtime-jobs.test.mjs` → 43 pass, 0 fail
- `node --test tests/commands.test.mjs` → 19 pass, 0 fail
- `node --test tests/shared-settings.test.mjs` → 8 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.63."
- `git diff --check` → exit 0
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- The tests are in the new file `tests/runtime-cwd.test.mjs`, not in `tests/runtime-setup.test.mjs`. They cover all
  commands, not only `setup`.
- 2026-12-26, an early review: `status`, `result` and `cancel` accept a folder that does not exist when no repo lies
  around it and it has saved jobs. The reason: the jobs of such a folder are saved under its own path, so no other
  `--cwd` reaches them. With the first check, a finished answer could not be read and a running Copilot could not be
  cancelled. The assessment looked only at a deleted subfolder of a repo. A second early review found that a state
  file without jobs was enough, so the check now looks at the saved jobs. A limit stays, as on `main`: the jobs of a
  deleted folder are found only by its real path, with no link in it and, on Windows, with the letter case of the disk.

## Follow-ups

None.
