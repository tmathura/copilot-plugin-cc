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
| `tests/helpers.mjs` | modified | `DIFF_ARGS` has `--submodule=log` |
| `README.md` | modified | "Differences from the Codex plugin" |
| `.specify/specs/005-copilot-plugin-port/`, `.specify/specs/108-copilot-reviews-whole-diff/` | modified | dated lines in `research.md` and `spec.md` |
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
- "formatGitFailure explains only a missing object": each message of git, with ids of 40 and 64 digits. Two other
  messages get no added sentence. One of them says "could not read", but has no id.
- "each git process of the plugin gets the environment that stops a fetch": git's own trace shows the variables,
  also for the two root lookups.
- Changed: "writeReviewPatches splits a branch diff into exact patches at each file and submodule header" expects
  the commit subject under the `Submodule` line, and no patch for a file in the submodule.

In `tests/commands.test.mjs`:

- "a size estimate that git refuses or that fails leaves the size unclear".
- Changed: "the review size estimates write no index and start no repository programs" expects `--no-lazy-fetch`.

## Local Verification

- Before the fix, the new tests ran on the old code, with two stand-in exports so that the test file loads. The
  test on the submodule's config failed with "diff.external program ran". The two tests on missing objects failed
  with "ssh program ran". The tests on the error text, on the environment and on the command files failed too.
- The fsmonitor test and the test on a partial clone that lacks nothing passed before the fix. They guard behaviour
  that was right already.
- Before the change of code review round 1, the tests on a missing tree, on a missing commit and on `formatGitFailure`
  failed, because the added sentence was missing. The test on a missing blob failed too, because the sentence had the old text.
  The "(commits not present)" check passed before the change.
- Commands run after code review round 1, on Windows with git 2.56.1: `node --test tests/git.test.mjs` → 92 tests, 91 passed,
  0 failed, 1 skipped; `node --test tests/commands.test.mjs` → 14 tests, 14 passed, 0 failed, 0 skipped;
  `npm run build` → passed; `npm run check-version` → all versions are 1.0.51; `git diff --check` → no problems.
- Run before that round only: `node --test tests/shared-settings.test.mjs` → 8 tests, 8 passed, 0 failed, 0 skipped.
- Manual check, before that round: the script that showed both cases in the assessment reports that no program started.
- Not run yet: the full test suite, the new tests on Linux, a git before 2.56, and a real review.

## Deviations from Assessment

- For a branch, the inline diff cannot fail first, because the size measurement and the diff stat need the same
  object. So the test of the inline diff uses a staged change.
- `runCommandChecked` in `process.mjs` now has no caller in the plugin. It stays, as in upstream.
- 2026-12-26, code review round 1: the added sentence of the error was missing when a tree or a commit is missing, because git
  then prints other words. It now comes for these too, in English.
- 2026-12-26, code review round 1: the sentence also says that a user who trusts the repo can run a plain `git diff` of
  the same changes once by hand. The review gate always runs in the current repo, so "use a full clone" alone did not help
  there. The sentence does not name the command of the error, because `git merge-base` fetches no missing commit.

## Follow-ups

- After the merge: the release steps in the assessment.
