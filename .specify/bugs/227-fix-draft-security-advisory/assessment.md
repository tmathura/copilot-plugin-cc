# Bug Assessment: a git.exe in the reviewed repo can run in place of the real git on Windows

- **Slug**: 227-fix-draft-security-advisory
- **Created**: 2026-12-23
- **Source**: pasted text (issue #227 and the draft advisory GHSA-xrxv-rhwg-w4pj that it names)
- **Verdict**: valid
- **Severity**: high (the owner sets the severity of the advisory)

## Report (verbatim or summarized)

On Windows, the plugin starts `git` and `taskkill` by their bare names. Windows looks for a bare name
in the working folder before the PATH. For the git calls of a review, the working folder is the
reviewed repo. So a repo that holds a `git.exe` can run its own program with the user's rights when the
user starts a review.

With the variable `NoDefaultCurrentDirectoryInExePath` set in the plugin's own process, the real git
runs. Claude Code sets it for its shell on the tested machine, but the plugin does not set it, so the
protection depends on how the plugin is started. The advisory did not check whether hooks get it.

## Symptom

A program named `git.exe` or `taskkill.exe` in the working folder runs in place of the real one. The
plugin must always run the program that the PATH names.

## Reproduction

Done on 2026-12-23 on Windows 11 with Node 24.21.0 and the code of version 1.0.26:

1. Copy `node.exe` into an empty folder as `git.exe` and as `taskkill.exe`.
2. In a Node process without `NoDefaultCurrentDirectoryInExePath`, import `process.mjs`, then call
   `runCommand("git", ["--version"], { cwd: <folder> })` and
   `runCommandAsync("taskkill", ["--version"], { cwd: <folder> })`.
3. Both print `v24.21.0`: the copies of Node ran.
4. With the variable set in that process, the first prints the real git version, and the second
   prints the usage error of the real `taskkill`.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/process.mjs:19` `runCommand()`: starts the bare name `git` for every git
  call of `lib/git.mjs`, with the repo as the working folder.
- `plugins/copilot/scripts/lib/process.mjs:46` `runCommandAsync()`: starts the bare name `taskkill` for
  `terminateProcessTree()`.
- Not affected: `copilot` and `npm` go through `resolveLauncher()`, which gives a full path from the
  PATH. The other child processes start `process.execPath`.
- Not affected: the bare `node`, `git` and `npm` that Claude Code starts, not the plugin (the hooks in
  `hooks/hooks.json` and the command files). They run in Git Bash, or in PowerShell without Git Bash
  (Claude Code docs, "Hooks reference"). Neither looks in the working folder. Checked on 2026-12-23 with
  a `git.exe` and a `node.exe` in the working folder and the variable removed: both shells found the
  real programs.

## Root Cause Hypothesis

Node looks for a bare program name in the child's working folder first, unless
`NoDefaultCurrentDirectoryInExePath` is set in the process that starts the child. The plugin never sets
it. Confidence: high, because the reproduction shows both results.

## Proposed Remediation

**Preferred**: when `process.mjs` loads on Windows, set
`process.env.NoDefaultCurrentDirectoryInExePath` to `"1"`. Both functions that start a bare name are in
this module, so the variable is always set before they run. It must be in the plugin's own process:
in the `env` option of a child it has no effect on the search for that child.

**Alternatives**:

- Find the full path of `git` and `taskkill` with `resolveLauncher()`: more code at each call, and a
  later bare name would bring the problem back. Rejected.
- Set the variable at the start of each script (the companion and the two hooks): three places in place
  of one. Rejected.

**Files likely to change**:

- `plugins/copilot/scripts/lib/process.mjs`
- `tests/process.test.mjs`
- `README.md` ("Differences from the Codex plugin")
- `plugins/copilot/CHANGELOG.md` and the version files (patch release 1.0.27)

**Tests to add or update**:

- On Windows, in a new Node process that first removes the variable: with a `git.exe` and a
  `taskkill.exe` (copies of Node) in the working folder, `runCommand("git")` and
  `runCommandAsync("taskkill")` run the real programs. The checks look at the output, so a start that
  failed cannot pass. The test fails without the fix. It is skipped on other systems, which never
  search the working folder.
- In the same test, with a PATH that holds neither program, both calls report `ENOENT` and do not
  start the copies. (What `terminateProcessTree()` does after `ENOENT` has its own tests already.)

**Release**: patch release 1.0.27. The issue lists the checks before the merge. After the merge, the
release run of Principle VI and the CI run on the merge commit come before the release. Then the owner
sets the severity and the fixed version in the advisory, and publishes it.

## Risks & Considerations

- Child processes inherit the variable. In a `--write` task, a `cmd.exe` that Copilot starts then runs
  a program in the current folder only when it is named with a path, such as `.\build.bat`.
  PowerShell, which Copilot uses on Windows, already works that way. Claude Code already sets the
  variable for its shell on the tested machine. This also protects the programs that Copilot starts, so
  it is accepted.
- A PATH that itself holds the repo folder or `.` still finds a program there. That is the user's own
  setting, and it is not changed.
- codex-plugin-cc may have the same problem. That was not tested.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. No name or module boundary changes. The difference and its reason
  (security) go in the README section "Differences from the Codex plugin".
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: not relevant. No Copilot argument or
  permission changes.
- **IV. Safe by default**: met. The change closes a way for a reviewed repo to run its own program. No
  shell is added.
- **V. Cross-platform**: met. The change acts only on Windows, where the problem is. CI runs the test
  on Windows.
- **VI. Tested, including failure paths**: met. The new test covers both functions and fails without
  the fix. The release run on Windows covers
  a review, a background task with status and result, cancel, and the review gate.
