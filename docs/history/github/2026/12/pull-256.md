---
kind: "pull"
number: 256
title: "[#227] Run git and taskkill only from the PATH on Windows"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-23T20:55:49Z"
updated_at: "2026-12-23T21:04:23Z"
closed_at: "2026-12-23T21:00:54Z"
merged_at: "2026-12-23T21:00:53Z"
merge_commit: "52f2a7a25f7c546b600d859d43d9e1c439722f67"
head: "bugfix/227-fix-draft-security-advisory"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/256"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: "1.0.27"
release_runs: ["v1.0.27"]
---

# PR #256: [#227] Run git and taskkill only from the PATH on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:55:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/256

## Problem
On Windows, the plugin starts `git` and `taskkill` by their bare names (`runCommand` and `runCommandAsync` in `plugins/copilot/scripts/lib/process.mjs`). Windows looks for a bare name in the working folder before the PATH, unless the variable `NoDefaultCurrentDirectoryInExePath` is set in the process that starts the program. For the git calls of a review, the working folder is the repo under review. So a repo that holds a `git.exe` could run its own program with the user's rights when the user starts a review.

Reproduced with version 1.0.26 on Windows 11: with a copy of Node named `git.exe` in the working folder and the variable not set, `runCommand("git", ["--version"])` printed `v24.21.0`, the version of the Node copy. The same happened with `taskkill.exe`.

## Change
- `process.mjs` sets `NoDefaultCurrentDirectoryInExePath` in the plugin's own process on Windows, when it loads. Both functions that start a bare name are in this module, so the variable is always set before they run.
- A new Windows test puts copies of Node named `git.exe` and `taskkill.exe` in the working folder. The real programs must run, and with a PATH that holds neither, both calls must report `ENOENT`.
- The README section "Differences from the Codex plugin" has a new item, with security as the reason.
- Patch release 1.0.27, with its changelog entry. Patch, because it is a fix and no command, flag or output changes.

The programs that the plugin starts, such as Copilot, inherit the variable. In a `--write` task, a `cmd.exe` command that runs a program in the current folder must then name it with a path, such as `.\build.bat`.

## Testing
Run locally on Windows 11 with Node 24.21.0, by Claude:
- `npm ci --include=dev`, `npm run build`, `npm run test:short`, `npm run check-version` and `claude plugin validate .` passed.
- The new test failed before the fix and passes after it.
- The reproduction by hand, after the fix: the real `git` and the real `taskkill` ran.
- Claude Code starts the hooks and the commands of the command files in Git Bash or PowerShell. Both found the real `git` and `node` with planted copies in the working folder and the variable removed.

CI passed on Ubuntu and Windows. The new test ran on Windows and is skipped on Ubuntu.

Not checked:
- A real review with the real Copilot CLI. The release run after the merge does that.
- The effect of the inherited variable on a `cmd.exe` command in a real task.
- Whether codex-plugin-cc has the same problem.

## Plan comparison
- **Plans:** Claude and Codex. Copilot's blind plan is missing: both calls stopped when Copilot CLI 1.0.122 started its search tool `rg`, which the plugin does not allow in a read-only run (#215).
- **Agree:** set `NoDefaultCurrentDirectoryInExePath` once, on Windows, when `process.mjs` loads; one Windows test with a planted `git.exe` and `taskkill.exe` in a new Node process; patch release 1.0.27.
- **Differ:** no difference in the approach. Claude's plan also changes the README section "Differences from the Codex plugin".
- **Taken from Codex:** nothing that Claude's plan did not have.
- **Plan review:** 1 round, Codex and Copilot both `needs-attention`. Applied: the `ENOENT` case in the test, checks on the output, and the release and advisory steps in the plan. Rejected: Codex and Copilot: the bare `node`, `git` and `npm` in the hooks and command files need protection too: Claude Code starts them in Git Bash or PowerShell, and neither looks in the working folder (checked with planted programs). Codex: test that cancel takes its fallback after `ENOENT`: existing tests cover it. The loop ended because no finding changed a requirement or a contract.
- This section is not in the issue, because the issue says to keep details of the problem out of it.

No option was dropped after planning.

## Review rounds
Review round (`code-review`, Codex, Copilot): 1 round, last result `code-review` no findings, Codex `approve`, Copilot `approve`. Rejected findings: none.
PR review: 1 round, Copilot no open issues, CodeRabbit no actionable comments. Rejected findings: none.

## State
After the merge, the release run comes before the release of 1.0.27. Then the owner sets the severity and the fixed version in the advisory GHSA-xrxv-rhwg-w4pj, and publishes it.

Closes #227

***

**Comment** by `coderabbitai[bot]`, 2026-12-23T20:56:00Z, https://github.com/tmathura/copilot-plugin-cc/pull/256#issuecomment-8008530703

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>fbc2e</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `fbc2e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"fbc2e8a1af0f27c00d717a9465c5b38a5f93f09a","coveredCommitId":"fbc2e8a1af0f27c00d717a9465c5b38a5f93f09a","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

On Windows, the plugin now sets `NoDefaultCurrentDirectoryInExePath` so bare `git` and `taskkill` names resolve through `PATH`, not the working folder. A Windows-only test checks command resolution. The change also updates the README, release versions, changelog, and bug review documents.

**Changes: Windows executable lookup**

|Layer / File(s)|Summary|
|:---|:---|
|**Set the Windows lookup guard and verify command resolution** <br> `plugins/copilot/scripts/lib/process.mjs`, `tests/process.test.mjs`|On Windows, the plugin sets `NoDefaultCurrentDirectoryInExePath`. The Windows-only test checks that `git` and `taskkill` run when found through `PATH` and return `ENOENT` when they are no longer on `PATH`.|
|**Document the behavior and patch release** <br> `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The README and changelog describe the Windows behavior and inherited environment variable. Package, plugin, and marketplace versions change to `1.0.27`.|
|**Record the assessment, fix, and verification** <br> `.specify/bugs/227-fix-draft-security-advisory/*`|The assessment, fix report, verification report, and generated review page describe the reported issue, proposed and recorded changes, checks, and remaining follow-up items.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"fbc2e8a1af0f27c00d717a9465c5b38a5f93f09a" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p1","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** High
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Plugin process->>Plugin process: Set NoDefaultCurrentDirectoryInExePath on Windows
  Plugin process->>Windows: Launch bare git or taskkill
  Windows->>PATH: Resolve executable
  PATH-->>Windows: Return executable or no match
  Windows-->>Plugin process: Return result or ENOENT
```

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the main change: on Windows, git and taskkill are run only from PATH. The raw summary shows process.mjs sets NoDefaultCurrentDirectoryInExePath on Windows, which stops bare executable … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Directly linked issue [`#227`] has two coding requirements: make the fix that the advisory describes, and keep a test for it in the suite. Both are present in the reviewed change. (1) Fix: `plugins/copi… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Each changed file connects to issue [`#227`] or to its stated process. `process.mjs` holds the fix. `tests/process.test.mjs` holds the required regression test. `package.json`, `plugins/copilot/.claude-… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the main change: on Windows, git and taskkill are run only from PATH. The raw summary shows process.mjs sets NoDefaultCurrentDirectoryInExePath on Windows, which stops bare executable names from resolving to the working directory. The title also includes the issue number, which is a common convention and does not make it misleading.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

Directly linked issue [`#227`] has two coding requirements: make the fix that the advisory describes, and keep a test for it in the suite. Both are present in the reviewed change. (1) Fix: `plugins/copilot/scripts/lib/process.mjs` sets `NoDefaultCurrentDirectoryInExePath` in the plugin process on Windows at module load, so bare `git` and `taskkill` calls from `runCommand` and `runCommandAsync` resolve through PATH only. (2) Test: `tests/process.test.mjs` adds a Windows-only test with planted `git.exe` and `taskkill.exe` copies. It expects the real programs to run when on PATH and `ENOENT` when they are not. The PR reports that the test failed before the fix and passed after it. The PR also reports `npm run build`, `npm run check-version`, `claude plugin validate .` and `npm run test:short` passing on Windows 11. It does not report `npm test` run locally, but CI runs the suite on Windows. Version bump to 1.0.27 and the `CHANGELOG.md` entry satisfy the patch-release requirement. Release and advisory publication are non-coding, post-merge steps and are not assessed. Limit: the advisory text itself was not available for direct comparison. The match rests on the PR description and the bug notes in `.specify/bugs/227-fix-draft-security-advisory/`, which describe the same Windows executable-search problem.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

Each changed file connects to issue [`#227`] or to its stated process. `process.mjs` holds the fix. `tests/process.test.mjs` holds the required regression test. `package.json`, `plugins/copilot/.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` change the version from 1.0.26 to 1.0.27, as the patch-release requirement needs. `plugins/copilot/CHANGELOG.md` holds the release entry. `README.md` adds a documentation note on the Windows behavior, which supports the fix. The `.specify/bugs/227-fix-draft-security-advisory/` files (assessment, fix, test, review.html) are the Spec Kit bug triage output that the issue requires. `package-lock.json` is in ignored_files, so it was not reviewed and is not assessed. No change is shown to be unrelated to the issue.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=256)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

<details>
<summary><strong>Share</strong></summary>
<dl>
<dd>
<br>

- [X](https://twitter.com/intent/tweet?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A&url=https%3A//coderabbit.ai)
- [Mastodon](https://mastodon.social/share?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A%20https%3A%2F%2Fcoderabbit.ai)
- [Reddit](https://www.reddit.com/submit?title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&text=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code.%20Check%20it%20out%3A%20https%3A//coderabbit.ai)
- [LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcoderabbit.ai&mini=true&title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&summary=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code)

</dd>
</dl>
</details>

<!-- tips_end -->

<!-- verify_invitation_start -->
<details>
<summary><strong>CodeRabbit Verify</strong></summary>
<dl>
<dd>
<br>

<!-- verify-organization-approval -->
<!-- verify-funding-notice:start -->
Verify needs a billing update. Ask a billing admin to review Agent access. [Open billing](<https://app.coderabbit.ai/settings/billing?orgId=0b20bd7d-0a87-4a0b-9360-a3dc3b53d982&orgProvider=github>)
<!-- verify-funding-notice:end -->

</dd>
</dl>
</details>
<!-- verify_invitation_end -->

<!-- recent_review_start -->

<h6>
<details>
<summary><strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="12" height="12" align="absmiddle" alt=""></picture> Recent review info</strong></summary>
<dl>
<dd>
<br>

<!-- review_info_content -->
<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</strong></summary>
<dl>
<dd>
<br>

- **Source mode**: Auto
- **Repository**: Unavailable
- **Branch**: Unavailable
- **File**: No configuration file from this repository applied
- **Commit**: Unavailable
- **Layers**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `21add4b4-51f7-4656-938b-25442f152170`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between f8a2d39a39e9ec4521cc522e0512b5d0e5efdad0 and fbc2e8a1af0f27c00d717a9465c5b38a5f93f09a.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/227-fix-draft-security-advisory/assessment.md`
* `.specify/bugs/227-fix-draft-security-advisory/fix.md`
* `.specify/bugs/227-fix-draft-security-advisory/review.html`
* `.specify/bugs/227-fix-draft-security-advisory/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/process.mjs`
* `tests/process.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- recent_review_end -->


<!-- internal state start -->


<!-- [left out: 14180 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-23T21:04:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/256#issuecomment-8008779817

Release run v1.0.27

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.122, signed in (checked), review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and the untracked file; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. Steps 1, 2 and 3 ran at the same time, with one check of the repo before and after them |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only `math.js` changed |
| 5 Background task, then `cancel` | pass | `cancel` exited 0, the job is `cancelled`, and both of its processes are gone |
| 6 Review gate with a planted bug | pass | The gate blocked, and its reason names `add` returning `a - b` |
| 7 Review gate with the fix | pass | A new review ran, and the gate did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/51437071699 ended with `success` |

Run by Claude on Windows 11, on the merge commit 52f2a7a25f7c546b600d859d43d9e1c439722f67. Cleanup is done: no process, job or folder of the run is left.

***

**Review (COMMENTED, on commit `fbc2e8a1af0f27c00d717a9465c5b38a5f93f09a`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T20:58:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/256#pullrequestreview-6486868801

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the Windows process-launch hardening change.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/227-fix-draft-security-advisory/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR hardens the plugin’s Windows process launching against repository-local `git.exe` and `taskkill.exe` execution, addressing #227.

**Changes:**
- Enables Windows executable-search protection before launching processes.
- Adds regression tests for planted executables and missing PATH programs.
- Documents the fix and inherited environment behavior, and updates versions to 1.0.27.

| File | Description |
| ---- | ----------- |
| `tests/​process.test.mjs` | Tests planted executable rejection and `ENOENT` cases. |
| `README.md` | Documents the Windows security difference. |
| `plugins/​copilot/​scripts/​lib/​process.mjs` | Enables Windows executable-search protection. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix and inherited environment behavior. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version to 1.0.27. |
| `package.json` | Updates package version to 1.0.27. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.specify/​bugs/​227-fix-draft-security-advisory/​test.md` | Records verification and remaining release checks. |
| `.specify/​bugs/​227-fix-draft-security-advisory/​fix.md` | Records implementation and local checks. |
| `.specify/​bugs/​227-fix-draft-security-advisory/​assessment.md` | Documents reproduction, remediation, and risks. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
