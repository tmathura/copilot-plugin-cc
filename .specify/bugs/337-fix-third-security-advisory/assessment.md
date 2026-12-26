# Bug Assessment: the git config of a submodule or of a partial clone can start a program during a review

- **Slug**: 337-fix-third-security-advisory
- **Created**: 2026-12-26
- **Source**: pasted text (issue #337 and the draft advisory GHSA-xgvp-p35f-64c7 that it names)
- **Verdict**: valid
- **Severity**: high, as in the advisory

## Report (summarized)

A repo whose own git config is prepared can start a program with the user's rights during a review, in two ways:

1. **Config of a submodule.** The review runs `git diff --submodule=diff`. For a changed submodule, git starts a second diff in it. That one
   reads the submodule's own config, and `--no-ext-diff` and `--no-textconv` do not reach it. So `diff.external`, `diff.<driver>.command` or
   a `textconv` program that is set there starts.
2. **Missing object of a partial clone.** The config can mark a remote as one that gives missing objects later. When a diff needs such an
   object, git fetches it. With an `ssh://` URL it starts the program that `core.sshCommand` names.

A normal `git clone` copies none of this config.

## Symptom

A review starts a program that the config of the reviewed repo names. A review must start none, but for the clean filters that the README
names, also for a submodule.

## Reproduction

Done on 2026-12-26 on Windows 11 with git 2.56.1, on the code of version 1.0.50, with stand-in programs that write a marker file:

1. A repo with a submodule that changed on the branch, and `diff.external` in the submodule's own config. The marker exists after a branch
   review and after a review of the working tree.
2. A repo with one blob of the base missing, and a promisor remote with an `ssh://` URL and `core.sshCommand`. The marker exists after a branch
   review. It also exists after `git diff --shortstat '<base>...HEAD'`, the size check that the two review command files ask for.

Also tried: `git status`, `git diff --shortstat`, `--stat` and `--name-only`, and `--submodule=log` and `--submodule=short` start no program from
the submodule's config. `-c protocol.allow=never` does not stop case 2, because the repo can set `protocol.ssh.allow`. `GIT_NO_LAZY_FETCH=1`,
an empty `GIT_ALLOW_PROTOCOL` and `git --no-lazy-fetch` each stop it.
A clean filter in the submodule's own config starts in a review of the working tree (`git status` and `git diff`), as the one of the main repo does.

The source of git shows that `--no-lazy-fetch` exists from 2.45.0 on, and that the variable stops each fetch from 2.45.1 on.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs`: each call with `--submodule=diff` (the inline context, the size measurement and `writeReviewPatches`).
- the same file, `git()` and `gitChecked()`: they pass no variable that turns off the fetch of missing objects.
- `plugins/copilot/commands/review.md` and `adversarial-review.md`: the git commands of the size check.

## Root Cause Hypothesis

The safe options of the plugin cover the git process that the plugin starts and the config of the main repo. They do not cover the second diff in a
submodule, and they do not turn off the fetch. Confidence: high, because the reproduction shows both.

## Proposed Remediation

**Preferred**:

- `--submodule=log` in place of `--submodule=diff`, in one shared list of the patch options (`--binary`, `--no-ext-diff`, `--submodule=log`). A
  review then shows which commits of a submodule changed, with their subjects, and "contains modified content" for a dirty one. It no longer
  shows the file changes inside the submodule. To review those, start the review in the submodule's own folder.
- One helper makes the environment of each git process that the plugin starts: the one of the caller (`options.env`, or `process.env`), and over it
  `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`. The second one also stops the fetch in git before 2.45.1. `git()`, `gitChecked()`,
  `ensureGitRepository()` and the root lookup in `workspace.mjs` use it. No other place starts git.
- The error of `gitChecked()` and of the size measurement gets one more sentence when git's message says that the fetch is off or that a transport is not
  allowed: the repo lacks an object, a review does not fetch it, because that can start a program from the repo's git config, and the user can run the
  review in a full clone. Git's own message stays. With another language in git, only git's own message is shown.
- The two command files get `--no-lazy-fetch` in each git command of the size check. When git refuses the option (before 2.45) or a command fails,
  Claude takes the size as unclear, runs no other git command for it, and goes on. The sentence there on a `textconv` program in a changed submodule goes away.

**Alternatives**:

- The plugin runs its own safe diff in each submodule, also in nested ones: it keeps the file changes, but it needs much more code, and each new option
  of git could open the way again. Rejected.
- `--submodule=short`: safe, but it shows only two commit ids. Rejected.
- `-c diff.external=`: the submodule diff fails, and a driver command still starts. Rejected.
- Only `--no-lazy-fetch` in the plugin's options: git before 2.45 refuses each call with it. Rejected for the plugin.
- A variable in the commands of the size check: Claude Code allows only commands that start with `git` there, and the form differs between shells. Rejected.

**Files likely to change**:

- `plugins/copilot/scripts/lib/git.mjs` and `plugins/copilot/scripts/lib/workspace.mjs`, with their notices
- `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md`
- `tests/git.test.mjs`, `tests/helpers.mjs` (`DIFF_ARGS`), `tests/commands.test.mjs` (`SAFE_GIT`)
- `README.md` ("Differences from the Codex plugin")
- `.specify/specs/005-copilot-plugin-port/research.md` (the limit on submodules) and its `spec.md` answer, `.specify/specs/108-copilot-reviews-whole-diff/`
  (`spec.md`, `research.md`): a dated line where each still describes the file changes inside a submodule
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.51)

**Tests to add or update**:

- New: a branch review and a review of the working tree of a repo with a changed submodule, whose config has `diff.external` and a `diff.<driver>.command`,
  start no program, inline and with `writeReviewPatches`. The `Submodule` line and the commit subject are in the context. Then a plain
  `git diff --submodule=diff` makes the marker, which proves the setup.
- New: a branch review of a repo with a missing blob and a promisor remote starts no program and gives the error with the added sentence, from the size
  measurement, from the inline diff and from `writeReviewPatches`. The same holds when `process.env` has `GIT_NO_LAZY_FETCH=0` and
  `GIT_ALLOW_PROTOCOL=ssh`. Then a plain `git diff` makes the marker. Another git failure, such as a base that does not exist, has no added sentence.
- In that test, the size measurement fails first. For the patch files, the blob is removed after the context is collected.
- New: the function that adds the sentence, with both messages of git (`lazy fetching disabled`, `transport 'ssh' not allowed`) and with another message.
- New: a dirty submodule whose own config has `core.fsmonitor`, and a submodule with a missing object and a promisor remote of its own: no program starts.
- New: both command files say that a refused option or a failed command makes the size unclear, and that no other git command runs for it.
- New: the helper puts both variables over the ones of a caller's own environment, and the two root lookups use it.
- New: a partial clone that has all the objects it needs is still reviewed.
- Changed: the branch test of `writeReviewPatches` with a submodule. It expects a patch for a file inside the submodule, which the fix removes on purpose. It
  still checks the `Submodule` line, now with the commit subject under it, and the normal file after it. The working-tree test keeps its checks. The owner
  allowed changes to such tests on 2026-12-25.
- Changed: `SAFE_GIT` in `tests/commands.test.mjs` holds `--no-lazy-fetch`. Each file still has exactly four git commands.

**Checks before the merge**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

**Release**: patch release 1.0.51. After the merge, the release run of Principle VI and the CI run on the merge commit come before the release. Then the
advisory gets the fixed version and is published.

## Risks & Considerations

- A review shows less of a changed submodule. The README and the changelog say so.
- In a real partial clone (`git clone --filter=blob:none`), a review that needs a missing object now stops with an error. Before, git fetched the object. The
  hint says what to do.
- The clean filters of the repo's config still start in a review of the working tree, because Git LFS needs them. So do the ones of a changed submodule. The
  README names this limit, and now also the submodule.
- Git before 2.45 refuses `--no-lazy-fetch`, so the commands then make no size check. The README says so, and it names the case of 2.45.0 below.
- With git 2.45.0, the size check can still fetch a missing object, because that version checks the option only in part. 2.45.1, a security release, corrects
  it. The review itself is not affected.

## Constitution Check

- **I. Upstream parity**: met. The difference and its reason go in the README section "Differences from the Codex plugin".
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: not relevant. The Copilot call does not change.
- **IV. Safe by default**: met. The change closes two ways for a reviewed repo to run its own program. No shell is added.
- **V. Cross-platform**: met. The options and variables are the same on each system.
- **VI. Tested, including failure paths**: met. The new tests fail without the fix. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.