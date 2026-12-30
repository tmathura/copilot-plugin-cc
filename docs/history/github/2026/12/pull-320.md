---
kind: "pull"
number: 320
title: "[#221] Pick a review target that has something to review"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T08:01:40Z"
updated_at: "2026-12-26T08:10:39Z"
closed_at: "2026-12-26T08:06:28Z"
merged_at: "2026-12-26T08:06:28Z"
merge_commit: "8e209f9cb0296270514f07190ef50707d3fa26c9"
head: "bugfix/221-pick-right-review-target"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/320"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: "1.0.43"
release_runs: ["v1.0.43"]
---

# PR #320: [#221] Pick a review target that has something to review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T08:01:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/320

## Problem

A new (untracked) folder that is a git repo of its own counted as a change when a review with the scope `auto` chose its target (#221). When it was the only new entry, the review took the working tree, had nothing to show, and missed the commits of the branch. The command also read the working tree when `--base` or `--scope branch` had already decided the target, so an error there stopped the review.

## Change

- `getWorkingTreeState` in `plugins/copilot/scripts/lib/git.mjs` no longer counts an untracked nested repo as a change. A normal new file, or a link, still counts.
- `/copilot:review` and `/copilot:adversarial-review` size the branch too when only such a folder is new, before they ask whether to wait.
- The second half of the issue, the late read of the working tree in `resolveReviewTarget`, came with #113 in 1.0.42. This PR adds its test, its README entry and its line in the changelog.

Release 1.0.43, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 802 tests, 758 pass, 0 fail, 44 skipped. Six tests are new. No test of `main` changed.
- A script: with only a nested repo, `auto` takes the branch. With a damaged index, `--base main` and `--scope branch` still work, and `auto` gives git's error.

CI runs the tests on Windows and Linux.

Not checked: a live review with a real Copilot, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `--base` and the explicit scopes are handled before the working tree is read, and `auto` does not count an untracked nested repo.
- They differ on how to see a nested repo. Taken from Codex: git lists it with a `/` at its end, and lists normal new files one by one, so no look on the disk is needed. Copilot's worry, a normal new folder that is left out, cannot occur; a test holds it.
- They differ on the test for "does not read the working tree". Taken from Codex: a damaged index. Copilot wanted a replaced function.
- Taken from the plan review: `--scope working-tree` with a damaged index, and a link to a nested repo (Codex).
- Not taken: a test that no scope calls the read function (Copilot): the damaged index shows it; another version number (Codex): lower versions are for tickets that come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

One change was added after planning: the two review commands size the branch too when only a nested repo is new. A review showed that their estimate no longer fitted the target. No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex one finding on wording, Copilot approve, `code-review` nothing, ended because no finding changed a requirement or a contract. Rejected findings: Copilot: with only a nested repo as new and no default branch, `auto` gives an error: a clean tree gives the same clear error on `main`. Copilot: the test with the damaged index depends on the git version: no version with other words is known, and CI runs it on Windows and Linux. Codex: use the target resolver of the companion for the size check, or always size the branch: a new companion command is a new feature, and the rules for a clean status are those of `main`.

PR review: 1 round, Copilot no open issues. CodeRabbit: not available for 9a4d46b (review limit reached). No rejected finding.

## State

Nothing is left open.

Closes #221

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T08:01:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/320#issuecomment-8088198081

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 8 minutes.**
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
> - **Run ID**: `6b0fa408-be74-4f2e-afdb-c7de09ffa4a9`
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
> Reviewing files that changed from the base of the PR and between 470d267096ff9141f9bec02a03cbd915e332f13c and 9a4d46bf38c88ec92fb0a98116687d3139448027.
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
> * `.specify/bugs/221-pick-right-review-target/assessment.md`
> * `.specify/bugs/221-pick-right-review-target/fix.md`
> * `.specify/bugs/221-pick-right-review-target/review.html`
> * `.specify/bugs/221-pick-right-review-target/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/commands/adversarial-review.md`
> * `plugins/copilot/commands/review.md`
> * `plugins/copilot/scripts/lib/git.mjs`
> * `tests/commands.test.mjs`
> * `tests/git.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=320)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-26T08:10:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/320#issuecomment-8088360967

Release run v1.0.43

On Windows, on the merge commit 8e209f9, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51919517166](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51919517166) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `9a4d46bf38c88ec92fb0a98116687d3139448027`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T08:04:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/320#pullrequestreview-6513278377

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the review-target selection fix.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/221-pick-right-review-target/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes automatic review-target selection so an untracked nested repository does not hide branch changes in the Copilot plugin.

**Changes:**
- Excludes nested repositories while preserving ordinary untracked files and links.
- Aligns both review commands’ size estimates with target selection and adds regression coverage.
- Documents the behavior and updates release metadata to 1.0.43.

| File | Description |
| ---- | ----------- |
| `tests/​git.test.mjs` | Tests nested repositories, files, links, and damaged indexes. |
| `tests/​commands.test.mjs` | Checks both commands’ estimation guidance. |
| `README.md` | Documents target selection and upstream differences. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Excludes untracked nested repositories from working-tree state. |
| `plugins/​copilot/​commands/​review.md` | Aligns branch-size estimation with target selection. |
| `plugins/​copilot/​commands/​adversarial-review.md` | Adds matching branch-size estimation guidance. |
| `plugins/​copilot/​CHANGELOG.md` | Records fixes for release 1.0.43. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.specify/​bugs/​221-pick-right-review-target/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​221-pick-right-review-target/​fix.md` | Documents implementation and plan deviations. |
| `.specify/​bugs/​221-pick-right-review-target/​assessment.md` | Records bug assessment and remediation planning. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
