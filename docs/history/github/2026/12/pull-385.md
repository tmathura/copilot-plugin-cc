---
kind: "pull"
number: 385
title: "[#255] Count a CodeRabbit review that is carried forward"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T16:33:40Z"
updated_at: "2026-12-27T16:39:51Z"
closed_at: "2026-12-27T16:39:46Z"
merged_at: "2026-12-27T16:39:46Z"
merge_commit: "c8e2e6afbb123bf04e56ae7ad2a4eaa8b7dcfd44"
head: "bugfix/255-count-carried-forward-review"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/385"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,51]
version_set: null
release_runs: []
---

# PR #385: [#255] Count a CodeRabbit review that is carried forward

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T16:33:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/385

## Problem

`poll-reviews.mjs` counted a CodeRabbit check run only when its summary starts "Result: Success - Review completed" (#255). When CodeRabbit has nothing new to review on a head, the summary can start "Result: Success - Prior review carried forward". The poll then waited until its time limit.

## Change

No release.

- `poll-reviews.mjs`: the summary can start with both texts. All other conditions stay: the run is completed, its conclusion is success, and nothing names a pause or a limit.
- The header and `reviewers/coderabbit.md` name the new text.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 973 tests, 929 pass, 0 fail, 44 skipped. Eight tests are new. One of them fails without the change; the other seven make sure that the new text counts only under the same conditions.

CI runs the tests on Windows and Linux.

Not checked: a real check run with the new text. The text comes from the issue.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the check of the summary text also takes `Result: Success - Prior review carried forward`. All other conditions stay. The header and `reviewers/coderabbit.md` name the case.
- Taken from Copilot: a test with a carried-forward run that also names a pause or a limit.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied: the word boundary holds for both phrases, and tests for a run that is not completed and for a summary that names a limit.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` no finding. Rejected findings: none.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 94c72b3 (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #255

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T16:33:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/385#issuecomment-8125124227

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 45 minutes.**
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
> - **Run ID**: `51925096-b226-4543-a430-59dde9690d0c`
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
> Reviewing files that changed from the base of the PR and between 7a21b4e9e53f1319259ab2bde4ec62f17bf389de and 94c72b354c44f9fbf96ec823a0059d66c9255292.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 3</strong></summary>
> <dl>
> <dd>
> <br>
> 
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=385)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `94c72b354c44f9fbf96ec823a0059d66c9255292`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T16:35:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/385#pullrequestreview-6522471437

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the change recognizing carried-forward CodeRabbit reviews.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #255 by allowing the review poll to recognize successful CodeRabbit reviews carried forward to the current head, avoiding unnecessary timeouts.

**Changes:**
- Accepts the carried-forward summary while preserving existing completion, success, pause, and limit checks.
- Updates documentation and adds eight tests covering acceptance and rejection conditions.

| File | Description |
| ---- | ----------- |
| `tests/​poll-reviews.test.mjs` | Tests carried-forward success and rejection conditions. |
| `.claude/​skills/​workflow-common/​reviewers/​coderabbit.md` | Documents the accepted carried-forward result. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Recognizes carried-forward reviews and updates the header. |
</details>

<sub>Review effort: Balanced</sub>
