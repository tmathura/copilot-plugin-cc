---
kind: "pull"
number: 349
title: "[#220] Accept an ended process in any Windows language"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T23:02:22Z"
updated_at: "2026-12-26T23:13:03Z"
closed_at: "2026-12-26T23:07:29Z"
merged_at: "2026-12-26T23:07:29Z"
merge_commit: "c8ed2433e159c7c8be42b7890092c35c31bca6b5"
head: "bugfix/220-accept-ended-process"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/349"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,56]
version_set: "1.0.53"
release_runs: ["v1.0.53"]
---

# PR #349: [#220] Accept an ended process in any Windows language

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T23:02:22Z, https://github.com/tmathura/copilot-plugin-cc/pull/349

## Problem

On Windows, `taskkill` answers in the language of the system. The plugin knew only the English text for a process that had already ended, so in another language `/copilot:cancel` gave an error, and the job kept its process number (#220).

## Change

- An answer of `taskkill` that names no process now also counts as "already ended" when its exit code is 128, the only number in it is the process number that was asked for, and that process is gone (`terminateProcessTree` in `plugins/copilot/scripts/lib/process.mjs`).
- The check of the English text is as before.
- The README names the difference from the Codex plugin.

Release 1.0.53, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 859 tests, 815 pass, 0 fail, 44 skipped. One test with six cases is new. No test of `main` changed.
- A script with a simulated German answer: the old code gives an error, the new code gives none. The real `taskkill` of an English Windows gives the same result with both.

CI runs the tests on Windows and Linux.

Not checked: a real Windows in another language, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: an answer that names no process counts as "already ended" when the exit code is 128 and the root process is gone.
- Added by Claude: the only number in the answer must be the pid that was asked for. `taskkill` gives 128 also when it could not stop a child, and in another language that line could be read as an ended process.
- They differ on the English text. Copilot replaces it. The plan keeps it, so nothing changes on an English Windows.
- Taken from the plan review: tests with exit code 1 and the text of an ended process (Codex, Copilot), with no text, and with a longer number that holds the pid (Codex); the text says that a real Windows in another language was not tried (Codex).
- Not taken: the exit code and the process check also for the English text (Codex, Copilot): `main` accepts that text alone, and the issue asks for other languages.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `approve`, `code-review` nothing, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a child's process number in other digits than the root's number gets past the check: `taskkill` writes all numbers of one answer in the same form, and the case was only simulated.
PR review: 1 round (Copilot: no open issues, with the note that the answer in another language is simulated and not from a real Windows; CodeRabbit: not available for 891c03e (review limit reached)). Rejected findings: none.

## State

Nothing is left open.

Closes #220

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T23:02:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/349#issuecomment-8105711871

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 23 minutes.**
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
> - **Run ID**: `e7a8c577-e2c9-4c53-b791-751b46d5a766`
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
> Reviewing files that changed from the base of the PR and between 54056554a225739f9230584dd9b5315ec0281dd2 and 891c03ec89978161489496b92450093e74fa4d9c.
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
> * `.specify/bugs/220-accept-ended-process/assessment.md`
> * `.specify/bugs/220-accept-ended-process/fix.md`
> * `.specify/bugs/220-accept-ended-process/review.html`
> * `.specify/bugs/220-accept-ended-process/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/lib/process.mjs`
> * `tests/process.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=349)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-26T23:13:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/349#issuecomment-8105998319

Release run v1.0.53

On Windows, on the merge commit c8ed243, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52022601702](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52022601702) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `891c03ec89978161489496b92450093e74fa4d9c`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T23:04:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/349#pullrequestreview-6517758605

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Human judgment is needed because non-English taskkill validation for the heuristic shared by cancel and lifecycle hooks is simulated rather than captured from a localized Windows system.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes Windows cancellation when the target process has already ended and `taskkill` returns a localized message, addressing #220.

**Changes:**
- Adds a guarded fallback using exit code 128, the requested process number, and confirmation that the process is gone.
- Preserves existing English-message handling and adds regression coverage.
- Documents the fix and updates release versions to 1.0.53.

| File | Description |
| ---- | ----------- |
| `tests/​process.test.mjs` | Tests localized success and rejection cases. |
| `README.md` | Documents the difference from Codex. |
| `plugins/​copilot/​scripts/​lib/​process.mjs` | Adds the guarded localized-message fallback. |
| `plugins/​copilot/​CHANGELOG.md` | Records the cancellation fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.specify/​bugs/​220-accept-ended-process/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​220-accept-ended-process/​review.html` | Provides the review companion. |
| `.specify/​bugs/​220-accept-ended-process/​fix.md` | Records implementation and checks. |
| `.specify/​bugs/​220-accept-ended-process/​assessment.md` | Documents diagnosis, remedy, and risks. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
