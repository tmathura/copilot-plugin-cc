# Bug Fix: A review with no changes still starts Copilot

- **Slug**: 508-stop-review-without-changes
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`review` and `adversarial-review` now look for a change in the chosen target before they make a job. With no change they stop with
`Nothing to review: the <label of the target> is empty.` and exit code 1. Patch release 1.0.73.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | the new `hasReviewChanges`; the file header names it |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `handleReviewCommand` calls it before the job; the file header names it |
| `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md` | modified | one line more in each of the two flows |
| `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs`, `tests/commands.test.mjs` | added tests | 18 |
| `docs/companion-cli.md`, `docs/architecture.md`, `README.md` | modified | what a script gets, what counts as a change, the difference from Codex |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.73 |

## Tests Added or Updated

No present test changed. The new tests ran before the fix: 11 failed and 7 passed, as the assessment says.

- `tests/runtime-review.test.mjs`, "`<command>` ends with an error, no Copilot and no job for ...", for both commands, without and with `--json`.
  The five cases are:
  - a clean working tree, next to a changed branch (`--scope working-tree`)
  - an unchanged branch, next to a changed working tree (`--scope branch`)
  - an unchanged branch and `--base`
  - a clean working tree, an unchanged branch and the scope `auto`
  - only a new folder that is a git repo of its own (`--scope working-tree`)

  Before the fix all ten failed: exit code 0, a review on stdout, one Copilot run and one job. Each stopped at its run without `--json`.
- `tests/runtime-review.test.mjs`, "`<command>` still runs for ...", for both commands: only a new text file, only a new binary file, and a changed
  branch whose `HEAD` has a tag with the name of the default branch. All six passed before the fix.
- `tests/runtime-hooks.test.mjs`, "the gate still starts Copilot in a repo with no changes". It passed before the fix.
- `tests/commands.test.mjs`, "both flows of a review return the error text when the command fails with no output". It failed before the fix: the
  line was not in `review.md`, the first file that it reads.

The first draft of the gate test failed before the fix, because it also counted a Copilot run from before the gate. It now counts only the
runs after the setup. No plugin code had changed by then.

## Local Verification

All on Windows.

- After the fix, only the new tests → exit code 0, 18 tests, 18 passed.
- `node --test --test-concurrency=4 tests/runtime-review.test.mjs tests/runtime-review-safety.test.mjs tests/runtime-hooks.test.mjs
  tests/runtime-gate-stop.test.mjs tests/commands.test.mjs tests/git.test.mjs` → exit code 0, 280 tests, 275 passed, 0 failed, 5 skipped.
- After that run, the new line of the background flow moved to the end of its list in both command files. Then
  `node --test tests/commands.test.mjs` → exit code 0, 22 tests, 22 passed.
- `npm run build` → exit code 0; `npm run check-version` → exit code 0, all versions are 1.0.73; `git diff --check` → no problems.
- The whole `npm test` and `claude plugin validate .` are not part of this step.

## Deviations from Assessment

- 2027-01-01: the new line in the command files says "there is no review result", not "no review ran". An error can also stop a review after its
  start, and then the command prints nothing on stdout too. `node --test tests/commands.test.mjs` passed after this change.
- 2027-01-01, code review round 1: each git call of `lib/git.mjs` now has `-c diff.relative=false`. With that git setting on, git leaves out
  changes outside the current folder. So a review from a subfolder could stop with "Nothing to review" although a file elsewhere had a change,
  and the scope `auto` chose the branch. Two new tests, "`<command>` still runs for a changed file outside the current folder, with
  diff.relative on", failed before this change with that message, and pass after it. `docs/architecture.md` and the changelog name it.

## Follow-ups

None.
