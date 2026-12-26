# Bug Fix: the git config of a submodule or of a partial clone can start a program during a review

- **Slug**: 337-fix-third-security-advisory
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A review now asks git for `--submodule=log`, so git starts no second diff in a changed submodule. Each git
process of the plugin gets `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`, so git fetches no missing
object. Patch release 1.0.51.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/git.mjs` | modified | `PATCH_OPTIONS`, `gitEnv()` and `formatGitFailure()`; file notice updated |
| `plugins/copilot/scripts/lib/workspace.mjs` | modified | the root lookup uses `gitEnv()`; file notice updated |
| `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md` | modified | `--no-lazy-fetch` in the four git commands; what to do when git refuses it or a command fails |
| `tests/git.test.mjs` | added and changed tests | file notice updated |
| `tests/commands.test.mjs` | added test | `SAFE_GIT` has the new option; file notice updated |
| `tests/runtime-hooks.test.mjs` | added test | the review gate's reason for a missing object |
| `tests/helpers.mjs` | modified | `DIFF_ARGS` has `--submodule=log` |
| `README.md` | modified | "Differences from the Codex plugin" |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.51 |

## Tests Added or Updated

In `tests/git.test.mjs`. Each test with a stand-in program ends with a plain git command that starts it, but for
the partial clone that lacks nothing.

- "a review starts no diff program from the config of a changed submodule": `diff.external`, a
  `diff.<driver>.command` and a `textconv` program, for the branch and the working tree, inline and with patch files.
- "a review of a dirty submodule starts no fsmonitor hook from the submodule's config".
- "a review fetches no missing object of a submodule": the submodule lacks a commit and a blob. The review of
  the branch says "(commits not present)".
- "a review of a partial clone that has each object it needs works".
- "a review fetches no missing object, and its error says what to do": the size measurement, the inline diff and
  the patch files, also when the caller's environment allows the fetch. Another failure gets no added sentence.
- "a review fetches no missing tree of the base, and its error says what to do", and the same test for a missing commit.
- "a review of a staged change fetches no missing tree of HEAD, and its error says what to do", and the same test for a missing commit.
- "formatGitFailure explains only a missing object": each message of git, with ids of 40 and 64 digits, and the two
  messages that name `HEAD`. Four other messages get no added sentence. One of them says "could not read", but has no id.
  Two others say "bad object", with an id and with the name `HEADER`.
- "each git process of the plugin gets the environment that stops a fetch": git's own trace shows the variables,
  also for the two root lookups.
- "the empty GIT_ALLOW_PROTOCOL stops a fetch by itself": a git diff that needs a missing blob runs without
  `GIT_NO_LAZY_FETCH`. Git refuses the fetch. Without both variables, the stand-in program starts.
- Changed: "writeReviewPatches splits a branch diff into exact patches at each file and submodule header" expects
  the commit subject under the `Submodule` line, and no patch for a file in the submodule.

In `tests/commands.test.mjs`:

- "a size estimate that git refuses or that fails leaves the size unclear".
- Changed: "the review size estimates write no index and start no repository programs" expects `--no-lazy-fetch`.

In `tests/runtime-hooks.test.mjs`:

- "the gate blocks on a missing object, and its reason leaves the fetch to the user": the reason says that only the user can
  decide, and it offers no command that fetches the object.

## Local Verification

- Before the fix, the new tests ran on the old code, with two stand-in exports so that the test file loads. The
  test on the submodule's config failed with "diff.external program ran". The two tests on missing objects failed
  with "ssh program ran". The tests on the error text, on the environment and on the command files failed too.
- The fsmonitor test and the test on a partial clone that lacks nothing passed before the fix. They guard behaviour
  that was right already.
- Before the change of code review round 1, the tests on a missing tree, on a missing commit and on `formatGitFailure`
  failed, because the added sentence was missing. The test on a missing blob failed too, because the sentence had the old text.
  The "(commits not present)" check passed before the change.
- Before the change of code review round 2, the test on the review gate failed, because the error had the old text. The tests on
  a missing object, tree and commit and on `formatGitFailure` failed for the same reason. With the new text and the old
  pattern, the two tests on `HEAD` and the one on `formatGitFailure` still failed, because the added sentence was missing.
- The new test of code review round 3 passed at once, because the code did not change in that round.
- Commands run after code review round 3, on Windows with git 2.56.1: `node --test tests/git.test.mjs` → 95 tests, 94 passed,
  0 failed, 1 skipped; `npm run build` → passed; `git diff --check` → no problems.
- Last run after code review round 2: `node --test tests/runtime-hooks.test.mjs` → 42 tests, 42 passed, 0 failed, 0 skipped;
  `node --test tests/commands.test.mjs` → 14 tests, 14 passed, 0 failed, 0 skipped;
  `npm run check-version` → all versions are 1.0.51.
- Run before code review round 1 only: `node --test tests/shared-settings.test.mjs` → 8 tests, 8 passed, 0 failed, 0 skipped.
- Manual check, before code review round 1: the script that showed both cases in the assessment reports that no program started.
- Not run for these notes: the full test suite (`test.md` has that run), a git before 2.56, and a real review. The new tests also
  passed on Linux, in the CI run of the PR.

## Deviations from Assessment

- For a branch, the inline diff cannot fail first, because the size measurement and the diff stat need the same
  object. So the test of the inline diff uses a staged change.
- `runCommandChecked` in `process.mjs` now has no caller in the plugin. It stays, as in upstream.
- 2026-12-26, code review round 1: the added sentence of the error was missing when a tree or a commit is missing, because git
  then prints other words. It now comes for these too, in English.
- 2026-12-26, code review round 1: the review gate always runs in the current repo, so "use a full clone" alone did not
  help there. The error then offered a plain `git diff` that fetches the object.
- 2026-12-26, code review round 2: that offer is gone. The review gate gives the error to Claude, so Claude could run the
  command and start the program that this fix blocks. The error now says that only the user can decide this. The README gives
  the user one command, `git fetch --refetch --no-filter origin`. It repaired a missing blob, tree and commit, for a branch and for
  staged changes. A plain `git diff` does not help with a staged change.
- 2026-12-26, code review round 2: the added sentence also comes when the tree or the commit of `HEAD` is missing.
- 2026-12-26, code review round 3: the README command names the remote. Without it, git asks the upstream of the current
  branch, which can be another remote or the local repo. The README also names the command that turns the review gate off.
- 2026-12-26, code review round 3: a new test shows that the empty `GIT_ALLOW_PROTOCOL` stops the fetch by itself. That is
  what protects a review on git before 2.45.
- 2026-12-26, PR review: the two old spec folders that the assessment names are not changed. The constitution says that the
  spec folder of a merged feature is history.
- 2026-12-26, PR review: the README says how to get the objects of a branch that a plain `git fetch` does not get, and
  names `--base <old commit>` for the review of a submodule's new commits.
- 2026-12-26, PR review: the stand-in programs of the tests also start when the path of the temp folder has a space.

## Follow-ups

- After the merge: the release steps in the assessment.
