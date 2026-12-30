---
kind: "pull"
number: 375
title: "[#317] Review the right folder with a relative GIT_WORK_TREE"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T12:38:50Z"
updated_at: "2026-12-27T12:50:42Z"
closed_at: "2026-12-27T12:44:38Z"
merged_at: "2026-12-27T12:44:38Z"
merge_commit: "92cfbf51d71934cab620c7fbfb1ef81d70d6b9c1"
head: "bugfix/317-use-absolute-work-tree"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/375"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: "1.0.62"
release_runs: ["v1.0.62"]
---

# PR #375: [#317] Review the right folder with a relative GIT_WORK_TREE

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T12:38:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/375

## Problem

A review collects its changes with git calls that run in the root of the repo. Git reads a relative `GIT_WORK_TREE` from the folder that it runs in. So `..`, which is right in a subfolder, meant the parent of the repo (#317). The review then showed tracked files as deleted. In a linked worktree it also had no text of a new file.

## Change

- `git` and `gitChecked` in `plugins/copilot/scripts/lib/git.mjs` give git a relative `GIT_WORK_TREE` as an absolute path: the root of the repo. An unset, empty or absolute value changes nothing.
- The search for the root still uses the value as you set it.
- The README, the configuration page and the changelog name it.

Release 1.0.62, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 929 tests, 885 pass, 0 fail, 44 skipped.
- Eight tests are new. Five failed on the old code, because a tracked file was shown as deleted. The other three keep today's behaviour. No test of `main` changed.
- A script with the case of the issue, in a normal repo and in a linked worktree: the review has the same changes as without the variables.
- A script with a changed submodule: the branch review from a subfolder is the same with and without the variables.

CI runs the tests on Windows and Linux.

Not checked: a live review with a real Copilot, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree on the cause: the review collects its changes in the root, where a relative `GIT_WORK_TREE` means another folder. They agree that the fix belongs in the git calls of the review.
- Dropped: making the variable absolute once at the start of the companion (Claude's first idea). It would also change which folder holds the jobs and the review gate setting.
- Different: Codex and Copilot carry the root through each call. The plan sets it in the two shared git functions, because the calls that collect changes run in the root already.
- Taken from the plan review: `getRepoRoot` keeps the relative value and its error text (Codex, Copilot); the list of unstaged files gets the root too (Codex, Copilot); a branch review with a submodule can read the work tree (Codex); more tests (Codex, Copilot).
- Not taken: naming the root in each call (Codex, Copilot): it changes many more lines, and a call that reads only refs is not affected; a rule for another letter case of the variable on Windows (Copilot): Node keeps one spelling, the upper-case one; a test that a relative `GIT_DIR` fails (Copilot): that code does not change.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` one finding, ended because no finding changed a requirement or a contract. Rejected findings: code-review: also resolve a relative `GIT_DIR`, because in a repo inside another repo the review shows files of the outer one as deleted: `main` reads the wrong repo there too, and the issue is about `GIT_WORK_TREE` only. Codex and Copilot: no test for a changed submodule in a branch review: tried, the review is the same without the fix, so such a test proves nothing. Copilot: no direct test for `getRepoRoot` and for an `env` that a caller passes: existing tests reach both through the review.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for d65b0f5 (review limit reached). Rejected findings: none.

## State

Known limits, as on `main`: a relative `GIT_DIR` stops a review from a subfolder with an error of git. In a repo that lies directly inside another one, the review can read the outer repo instead. With a relative `GIT_WORK_TREE`, the folder that holds the jobs and the setting of the review gate can be the one of the parent folder.

Closes #317

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T12:38:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/375#issuecomment-8120508626

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 12 minutes.**
> 
> [Check out review usage here](https://app.coderabbit.ai/dashboard/review-capacity?orgId=0b20bd7d-0a87-4a0b-9360-a3dc3b53d982).
> 
> <details>
> <summary><strong>View limit details</strong></summary>
> <dl>
> <dd>
> <br>
> 
> **Limit details:** You’ve used the included review currently available.
> 
> [Learn how review limits work](https://docs.coderabbit.ai/management/rate-limits).
> 
> **Review configuration:**
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</strong></summary>
> <dl>
> <dd>
> <br>
> 
> - **Source mode**: Auto
> - **Repository**: Unavailable
> - **Branch**: Unavailable
> - **File**: No configuration file from this repository applied
> - **Commit**: Unavailable
> - **Layers**: Organization UI
> - **Review profile**: CHILL
> - **Plan**: Advanced
> - **Run ID**: `09d2e661-6d26-4330-94f7-a14114305616`
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
> <dl>
> <dd>
> <br>
> 
> Reviewing files that changed from the base of the PR and between b1ad1e2e84c5c7cc02d40d9eac2a593db967a176 and d65b0f5b7726871ebee84c0ab35032b5215d9968.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `package-lock.json` is excluded by `!**/package-lock.json`
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 14</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/317-use-absolute-work-tree/assessment.md`
> * `.specify/bugs/317-use-absolute-work-tree/fix.md`
> * `.specify/bugs/317-use-absolute-work-tree/review.html`
> * `.specify/bugs/317-use-absolute-work-tree/test.md`
> * `README.md`
> * `docs/configuration.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/lib/git.mjs`
> * `tests/git.test.mjs`
> * `tests/runtime-hooks.test.mjs`
> * `tests/runtime-review.test.mjs`
> 
> </dd>
> </dl>
> </details>
> 
> </dd>
> </dl>
> </details>

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=375)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

***

**Comment** by `tmathura`, 2026-12-27T12:50:42Z, https://github.com/tmathura/copilot-plugin-cc/pull/375#issuecomment-8120726205

Release run v1.0.62

On Windows, on the merge commit 92cfbf5, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 52110450396](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52110450396) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `d65b0f5b7726871ebee84c0ab35032b5215d9968`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T12:41:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/375#pullrequestreview-6521318610

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of the relative GIT_WORK_TREE handling fix.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #317 by keeping review Git calls pointed at the correct repository when `GIT_WORK_TREE` is relative, preventing false deletions and missing new-file content.

**Changes:**
- Normalizes relative `GIT_WORK_TREE` values in shared Git helpers while preserving root discovery.
- Adds regression coverage for review collection, patch-folder output, and the review gate.
- Documents behavior and known limits, and updates release metadata to 1.0.62.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review.test.mjs` | Covers inline and patch-folder reviews. |
| `tests/​runtime-hooks.test.mjs` | Covers the review gate. |
| `tests/​git.test.mjs` | Covers collection and compatibility cases. |
| `README.md` | Documents the correctness fix. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Normalizes relative work-tree values. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​configuration.md` | Explains environment handling. |
| `.specify/​bugs/​317-use-absolute-work-tree/​test.md` | Records verification results. |
| `.specify/​bugs/​317-use-absolute-work-tree/​review.html` | Provides a review companion. |
| `.specify/​bugs/​317-use-absolute-work-tree/​fix.md` | Records implementation and known limits. |
| `.specify/​bugs/​317-use-absolute-work-tree/​assessment.md` | Records the cause and remediation plan. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
