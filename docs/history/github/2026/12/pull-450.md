---
kind: "pull"
number: 450
title: "[#138] Name the case in the error on a What moved section"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T06:11:05Z"
updated_at: "2026-12-30T06:17:22Z"
closed_at: "2026-12-30T06:17:17Z"
merged_at: "2026-12-30T06:17:17Z"
merge_commit: "dc9450adfa454afe28f666e6c50c34734d9efd9d"
head: "bugfix/138-name-delta-error-case"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/450"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: null
release_runs: []
---

# PR #450: [#138] Name the case in the error on a What moved section

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T06:11:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/450

## Problem

The build of a spec review page gave the same error for every previous page that it cannot use for "What moved" (#138). The user could not see which case it was, or what to do.

## Change

No release.

- `.claude/skills/spec-review-page/build.py`: the read of the previous page gives the snapshot, or the reason why there is none. The error on a "What moved" section holds that reason and the step to take: the page does not exist, the skill did not write it, it has no snapshot, or it cannot be read.
- The check that keeps a hand-written page uses the same reason. What it does stays the same.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1176 tests, 1132 pass, 0 fail, 44 skipped.
- Two tests are new: a missing page and a hand-written page. The tests of an empty snapshot and of a page that cannot be read now check the whole text of the error.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); the test of a page that cannot be read runs only on Linux, in CI.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: each case gets its own message with the next step, and the words "no previous page to compare with" stay in each one.
- Taken from the blind plans and the plan review: the one read of the page gives the reason (both). Claude's first plan looked at the disk again, which could not tell an empty snapshot from a page written by hand.
- Taken from the plan review: the present test of a page that cannot be read asks for the case, the error and the step (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: another program can create the file of --out while the builder reads the page of the spec folder, and the build then replaces it: rare case: main has the same gap and a longer one, from this check to the final replace.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for 43054d15 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 43054d1): Copilot (GitHub) no open issues (review 6556203366)

## State

Nothing is left open.

Closes #138

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T06:11:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/450#issuecomment-8211957064

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 43 minutes.**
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
> - **Run ID**: `349194f7-2cbd-4182-b7ae-855c3b29753d`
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
> Reviewing files that changed from the base of the PR and between 1a2e19d1a3dd0975d58c468c1cdf23f96391a301 and 43054d155129b216dc8aaf258e0b790fb7775f86.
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
> * `.claude/skills/spec-review-page/build.py`
> * `tests/spec-review-page.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=450)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `43054d155129b216dc8aaf258e0b790fb7775f86`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T06:12:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/450#pullrequestreview-6556203366

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified in the changes clarifying previous-page errors and recovery guidance.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Improves the spec review page builder’s “What moved” errors so users can identify an unusable previous page and take the right recovery step.

**Changes:**
- Distinguishes missing, hand-written, snapshot-free, and unreadable pages.
- Preserves the existing hand-written-page protection.
- Adds or strengthens tests for each error and recovery message.

| File | Description |
| ---- | ----------- |
| `tests/​spec-review-page.test.mjs` | Checks case-specific errors and recovery steps. |
| `.claude/​skills/​spec-review-page/​build.py` | Retains failure reasons and provides targeted guidance. |
</details>

<sub>Review effort: Balanced</sub>
