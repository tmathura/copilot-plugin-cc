# Bug Assessment: A review with no changes still starts Copilot

- **Slug**: 508-stop-review-without-changes
- **Created**: 2027-01-01
- **Source**: text of issue #508
- **Verdict**: valid
- **Severity**: medium. Each such review uses Copilot's quota and time for an answer about nothing. No data is lost. The fault was there from the start.

## Report (summarized)

A review with no changes still starts Copilot. The context of the review says that it has 0 files, but nothing looks at that number. The command files
tell Claude to look for changes first, but also to run the review when in doubt. A direct call of the companion has no such check.

## Symptom

`/copilot:review` and `/copilot:adversarial-review` make a job and start Copilot when there is nothing to review. They must end at once with a message
such as "Nothing to review: the working tree diff is empty.", start no Copilot and leave no job in the list.

## Reproduction

Done on commit 97a3765f, on Windows, with the fake Copilot CLI of the tests:

1. Make a repo with one commit and no changes.
2. Run `review` and `adversarial-review` with `--scope working-tree`, `--scope branch` and `--scope auto`.
3. In all six runs, Copilot starts once and the job list has one job. `review` ends with exit code 0, as if there was a review.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs:handleReviewCommand()`: finds the target, then makes the job. Nothing looks for changes before or after.
- `plugins/copilot/scripts/copilot-companion.mjs:executeReviewRun()`: collects the changes inside the job and does not look at `fileCount`.
- `plugins/copilot/scripts/lib/git.mjs:resolveReviewTarget()`: with the scope `auto`, a clean working tree gives a branch review, which can be empty too.

## Root Cause Hypothesis

No code checks that the chosen target has a change. Confidence: high. The reproduction shows it for both commands and each scope.

## Proposed Remediation

**Preferred**: a new function `hasReviewChanges` in `lib/git.mjs` says if the target has a change:

- working tree: `isDirty` of `getWorkingTreeState`, which the scope `auto` uses already. A staged, an unstaged and a new file count, also a new file that
  the review skips, such as a link or a binary file. A new folder that is a git repo of its own does not count. The issue speaks of files, and such a
  folder is no file of this repo. The review gives Copilot only its name, so a review of it is about nothing. `auto` and its docs say so already;
- branch: `git diff --name-only` from the merge base to `HEAD` prints a name. It uses `buildBranchComparison` with
  `target.baseFullRef ?? target.baseRef`, as the review does, so that a tag with the name of the default branch does not count as the branch.

`handleReviewCommand` calls it after the check of the request and before it makes the job. With no change it throws
`Nothing to review: the <label of the target> is empty.`, for example "the working tree diff" or "the branch diff against main".

An empty review is an **error**: exit code 1, the message on stderr, and nothing on stdout, also with `--json`. `docs/companion-cli.md` says already that
exit code 0 is a success, and that an error text goes to stderr with no JSON. With exit code 0, a script could take an empty review for an approval.
A wrong scope ends in the same way today.

The two command files tell Claude to return stdout only, and stdout is empty here. So each of their two flows gets one line more: return the error text
when the command fails with no output, and say that no review ran. `/copilot:rescue` has such a line already.

The review gate stays as it is. It also reviews Claude's last message, so it must run in a repo with no changes too.

**Alternatives**:

- Exit code 0 and a new JSON object, such as `{"skipped": true}`. Not taken: it is a new output form, and each script that reads the verdict must learn it.
- Collect the whole review text before the job, and look at `fileCount`. Not taken: a folder that is a git repo of its own counts there as one file, and the
  job would no longer show the time of a long collection.
- Check in `executeReviewRun`. Not taken: the job exists by then, so an empty review would leave a failed job.

**Files likely to change**:

- `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`
- `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md`
- `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs`, `tests/commands.test.mjs`
- `docs/companion-cli.md` (what a script gets), `docs/architecture.md` ("Review target") and a row in the README table of differences from Codex
- the version (1.0.73) and `plugins/copilot/CHANGELOG.md`

No existing test must change: a trial of this check passed the 253 tests of the files that run reviews and jobs.

**Tests to add or update**:

- For both commands: a clean working tree with `--scope working-tree`, a branch with no change with `--scope branch` and with `--base`, and both clean with
  `auto`. Each ends with exit code 1, the message on stderr and nothing on stdout, with `--json` too. Copilot does not start, and no job is saved.
- Only a new folder that is a git repo of its own, with `--scope working-tree`: nothing to review.
- For both commands: a change with only a new text file, and one with only a new binary file, are still reviewed.
- A branch with a change, in a repo with a tag that has the name of the default branch and points to `HEAD`: still reviewed.
- The review gate still starts Copilot in a repo with no changes.
- Both command files tell Claude to return the error text.

The tests of an empty review, of the nested repo and of the command files fail before the fix. The other ones guard what must stay.

Then `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` must pass.

Refactor: none.

## Risks & Considerations

- A script that runs a review on a branch with no change gets exit code 1 now. It had exit code 0 from `review` before. The changelog says so.
- A base that git does not know now fails before the job is made, so it leaves no failed job. Its message and exit code stay the same.
- git runs once or twice more before a review. The review itself runs the same commands.
- A change that goes away between this check and the start of Copilot is still reviewed as empty. This is rare, and no check can close it.
- In the background, Claude says that the review started, and names `/copilot:status`, before the message comes. The list then has no job. The new line in
  the command files makes Claude say why when the command ends.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. The Codex plugin also starts a review with no changes, so this is a difference on purpose. It gets its row in the README with its
  reason (correctness).
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The check runs the same git commands with the same safe options as the review. Clean filters of the repo, such as Git LFS, still run, as in
  each review.
- V. Cross-platform: met. It uses the git helper that is there, with no shell.
- VI. Tested: met by the plan. The proof is still to come: the tests above at the merge, and the release run on Windows before the release.

Mode: bug triage
