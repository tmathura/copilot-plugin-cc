---
kind: "pull"
number: 387
title: "[#187] Keep polling for reviews through a short gh outage"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T17:08:08Z"
updated_at: "2026-12-27T17:15:32Z"
closed_at: "2026-12-27T17:15:27Z"
merged_at: "2026-12-27T17:15:27Z"
merge_commit: "abc0e838f2c629df2b973aa7cb6a9745aa731b65"
head: "feature/187-keep-polling-through-gh-outage"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/387"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: null
release_runs: []
---

# PR #387: [#187] Keep polling for reviews through a short gh outage

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T17:08:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/387

## Problem

One failed read of GitHub ended `poll-reviews.mjs` with exit 2 (#187). So a network fault of a few seconds stopped a wait of up to 30 minutes, and a `gh` call that hangs could stop it for ever.

## Change

No release.

- `poll-reviews.mjs`: a check with a failed read is tried again at the next interval, and it uses up no try.
- The poll ends with exit 2 when `gh` has failed for 10 minutes in a row. It then prints `gh failed for 10 minutes` and the last error. Bad arguments still give exit 2 at once.
- Each `gh` call is cut off after 2 minutes. That counts as a failed read.
- `PR-REVIEW-LOOP.md`, step 2, and the header of the script say this.
- `reviewers/coderabbit.md`: the check with one try also runs in the background, because it waits through an outage too.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 984 tests, 940 pass, 0 fail, 44 skipped. Eleven tests are new. The tests that expected exit 2 at the first failed read now expect it after 10 minutes, as the issue asks.

CI runs the tests on Windows and Linux.

Not checked: a real network fault during a poll, and the real limit of 2 minutes (the test uses half a second).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a failed read is tried again at the next interval, 10 minutes of failures in a row end the poll with exit 2 and the last error, one good check starts the 10 minutes again, and each `gh` call ends after 120 seconds.
- Taken from the plan review: no wait and no check starts after the 10 minutes, so the end comes after 12 minutes at most (both); the message has the exit status, the signal or the error code (both); an early end such as exit 5 stays before the read of the timeline (Codex); the test of a hung call works on Windows (Codex); step 2 of the loop gets the text, because it is the one that names exit 2 (Codex).
- Not taken: stop a call that is at work at exactly 10 minutes (Copilot). Its own limit of 120 seconds ends it.
- Plan review: 1 round, Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex needs-attention (two findings, rejected), Copilot needs-attention (two findings, rejected), `code-review` nothing, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a check starts exactly at the 10 minutes, and slow reads that work can make the last check longer than 12 minutes: the check at 10 minutes is the planned last try, a read that works is no outage, and each read ends after 2 minutes. Codex, Copilot: the change in reviewers/coderabbit.md is not in the file list of the plan: the check with one try can now wait 10 minutes too, so its rule must say it, and the PR body names it. Copilot: no test that bad arguments give exit 2 at once: tests/poll-reviews.test.mjs has these tests already, they run the script.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 16a19f4 (review limit reached). Rejected findings: none.

## State

Known limit: an error that cannot go away, such as a wrong PR number or a missing login, also takes the 10 minutes. The issue asks for one rule.

Closes #187

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T17:08:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/387#issuecomment-8125818351

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 11 minutes.**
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
> - **Run ID**: `dadb8589-7c25-47f3-baef-517920306034`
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
> Reviewing files that changed from the base of the PR and between 75c99deae1766a2fc9894dae85950b3f3e9ee63b and 16a19f4cfa3ff36916ecce027a795a56a4f70b81.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 4</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/poll-reviews.mjs`
> * `.claude/skills/workflow-common/reviewers/coderabbit.md`
> * `tests/poll-reviews.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=387)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `16a19f4cfa3ff36916ecce027a795a56a4f70b81`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T17:10:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/387#pullrequestreview-6522645725

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the changes to improve polling resilience during temporary GitHub CLI outages.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Makes the review-polling workflow tolerate short GitHub CLI outages without changing the released plugin.

**Changes:**
- Retries failed reads without consuming polling attempts; exits after 10 minutes of continuous failures.
- Limits each `gh` call to two minutes and reports failure details.
- Adds regression tests and updates polling guidance, including background execution for single-try checks.

| File | Description |
| ---- | ----------- |
| `tests/​poll-reviews.test.mjs` | Covers recovery, sustained failures, timer resets and hung calls. |
| `.claude/​skills/​workflow-common/​reviewers/​coderabbit.md` | Requires single-try polling to run in the background. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Documents retry and exit-2 behavior. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Adds retries, outage tracking, call timeouts and error details. |
</details>

<sub>Review effort: Balanced</sub>
