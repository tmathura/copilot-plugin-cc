# Bug Assessment: the git config of a reviewed repo can start a program through git log

- **Slug**: 335-fix-second-security-advisory
- **Created**: 2026-12-26
- **Source**: pasted text (issue #335 and the draft advisory GHSA-8q7v-546x-9xv6 that it names)
- **Verdict**: valid
- **Severity**: high, as in the advisory

## Report (summarized)

A branch review runs `git log --oneline --decorate` in the reviewed repo. With `log.showSignature=true` in the repo's `.git/config`,
git checks the signature of each signed commit in the list. It starts the program that `gpg.program` names for that, and the same
file can set that too. So a prepared repo can run its own program with the user's rights.

## Symptom

A branch review starts the program that `gpg.program` names, and puts its output in the review context. A review must start no program
to check signatures in its commit list.

## Reproduction

Done on 2026-12-26 on Windows 11 with the code of version 1.0.49:

1. Make a repo with `main` and a branch with one signed commit. `gpg.program` names a stand-in script that writes a marker file.
2. Set `log.showSignature=true`, and collect the review context of the branch against `main`.
3. The marker file exists, and the output of the script is in the context. With `log.showSignature=false`, neither is so.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/git.mjs`, `collectBranchContext()`: the only `git log` call of the plugin.
- the same file, `SAFE_GIT_OPTIONS`: the options that keep the repo's config from starting a program. This setting is not in the list.

## Root Cause Hypothesis

`git log` reads `log.showSignature` from the repo's config, and the plugin does not override it. Confidence: high, because the
reproduction shows both results.

## Proposed Remediation

**Preferred**: add `-c log.showSignature=false` to `SAFE_GIT_OPTIONS`. An option on the command line wins over each config file. Without the
check, git starts no signature program, whatever its format (`gpg.program`, `gpg.ssh.program`, `gpg.x509.program`).

**Alternatives**:

- `--no-show-signature` on the one `git log` call: the same result today, but a later `git log` or `git show` call would bring the problem
  back. Rejected.
- Empty the `gpg.*.program` settings: three settings in place of one, and git would still try the check. Rejected.

**Files likely to change**:

- `plugins/copilot/scripts/lib/git.mjs` (the option, its comment and the notice at the top)
- `tests/git.test.mjs`
- `README.md` ("Differences from the Codex plugin", the point on the programs that a review does not start)
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.50)

**Tests to add or update**:

- A new test in `tests/git.test.mjs`, next to the one for the fsmonitor hook and the `textconv` program. A branch has a commit with a
  signature header, made with `git hash-object` and no real key. `log.showSignature=true`, and `gpg.program` names a script that writes a marker file on Windows and on Linux. After
  `collectReviewContext` against `main`, the marker does not exist and the commit is in the `Commit Log` section. Then a plain `git log` must make the marker, which proves the setup.
  The test fails without the fix.

**Release**: patch release 1.0.50. The issue lists the checks before the merge. After the merge, the release run of Principle VI and the CI
run on the merge commit come before the release. Then the advisory gets the fixed version and is published.

## Risks & Considerations

- A user who sets `log.showSignature=true` for all repos no longer gets signature lines in the commit list of a review. Copilot does not
  need them.
- The clean filters of the repo's config still start in a review of the working tree, because Git LFS needs them. The README names this
  and one `textconv` case in a changed submodule. This ticket changes neither.
- The command files use their own git options to estimate the size of a review. They run no `git log`, so they do not change.

## Constitution Check

- **I. Upstream parity**: met. No name or module boundary changes. The difference and its reason go in the README section "Differences
  from the Codex plugin".
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: not relevant. The Copilot call does not change.
- **IV. Safe by default**: met. The change closes a way for a reviewed repo to run its own program. No shell is added.
- **V. Cross-platform**: met. The option is the same on each system.
- **VI. Tested, including failure paths**: met. The new test fails without the fix. macOS is not tested: its CI job is paused by an
  earlier decision.

## Open Questions

None.
