---
kind: "pull"
number: 306
title: "[#247] Check the release tag again just before each publish"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T01:17:03Z"
updated_at: "2026-12-26T01:22:40Z"
closed_at: "2026-12-26T01:22:36Z"
merged_at: "2026-12-26T01:22:36Z"
merge_commit: "9c9697f41ee6448072b7c2bebe426439eaeb427e"
head: "feature/247-check-tag-before-publish"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/306"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: null
release_runs: []
---

# PR #306: [#247] Check the release tag again just before each publish

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T01:17:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/306

## Problem

Before a release is published, the run checks that its tag does not point at another commit (#247). That check was only in `Result`, before the notes were made and before the owner answered. A tag that came in between was not seen, and a publish by hand had no check at all.

## Change

Rule texts only, no release:

- `RELEASE.md`: the check is now **Tag check** at the start of `Publishing`. It runs right before each `gh release create`, after the notes are ready and after any answer of the owner. `Result` still does it once before the owner is asked.
- The publish command is in a block of its own, so one call cannot run past the check.
- Both publish blocks start with a comment that says to do the check now.
- `workflow-manual` Step 9, the row in `workflow-auto` and `docs/development.md` point to it, also for a publish by hand. So does `RELEASE-RECORD.md`, for a run that the owner finishes by hand.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 769 tests, 726 pass, 0 fail, 43 skipped. No test changed.
- The tag query, once on a tag that exists and once on one that does not.

CI runs the tests on Windows and Linux.

Not checked: a real release with a tag on another commit.

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the tag check moves to the start of "Publishing", is there only once, and "Result" and `docs/development.md` point to it.
- Taken from Codex: "Result" keeps its early check through the pointer.
- Taken from the plan review: the command block does not hold the `ls-remote` command, because a shell goes on after a wrong answer (Codex); for a tag with its own object, the commit in the `^{}` line counts (Codex); `docs/development.md` says where to run the check (Codex); the checks are named (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result `code-review` no findings, Codex `needs-attention`, Copilot `needs-attention`, ended because no finding changed a requirement or a contract. Rejected findings: Copilot: the edits of `workflow-auto` and `workflow-manual` are not in the plan: round 1 found that both named the publish command with no tag check, and they only point to the check.
PR review: 1 round, Copilot: no open issues. CodeRabbit: not available for a4fe936 (review limit reached). Rejected findings: none.

## State

A tag that comes in between the check and the publish is still possible. #251 closes that.

Closes #247

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T01:17:10Z, https://github.com/tmathura/copilot-plugin-cc/pull/306#issuecomment-8081094809

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 16 minutes.**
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
> - **Run ID**: `56d78d14-67b0-42be-9c90-a182eeba8b4c`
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
> Reviewing files that changed from the base of the PR and between 2786f9faada911e81c27d3de2299b5c513da7a27 and a4fe9366bede6334b58f5bd6dbff1e9a659adde6.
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
> * `.claude/skills/workflow-common/RELEASE-RECORD.md`
> * `.claude/skills/workflow-common/RELEASE.md`
> * `.claude/skills/workflow-manual/pr-and-merge.md`
> * `docs/development.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=306)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `a4fe9366bede6334b58f5bd6dbff1e9a659adde6`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T01:19:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/306#pullrequestreview-6511520574

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the documentation-only release workflow update.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This documentation-only PR strengthens the release workflow by requiring a fresh tag check immediately before publishing, including manual releases. The remaining check-to-publish race is tracked separately in #251.

**Changes:**
- Centralizes the tag check in the publishing instructions while preserving the early check.
- Separates publish commands from preparation steps.
- Updates automated and manual workflows to reference the check.

| File | Description |
| ---- | ----------- |
| `docs/​development.md` | References the check for manual releases. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Requires rechecking after owner approval. |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Defines the pre-publish check and isolates publish commands. |
| `.claude/​skills/​workflow-common/​RELEASE-RECORD.md` | Directs manual completion to the publishing rules. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | References the check for automated publishing. |
</details>

<sub>Review effort: Balanced</sub>
