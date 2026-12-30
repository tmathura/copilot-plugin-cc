---
kind: "pull"
number: 333
title: "[#218] List every job when one job log cannot be read"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T14:27:30Z"
updated_at: "2026-12-26T14:36:58Z"
closed_at: "2026-12-26T14:32:34Z"
merged_at: "2026-12-26T14:32:34Z"
merge_commit: "64f0390aa8f34400b12fd48e54accba52a47a37d"
head: "bugfix/218-show-jobs-with-bad-log"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/333"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: "1.0.49"
release_runs: ["v1.0.49"]
---

# PR #333: [#218] List every job when one job log cannot be read

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T14:27:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/333

## Problem

`/copilot:status` failed when the log of one job could not be read, so the user saw no job at all (#218). A log path that is a folder gives `EISDIR`, for example.

## Change

- `readJobProgressPreview` in `plugins/copilot/scripts/lib/job-control.mjs` handles that error. The job is shown with no progress lines, as with a missing log.
- The README names the difference from the Codex plugin.

Release 1.0.49, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 832 tests, 788 pass, 0 fail, 44 skipped. One test is new. No test of `main` changed.
- A script with three jobs, where the log of one is a folder: the status lists all three. The new test failed on the old code with `EISDIR`.

CI runs the tests on Windows and Linux.

Not checked: a log on a disk that is really broken, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `readJobProgressPreview` catches the error of the read and gives no lines, as for a missing log. That covers the list and the status of one job.
- Taken from the plan review: the check with `existsSync` stays, because it refuses a damaged entry whose log path is a number (Codex); the test reads the lines from `--json`, because the list in the chat shows none (Codex); a failed job with a missing log (Codex, Copilot).
- Not taken: a test for each other read error (Copilot): one catch handles them all. No version number in the plan (Copilot): lower versions are for tickets that come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` no findings. Rejected findings: none.

PR review: 1 round. Copilot: no open issues. CodeRabbit: not available for 645fabb (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #218

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T14:27:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/333#issuecomment-8095328034

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 19 minutes.**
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
> - **Run ID**: `811b3733-fa3e-4d0e-a71f-7a924ebf5c02`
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
> Reviewing files that changed from the base of the PR and between de1304d55471bcf7d73d28b7ff34178d92e2f52a and 645fabbc8445c391e11a372cf604ffe5ea037ab5.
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
> * `.specify/bugs/218-show-jobs-with-bad-log/assessment.md`
> * `.specify/bugs/218-show-jobs-with-bad-log/fix.md`
> * `.specify/bugs/218-show-jobs-with-bad-log/review.html`
> * `.specify/bugs/218-show-jobs-with-bad-log/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/lib/job-control.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=333)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-26T14:36:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/333#issuecomment-8095520336

Release run v1.0.49

On Windows, on the merge commit 64f0390, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51961724912](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51961724912) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `645fabbc8445c391e11a372cf604ffe5ea037ab5`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T14:29:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/333#pullrequestreview-6515059820

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the change to keep jobs visible when their logs cannot be read.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #218 so `/copilot:status` still lists every job when one job’s log cannot be read.

**Changes:**
- Returns an empty progress preview for unreadable logs.
- Adds regression coverage and documents the behavior.
- Updates release metadata to patch version 1.0.49.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-jobs.test.mjs` | Tests unreadable, readable, and missing logs. |
| `README.md` | Documents the difference from Codex. |
| `plugins/​copilot/​scripts/​lib/​job-control.mjs` | Handles log-read failures per job. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​test.md` | Records verification and remaining risks. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​review.html` | Provides a review companion. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​fix.md` | Records implementation and checks. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
