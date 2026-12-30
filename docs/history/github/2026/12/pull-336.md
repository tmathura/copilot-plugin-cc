---
kind: "pull"
number: 336
title: "[#335] Start no signature program in a branch review"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T17:12:23Z"
updated_at: "2026-12-26T17:22:04Z"
closed_at: "2026-12-26T17:17:11Z"
merged_at: "2026-12-26T17:17:11Z"
merge_commit: "7ff5f66eb2ce5e6aef9e92e4cc27b6485677b69e"
head: "bugfix/335-fix-second-security-advisory"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/336"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: "1.0.50"
release_runs: ["v1.0.50"]
---

# PR #336: [#335] Start no signature program in a branch review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T17:12:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/336

## Problem

The draft security advisory GHSA-8q7v-546x-9xv6 (#335): a branch review could start a program that the git config of the reviewed repo names for signature checks. A normal clone does not bring such a config with it.

## Change

- The safe git options of the plugin (`SAFE_GIT_OPTIONS` in `plugins/copilot/scripts/lib/git.mjs`) now turn the signature check of `git log` off. So git starts no program for it, whatever the config says.
- The README point on the programs that a review does not start names this case.
- The commit list of a review never shows signature checks now, also when the user's own config turns them on.

Release 1.0.50, a patch: it is a security fix, and no command, flag or output shape of the plugin changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 833 tests, 789 pass, 0 fail, 44 skipped. One test is new. It fails without the fix. No test of `main` changed.
- A script outside the repo: the program started on `main`, and it does not start with the fix.

CI passed on Windows and Linux, with the new test on both.

Not checked: a real review with Copilot, the SSH and X.509 signature formats (the option turns off the check for each format), and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree on the cause and on the place of the fix.
- They differ on the form. Codex and Copilot prefer an option on the one git call. The plan uses one more entry in the shared list of safe git options, as the advisory says, because it also covers later calls. Copilot names it as a second layer.
- Taken from the plan review: the test proves its own setup on Windows and on Linux (Codex, Copilot), the notice at the top of the changed file (Copilot), the release steps, and a more exact scope sentence (Codex).
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. All findings were applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex approve, Copilot approve, `code-review` no new finding, ended because no finding changed a requirement or a contract. Rejected findings: `code-review`: three findings on cases that `main` has too: they are outside this issue.
PR review: 1 round, Copilot no open issues, CodeRabbit: not available for 3b79645 (review limit reached). Rejected findings: none.

## State

Clean filters of the repo's config, such as Git LFS, still start in a review of uncommitted changes. The README names this limit. After the merge: the release run, the release, and then the advisory is published with its fixed version.

Closes #335

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T17:12:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/336#issuecomment-8098676724

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 37 minutes.**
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
> - **Run ID**: `1d841196-5f75-4a5a-8c1b-4541ae8211d9`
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
> Reviewing files that changed from the base of the PR and between 394f0dceb122e62625325a9458a07c72e5bd7fa5 and 3b7964582b60b37454b1faca74ef0e05f5ccd410.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/335-fix-second-security-advisory/assessment.md`
> * `.specify/bugs/335-fix-second-security-advisory/fix.md`
> * `.specify/bugs/335-fix-second-security-advisory/review.html`
> * `.specify/bugs/335-fix-second-security-advisory/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/lib/git.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=336)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-26T17:22:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/336#issuecomment-8098868330

Release run v1.0.50

On Windows, on the merge commit 7ff5f66, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51981290463](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51981290463) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `3b7964582b60b37454b1faca74ef0e05f5ccd410`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T17:14:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/336#pullrequestreview-6515966459

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the change that disables Git signature checks during branch reviews.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR hardens the plugin’s branch reviews by disabling Git signature checks, preventing them from launching a configured verification program.

**Changes:**
- Adds signature-check protection to shared safe Git options and a regression test.
- Documents the protection, remaining limits, and verification results.
- Updates release manifests and changelog for version 1.0.50.

| File | Description |
| ---- | ----------- |
| `tests/​git.test.mjs` | Tests that reviews do not launch signature programs. |
| `README.md` | Documents the protection and remaining limits. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Disables signature checks in shared Git options. |
| `plugins/​copilot/​CHANGELOG.md` | Records the security fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes release versions. |
| `.specify/​bugs/​335-fix-second-security-advisory/​test.md` | Records verification results and outstanding checks. |
| `.specify/​bugs/​335-fix-second-security-advisory/​review.html` | Provides a review companion for the bug records. |
| `.specify/​bugs/​335-fix-second-security-advisory/​fix.md` | Records implementation and initial verification. |
| `.specify/​bugs/​335-fix-second-security-advisory/​assessment.md` | Documents the cause, remediation, and release plan. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
