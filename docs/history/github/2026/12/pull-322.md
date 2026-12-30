---
kind: "pull"
number: 322
title: "[#268] Keep the review when its patch folder cannot be removed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T08:41:47Z"
updated_at: "2026-12-26T09:00:16Z"
closed_at: "2026-12-26T08:55:40Z"
merged_at: "2026-12-26T08:55:40Z"
merge_commit: "3b1cb6d617d8c03ae09039ff56100dae21b7b337"
head: "bugfix/268-keep-review-result"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/322"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: "1.0.44"
release_runs: ["v1.0.44"]
---

# PR #322: [#268] Keep the review when its patch folder cannot be removed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T08:41:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/322

## Problem

A review of a large change writes its patches to a folder and removes it at the end. When that failed, for example because another program on Windows had a file there open, the error replaced the review (#268). It also replaced the error of a failed run, so the job lost the process number of a Copilot that still ran, and `/copilot:cancel` could not stop it.

## Change

- `withReviewPatches` keeps the result or the first error of the run. One line in the job log names the folder that stays, because it holds the whole diff.
- The review gate skips an old folder that it cannot remove, and tries again the next time.
- `docs/operations.md`, `docs/architecture.md` and the README say so.

Release 1.0.44, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 810 tests, 766 pass, 0 fail, 44 skipped. Eight tests are new. No test of `main` changed.
- A script with a folder that is really busy, because a process has it as its working folder: the review comes back, and the folder is reported once.

CI runs the tests on Windows and Linux.

Not checked: a real virus scanner that holds a file, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: one function removes the patch folder, for `finally` and for the signal handler. It catches the error and reports the folder. There is no wait and no second try, and `runTrackedJob` does not change.
- Taken from Codex: the next review gate skips an old folder that is still busy. Otherwise that folder would block the stop.
- Taken from the plan review: an error of the report itself is dropped (Codex); the texts say that the plugin tries again, not that the folder will be gone (Codex); tests for the gate's own folder (Codex, Copilot), for a failed write of the patches (Copilot), for a signal before Copilot starts and for the job log after an error (Codex); the diagram in `docs/architecture.md` (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex one finding that was rejected, Copilot approve, `code-review` nothing, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the gate's note on stderr can end the hook when the reader of stderr is closed: it needs two faults at once, every note of the plugin is written this way (decided in #217), and on `main` the failed removal alone already breaks the gate.

PR review: 2 rounds, Copilot no open issues. Round 1 had one finding, fixed (the README said that a later gate deletes the folder; it tries to). CodeRabbit: not available for 6f035e0 and cca7c5e (review limit reached). No rejected finding.

## State

Nothing is left open.

Closes #268

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T08:41:56Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#issuecomment-8088900670

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 28 minutes.**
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
> - **Run ID**: `8dbfa8ce-070e-48b7-b7ef-eda1b50e6c81`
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
> Reviewing files that changed from the base of the PR and between f0b3bf8bf854e35fbb8dab99f55391d7eeabcb50 and cca7c5e84f9e9328e9fd8289d4da1577251e1f70.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 16</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/268-keep-review-result/assessment.md`
> * `.specify/bugs/268-keep-review-result/fix.md`
> * `.specify/bugs/268-keep-review-result/review.html`
> * `.specify/bugs/268-keep-review-result/test.md`
> * `README.md`
> * `docs/architecture.md`
> * `docs/operations.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/copilot-companion.mjs`
> * `plugins/copilot/scripts/stop-review-gate-hook.mjs`
> * `tests/runtime-helpers.mjs`
> * `tests/runtime-hooks.test.mjs`
> * `tests/runtime-review-safety.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=322)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-26T09:00:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#issuecomment-8089217873

Release run v1.0.44

On Windows, on the merge commit 3b1cb6d, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51924724971](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51924724971) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `6f035e0e989478b8f10245a6209ac02c77cdb8fd`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T08:44:56Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#pullrequestreview-6513442045

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The README incorrectly guarantees stale-folder deletion even though removal failures are caught and the folder may remain.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Describe stale gate cleanup as a retry, not a guarantee](https://github.com/tmathura/copilot-plugin-cc/pull/322#discussion_r5059692102) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This patch preserves review results and original errors when temporary patch folders cannot be removed, including cancellation information needed to stop Copilot.

**Changes:**
- Makes patch cleanup failures non-fatal and reports retained folders.
- Lets review gates continue when stale folders remain busy.
- Adds regression coverage, updates documentation, and bumps the version to 1.0.44.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review-safety.test.mjs` | Tests cleanup failures, results, errors, and signals. |
| `tests/​runtime-hooks.test.mjs` | Tests gate behavior with busy folders. |
| `tests/​runtime-helpers.mjs` | Adds cleanup fault injection. |
| `README.md` | Describes retained patch folders. |
| `plugins/​copilot/​scripts/​stop-review-gate-hook.mjs` | Tolerates stale-folder removal failures. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Preserves outcomes when cleanup fails. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​operations.md` | Explains retained folders and cleanup retries. |
| `docs/​architecture.md` | Updates the review-flow diagram. |
| `.specify/​bugs/​268-keep-review-result/​test.md` | Records verification and remaining risks. |
| `.specify/​bugs/​268-keep-review-result/​review.html` | Provides the review companion. |
| `.specify/​bugs/​268-keep-review-result/​fix.md` | Records implementation details. |
| `.specify/​bugs/​268-keep-review-result/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `cca7c5e84f9e9328e9fd8289d4da1577251e1f70`)** by `tmathura`, 2026-12-26T08:50:36Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#pullrequestreview-6513467368

_(empty)_

***

**Review (COMMENTED, on commit `cca7c5e84f9e9328e9fd8289d4da1577251e1f70`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T08:53:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#pullrequestreview-6513476564

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were reported for the cleanup-failure handling changes.

**No open issues** 🎉

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Describe stale gate cleanup as a retry, not a guarantee](https://github.com/tmathura/copilot-plugin-cc/pull/322#discussion_r5059692102)
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `README.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-26T08:44:56Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#discussion_r5059692102

A later gate only attempts deletion: `removeStaleGateFolders` now catches removal failures and leaves the folder in place. Saying it “deletes the folder” incorrectly guarantees cleanup of a folder containing the whole diff. Say it tries again, consistent with `docs/operations.md:57-58`.

***

**Reply in the thread** by `tmathura`, 2026-12-26T08:50:36Z, https://github.com/tmathura/copilot-plugin-cc/pull/322#discussion_r5059715721

Fixed. The sentence now says that a later gate tries to delete the folder, as docs/operations.md does.
