---
kind: "pull"
number: 295
title: "[#283] Stop a job when its job file cannot be written"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T21:25:58Z"
updated_at: "2026-12-25T21:35:04Z"
closed_at: "2026-12-25T21:30:26Z"
merged_at: "2026-12-25T21:30:26Z"
merge_commit: "bc4a9756af7255d66b247547a13daf82270d207a"
head: "bugfix/283-stop-job-on-file-error"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/295"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: "1.0.36"
release_runs: ["v1.0.36"]
---

# PR #295: [#283] Stop a job when its job file cannot be written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T21:25:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/295

## Problem

`/copilot:cancel` first marks the job in its job file. When that file could not be written, for example on a full disk, the cancel failed there and stopped nothing: the Copilot of a write task went on (#283). A background worker that stopped early also left its job `running` for the same reason.

## Change

`updateJobRecord` in `plugins/copilot/scripts/copilot-companion.mjs` now catches an error of the job file write, and only that one. The entry in the job state is saved in the same locked step, and status and cancel read that entry:

- A cancel marks the job, stops both processes, and clears the pid of each stopped process.
- A worker that stops early marks its job `failed`.

When the job state cannot be written either, the cancel still fails and stops nothing, as before. The README names this. Release 1.0.36, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 736 tests, 693 pass, 0 fail, 43 skipped. Four tests are new, and no test of `main` changed.
- A script that makes the write of the job file fail: before the fix, the cancel ended with an error and sent no stop. After it, the stop is sent and the job is `cancelled`.

CI passed on Windows and Linux.

Not checked: a disk that is really full, and macOS.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** `updateJobRecord` writes the job file before the state entry, so an error of that write ends the cancel before any stop. The function catches this error, and the state entry is saved in the same locked step. An error of the state file still comes out before any stop.
- **Different:** Copilot looked at a catch in each caller. Codex wants the worker test to check the original error too.
- **Taken:** the check of the original error. Not done: a catch in each caller, because it repeats the same lines.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: a test where one stop works and the other fails, a worker test on a job that is already claimed, a correct text on who reads the old job file, and `npm ci` in the checks. Rejected: none.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, the second one after the merge of `main`, last result Codex `needs-attention` (1 finding, rejected), Copilot `approve`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a jobs folder that cannot be made stops the cancel before the state is saved: `main` does the same, the state lock itself needs that folder, and the plan states that a cancel stops nothing when the job state cannot be saved. Codex: a job file that cannot be read makes `/copilot:result` fail, so the saved status is not shown: `main` does the same, and the issue is about a job file that cannot be written.
PR review: 1 round. Copilot: no open issues. CodeRabbit: not available for 458a545 (review limit reached). No finding was rejected.

## State

Nothing is left open. Known limits: `/copilot:result` still fails when a job file cannot be read, as before, and the user gets no message that the job file was not written.

Closes #283

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T21:26:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/295#issuecomment-8076799885

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 32 minutes.**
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
> - **Run ID**: `108afd55-8a3c-4c7d-b8dd-7ebb7dc0d086`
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
> Reviewing files that changed from the base of the PR and between 1d4fb05b8c4c523fdc96bedfa14110e0c53e01bd and 458a545abdf107797138f5d2b92942f651caf25f.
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
> * `.specify/bugs/283-stop-job-on-file-error/assessment.md`
> * `.specify/bugs/283-stop-job-on-file-error/fix.md`
> * `.specify/bugs/283-stop-job-on-file-error/review.html`
> * `.specify/bugs/283-stop-job-on-file-error/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/copilot-companion.mjs`
> * `tests/runtime-jobs.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=295)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-25T21:35:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/295#issuecomment-8076964329

Release run v1.0.36

On Windows, on the merge commit bc4a975, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51850832410](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51850832410) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `458a545abdf107797138f5d2b92942f651caf25f`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T21:28:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/295#pullrequestreview-6510454011

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of the job-state persistence fix.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #283 so job-file write failures no longer prevent cancellation or leave an early-exiting worker marked as running.

**Changes:**
- Saves job state despite job-file write errors, while preserving existing behavior when state persistence fails.
- Adds regression tests and documents remaining limitations.
- Updates release manifests to 1.0.36 and records the diagnosis, fix, and verification.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-jobs.test.mjs` | Tests cancellation and worker failure under write errors. |
| `README.md` | Documents behavior and limitations. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Preserves state updates after job-file write failures. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fixes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes package versions. |
| `.specify/​bugs/​283-stop-job-on-file-error/​test.md` | Records verification and residual risks. |
| `.specify/​bugs/​283-stop-job-on-file-error/​review.html` | Provides a review companion. |
| `.specify/​bugs/​283-stop-job-on-file-error/​fix.md` | Records implementation details. |
| `.specify/​bugs/​283-stop-job-on-file-error/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
