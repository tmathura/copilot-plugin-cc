---
kind: "pull"
number: 389
title: "[#185] Read every review thread and every finding in a Copilot review body"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T18:18:20Z"
updated_at: "2026-12-27T18:24:37Z"
closed_at: "2026-12-27T18:24:32Z"
merged_at: "2026-12-27T18:24:32Z"
merge_commit: "ee0f8e967793a6c8706c4b6b06af430058abdf40"
head: "feature/185-read-every-review-thread"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/389"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: null
release_runs: []
---

# PR #389: [#185] Read every review thread and every finding in a Copilot review body

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T18:18:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/389

## Problem

The PR review loop read the first 100 threads and the last 20 reviews of a PR, and did not notice when there were more (#185). It also knew only one part of a Copilot review body that can hold findings.

## Change

No release.

Rule texts only:

- `PR-REVIEW-LOOP.md`, step 3: the query reads the newest 100 threads and reviews, and then the older pages. The number of different ids must be equal to the count that GitHub gives.
- `reviewers/copilot-github.md`: a list of what counts as a finding in a review body (previously missed issues, open issues, a defect, or a request to look at or check one part, under "Needs a closer look"), and what does not. A request that cannot be done here is rejected with that reason and named under "Not checked:".

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 984 tests, 940 pass, 0 fail, 44 skipped. No test changed.
- The query from the rule text, on PR #106: with a page size of 100, 8 of 8 threads and 21 of 21 reviews in one page. With a page size of 2, the same numbers in 11 pages. On PR #373: 9 of 9 threads and 14 of 14 reviews. The query for the older comments of one thread, with a page size of 1: 2 of 2 comments.

CI runs the tests on Windows and Linux.

Not checked: a PR with more than 100 threads, and a thread with more than 50 comments.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: read the threads page by page, compare the number of ids with `totalCount`, and list what counts as a finding in a review body.
- Difference: Codex puts that list in the loop file. Copilot and Claude put it in the file of the reviewer, because since #188 each reviewer's file says how to read its review. The loop file points to it by name.
- Taken from the plan review: older reviews and older comments of a thread are read by their cursor too (both); an "open issues" item counts also after its thread was resolved (Codex); the four checks are named (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied, but the copy of the list in the loop file (Codex, see above).

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds, last result Codex needs-attention (one finding fixed, one rejected), Copilot needs-attention (three findings rejected), `code-review` no important findings, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a reply that comes after the threads were read can stay unread when the thread is resolved: `main` reads each thread once too, and no read can close that gap. Codex: a rewrite of the PR body can lose the line under "Not checked:": the rejected finding stays in Review rounds, and "PR body" in `REFERENCE.md` puts each check that did not run under "Not checked:" at each rewrite. Copilot: the text does not say how the reviews that the last round read are known, and a first round has none: the rule says "or none is left", so a first round reads all pages, and the loop reads every review since the last round as before. Copilot: the query for older threads reads the newest reviews again: this costs nothing more than one call, and the count of different ids is not changed by a repeat. Copilot: the count does not say how ids of several pages are joined, and a new thread between two reads gives a wrong count: the text counts the different ids of all pages, and a wrong count is read once more before the stop. Copilot: the diff does not show the run of the query on a real PR: this body holds it, for both queries.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 9aca9e3 (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #185

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T18:18:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/389#issuecomment-8127223663

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 12 minutes.**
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
> - **Run ID**: `58653be3-d6f2-4c14-907d-ed44c358f9bd`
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
> Reviewing files that changed from the base of the PR and between b34c8704609cbaf29ecc9016955a4a7c6ee9b9c5 and 9aca9e3ce24745c35368688f8b38782fae0ac2df.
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
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/reviewers/copilot-github.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=389)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `9aca9e3ce24745c35368688f8b38782fae0ac2df`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T18:20:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/389#pullrequestreview-6522984659

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the review-workflow rule updates.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates the PR review workflow rules to read all review feedback, addressing #185 without changing plugin runtime code or requiring a release.

**Changes:**
- Adds backward pagination and distinct-ID count checks for threads, reviews, and thread comments.
- Clarifies which Copilot review-body items count as findings and how to record checks that cannot run.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-github.md` | Defines review-body findings, exclusions, and handling of unavailable checks. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Adds pagination and completeness checks for review feedback. |
</details>

<sub>Review effort: Balanced</sub>
