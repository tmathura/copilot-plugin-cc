---
kind: "pull"
number: 391
title: "[#186] Time the Copilot drop check of a re-trigger from the re-trigger itself"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T19:10:29Z"
updated_at: "2026-12-27T19:24:41Z"
closed_at: "2026-12-27T19:24:36Z"
merged_at: "2026-12-27T19:24:36Z"
merge_commit: "5dd727c963b441e5698a72f3accea41dc7e4da31"
head: "bugfix/186-time-drop-check-from-retrigger"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/391"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,53]
version_set: null
release_runs: []
---

# PR #391: [#186] Time the Copilot drop check of a re-trigger from the re-trigger itself

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T19:10:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/391

## Problem

After a timeout, the PR review loop asks for Copilot again. When Copilot dropped that second request, `poll-reviews.mjs` still counted the start event of the first one (#186). It then waited its full 30 minutes and never reported the drop.

## Change

No release.

- `poll-reviews.mjs`: the new option `--requested-at <yyyy-mm-ddThh:mm:ssZ>` gives the time of the second request. Only a start after that time counts, and the 2 minutes run from it. A review of the same head still ends the wait. Without the option nothing changes.
- `reviewers/copilot-github.md` has the command that reads the time from GitHub and asks for Copilot again after a timeout. `PR-REVIEW-LOOP.md` and `workflow-auto` point to it. The time is passed only after a timeout. After a dropped request (exit 4) it is not, so that a Copilot that is still at work on the head is not given up. For the same reason, Copilot counts as not available only after two drops with no timeout between them.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1001 tests, 957 pass, 0 fail, 44 skipped. Seventeen tests are new. No existing test changed what it expects.
- On PR #310, Copilot was asked again while it reviewed: the command ended with exit 0, but the timeline got no second `review_requested` and no second `copilot_work_started`, and one review came. So the second request was dropped with no error. That is the case this change finds.

CI runs the tests on Windows and Linux.

Not checked: a real drop of a second request after a timeout.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `--requested-at` gives the time of the new request; a start counts only from then on, and the 2 minutes run from then on. A review of the same head still counts. Without the option nothing changes.
- Difference: both take the time from the clock of the computer. The plan takes it from GitHub's answer, because a wrong clock would give a wrong result (plan review, both).
- Taken from the plan review: the time belongs to one head and goes away at a new push (Codex); the test starts the poll 90 seconds after the request (Codex); the check suites are not read with the option (Codex); step 1 of the loop names the option (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex needs-attention (one finding, fixed), Copilot needs-attention (one finding, rejected before), `code-review` no important findings, ended because no finding changed a requirement or a contract. Rejected findings: Codex, `code-review`: a computer clock that is wrong by minutes gives a false drop or a late one: a known limit (State, below); a false drop costs one more request, and the poll after it uses no time. Codex, `code-review`: after an exit 4 no time is passed, so the start of the first request can hide a second drop: on purpose, because Copilot can still be at work on the head; the poll then ends as a timeout, and the rule for timeouts ends the loop. Copilot: the command that reads the time has no test and no rule for a failure: it was tried with a real answer, with no date and with a wrong date; in the last two cases it ends with an error and asks for no review.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for a67adb6 (review limit reached). Rejected findings: none.

## State

Known limit: the 2 minutes run from the time of GitHub to the clock of this computer. A clock that is wrong makes them shorter or longer. A request that was only late is then asked for once more, and the next poll waits for it.

Closes #186

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T19:10:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/391#issuecomment-8128249366

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 27 minutes.**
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
> - **Run ID**: `050d9c0c-a02c-4218-9cc5-672d41ea71e4`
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
> Reviewing files that changed from the base of the PR and between 14fd5b27cbac4bed2d6a50e104edf63d3055fba2 and a67adb6960fdca6ee4387093e35603e1d6227505.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 5</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/poll-reviews.mjs`
> * `.claude/skills/workflow-common/reviewers/copilot-github.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=391)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `a67adb6960fdca6ee4387093e35603e1d6227505`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T19:23:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/391#pullrequestreview-6523281557

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the request-relative timeout change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #186 by timing Copilot’s dropped-request detection from the timeout re-trigger, rather than the original request. This changes the repository’s review workflow; no plugin release is required.

**Changes:**
- Adds optional `--requested-at` timing while preserving same-head review completion and behavior without the option.
- Updates retry instructions and adds tests for re-trigger detection and timestamp validation.

| File | Description |
| ---- | ----------- |
| `tests/​poll-reviews.test.mjs` | Tests re-trigger detection and option validation. |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-github.md` | Documents GitHub timestamp capture and retry rules. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Integrates timestamp-aware timeout retries. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Adds request-relative timing and argument validation. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Updates automated timeout and consecutive-drop handling. |
</details>

<sub>Review effort: Balanced</sub>
