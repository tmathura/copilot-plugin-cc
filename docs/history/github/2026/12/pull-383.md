---
kind: "pull"
number: 383
title: "[#280] Do not count a CodeRabbit thread reply as a review in the poll"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T15:56:46Z"
updated_at: "2026-12-27T16:04:05Z"
closed_at: "2026-12-27T16:04:00Z"
merged_at: "2026-12-27T16:04:00Z"
merge_commit: "a88922c13addf827ff848cbbe83df7812ce9dcf1"
head: "bugfix/280-skip-coderabbit-thread-reply"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/383"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,53]
version_set: null
release_runs: []
---

# PR #383: [#280] Do not count a CodeRabbit thread reply as a review in the poll

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T15:56:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/383

## Problem

GitHub also makes a review with an empty body when CodeRabbit only answers in a thread (#280). `poll-reviews.mjs` took it for the review of the new head and ended the wait too early. This was seen in PR #278, while CodeRabbit was rate limited.

## Change

No release.

- `poll-reviews.mjs`: a CodeRabbit review with no body counts only when one of its comments is new, and not a reply. A review with a body counts as before.
- The comments are read only for such a review, and only when no other sign says that CodeRabbit is done. A failed read ends the poll with exit 2, as each other failed read does.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 965 tests, 921 pass, 0 fail, 44 skipped. Eight tests are new. Six of them fail without the change. The CodeRabbit review in one existing test now has a body, as a real one has; what that test checks is the same.
- The reply field was read on real CodeRabbit reviews (PRs 278 and 381): each thread reply made a review with no body, and its comment had `in_reply_to_id`. Each real review had a body.

CI runs the tests on Windows and Linux.

Not checked: a new thread reply of CodeRabbit on a live PR after this change.

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: a CodeRabbit review of the head with no text counts only when it starts a thread of its own. A review with text counts, as before.
- They differ on the read. Codex and Copilot read all review comments of the PR and match the review id. The plan reads the comments of that one review.
- Taken from Codex: a test that a reply review does not hide the review limit, and one that a comment of another review does not count.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Applied: each empty review is read, not only the first (Copilot); the read uses the shared read function (both); the fake `gh` tells the two kinds of comments apart, and the present fixture gets a body (Codex). Rejected: exit 5 does not exist (Copilot): it is on `main` since #286.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `approve`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a failed read of the comments of a review with no body ends the poll, also when an earlier try saw that CodeRabbit is done: each read of the poll does so on main, #187 gives all of them a retry, and a real CodeRabbit review has a body and needs no such read.
PR review: 1 round (Copilot: no open issues; its remark on the reply field was checked on real reviews). CodeRabbit: not available for 02e8535 (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #280

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T15:56:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/383#issuecomment-8124377402

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 22 minutes.**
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
> - **Run ID**: `2571874e-d311-46c3-b2ac-c4d6582dc1da`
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
> Reviewing files that changed from the base of the PR and between 288fa0c1500502a0141b899bd5a36da7938a4f56 and 02e853536739bd5c0cee622659b75b6abfc58239.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-common/poll-reviews.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=383)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `02e853536739bd5c0cee622659b75b6abfc58239`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T15:59:41Z, https://github.com/tmathura/copilot-plugin-cc/pull/383#pullrequestreview-6522295937

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The completion gate relies on review-scoped REST replies exposing in_reply_to_id, but this contract remains unverified against a live CodeRabbit reply and is supported only by synthetic fixtures.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes review polling so CodeRabbit thread replies do not falsely signal that the current PR head has been reviewed.

**Changes:**
- Requires a new top-level comment for an empty-body CodeRabbit review to count.
- Reads review comments only when needed; failed reads return exit 2.
- Adds regression coverage without changing plugin runtime code.

| File | Description |
| ---- | ----------- |
| `tests/​poll-reviews.test.mjs` | Adds reply-filtering regressions and review-specific comment fixtures. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Refines CodeRabbit completion detection and updates header documentation. |
</details>

<sub>Review effort: Balanced</sub>
