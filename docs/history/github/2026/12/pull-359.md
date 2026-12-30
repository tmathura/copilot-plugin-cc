---
kind: "pull"
number: 359
title: "[#125] Name a volume without hard links in the lock error"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T01:45:37Z"
updated_at: "2026-12-27T01:57:46Z"
closed_at: "2026-12-27T01:51:48Z"
merged_at: "2026-12-27T01:51:48Z"
merge_commit: "2f86f82c32fd15ea1b3596789caeeb64a47accea"
head: "bugfix/125-name-volume-without-links"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/359"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,61]
version_set: "1.0.56"
release_runs: ["v1.0.56"]
---

# PR #359: [#125] Name a volume without hard links in the lock error

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T01:45:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/359

## Problem

On Windows, a state folder on a volume without hard links (an exFAT disk, some shared folders) gave the wrong error. On some volumes each update waited 5 seconds and then told the user to delete a lock file that did not exist (#125). On exFAT and FAT32, Node reports `EISDIR`, so the user got an unclear system error at once.

## Change

- `EISDIR` and `ENOTSUP` from Windows mean that the volume has no hard links: the update ends at once with a clear error.
- `EPERM` can also mean that Windows still deletes an old lock file. After two refused links with no lock file there, the update makes one test link to a name that nobody else uses. When it works, the wait goes on as before.
- When the test link fails, the update ends at once with the same error. It names the folder and the cause, and says to move the state.
- `docs/operations.md` says what to move. That corrects the hooks and the commands.
- Patch release 1.0.56, because it is a fix.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 881 tests, 837 pass, 0 fail, 44 skipped.
- Twelve tests are new. Nine of them fail on the old code; the other three hold what must not change.
- A script with a replaced link call: the old code ends after 5 seconds with the wrong advice, the new code after 0.1 seconds with the right one.

CI runs the tests on Windows and Linux.

Not checked: a real exFAT volume (the error code comes from the source of libuv 1.52.1, which Node uses) or a shared folder of a virtual machine; macOS (its CI job is paused).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one more try after a short pause, then an error that names the folder, the cause and the step. A lock file that exists keeps today's wait.
- They differ on the proof. Codex and Copilot take a second `EPERM` with no lock file as the proof. Claude makes a test link with a name of its own first, because a lock file that Windows still deletes also looks absent, and can do so for longer than one pause.
- No other lock method is added: it is a second thing to keep right, and the issue allows the plain error.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Applied: the test starts only after `EPERM`, one test link in each update, the error names what the system said, tests for the takeover and the cleanup (Codex, Copilot). Rejected: `COPILOT_COMPANION_PLUGIN_DATA` wins in the hooks too (Copilot): `main` gives the hooks the folder of Claude Code, and the issue does not ask for a change. `docs/operations.md` says what to move.

loop ended: no finding changed a requirement or a contract

Dropped after planning: the advice to set `COPILOT_COMPANION_PLUGIN_DATA` for the commands. Inside Claude Code the session start hook replaces that variable.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result `code-review` nothing, Codex and Copilot `needs-attention` with each finding rejected, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: with `EPERM` and no time left, the last try still gives the old advice: the test link needs one pause first, because a lock file that Windows still deletes gives `EPERM` too. Each command has 5 seconds, and `main` does the same.
- Codex: with `EPERM` and the lock file of an ended process on such a volume, the update waits and says to try again: the issue covers `EPERM` with no lock file only, and `main` does the same.
- Codex: `docs/operations.md` does not say how to change an own `COPILOT_COMPANION_PLUGIN_DATA`: inside Claude Code the session start hook replaces that variable, and the linked `docs/configuration.md` says which folder is used.
- Copilot: `EISDIR` and `ENOTSUP` end the update with no test link: on `main` they ended the update at once too, so only the error text is new.

PR review: 1 round, Copilot no open issues. CodeRabbit: not available for 6d2645b (review limit reached).

## State

Known limit: with `EPERM` and the lock file of an ended process in a state folder that was copied to such a volume, the update still waits 5 seconds and says to try again, as on `main`.

Closes #125

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T01:45:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/359#issuecomment-8108989682

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 15 minutes.**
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
> - **Run ID**: `4edb6d6d-f819-4194-94d2-9666fdd20a76`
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
> Reviewing files that changed from the base of the PR and between a8f50d5ff51fc662202162bcb131ab3c4cc1f4ad and 6d2645baa73084a9c89bc735df9fd3e66e671200.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 12</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/125-name-volume-without-links/assessment.md`
> * `.specify/bugs/125-name-volume-without-links/fix.md`
> * `.specify/bugs/125-name-volume-without-links/review.html`
> * `.specify/bugs/125-name-volume-without-links/test.md`
> * `README.md`
> * `docs/operations.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/lib/state.mjs`
> * `tests/state.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=359)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-27T01:57:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/359#issuecomment-8109201975

Release run v1.0.56

On Windows, on the merge commit 2f86f82, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52040584115](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52040584115) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `6d2645baa73084a9c89bc735df9fd3e66e671200`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T01:48:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/359#pullrequestreview-6518554705

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the Windows hard-link locking error-handling change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #125 by giving Windows users a clear error when the plugin’s state folder cannot support hard-link locking, while preserving normal busy-lock handling.

**Changes:**
- Detects unsupported hard links and probes repeated `EPERM` failures before reporting a volume problem.
- Adds regression tests and guidance for moving the state folder.
- Updates release versions to 1.0.56 and records implementation and verification details.

| File | Description |
| ---- | ----------- |
| `tests/​state.test.mjs` | Tests volume failures, cleanup and busy-lock behavior. |
| `README.md` | Documents Windows failure behavior. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Detects hard-link failures and provides actionable errors. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes package versions. |
| `docs/​operations.md` | Explains hard-link requirements and state relocation. |
| `.specify/​bugs/​125-name-volume-without-links/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​125-name-volume-without-links/​review.html` | Provides a review companion. |
| `.specify/​bugs/​125-name-volume-without-links/​fix.md` | Records implementation details and deviations. |
| `.specify/​bugs/​125-name-volume-without-links/​assessment.md` | Documents diagnosis and planned remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
