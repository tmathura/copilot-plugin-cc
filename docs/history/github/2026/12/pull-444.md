---
kind: "pull"
number: 444
title: "[#135] Reject empty header values in the spec review page builder"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T04:04:02Z"
updated_at: "2026-12-30T04:11:25Z"
closed_at: "2026-12-30T04:11:19Z"
merged_at: "2026-12-30T04:11:19Z"
merge_commit: "972dd3f403649282b8157349b7fee4802f11a686"
head: "bugfix/135-refuse-empty-header-values"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/444"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,53]
version_set: null
release_runs: []
---

# PR #444: [#135] Reject empty header values in the spec review page builder

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T04:04:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/444

## Problem

The builder of the spec review page took an empty or blank `--ticket`, `--title`, `--snapshot` or `--date` (#135). It then wrote a page with an empty header, and the next build could not tell which commit the page was made from.

## Change

No release.

- `.claude/skills/spec-review-page/build.py`: the four values are stripped. An empty one stops the build with exit code 2 and names the option, before a file is read or written.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1168 tests, 1124 pass, 0 fail, 44 skipped.
- Three new tests: a blank `--snapshot` and an empty `--title` are refused and change no page, and a value is written without the spaces around it. One test of `main` changed: it built its old page with an empty snapshot, which is refused now, so it empties the snapshot in a good page. What it checks stays the same.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); an empty `--ticket` and an empty `--date` (they use the same function).

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: one argparse type function strips the four values and refuses an empty one.
- Taken from the plan review: a present test builds its old page with an empty snapshot, so it now empties the snapshot in a good page (Codex, Copilot CLI); a test with no page there before (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the skill still asks for a "What moved" section when the previous page has an empty snapshot: out of scope: `main` does the same, and #137 changes this rule.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for a06f788f (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head a06f788): Copilot (GitHub) no open issues (review 6555195931)

## State

Nothing is left open.

Closes #135

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T04:04:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/444#issuecomment-8209375572

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 44 minutes.**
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
> - **Run ID**: `d2a6fc7e-a3f4-421f-9a38-9a460ac4da96`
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
> Reviewing files that changed from the base of the PR and between 364f5b2ec55dd8e685c8a9cdc5a23761091d9b59 and a06f788f24076c0ecfebf40210207a7d7d6f8e3c.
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=444)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `a06f788f24076c0ecfebf40210207a7d7d6f8e3c`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T04:05:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/444#pullrequestreview-6555195931

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the header-validation changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Tightens header validation in the spec review page builder, addressing #135 without changing the plugin runtime or requiring a release.

**Changes:**
- Trims `--ticket`, `--title`, `--snapshot`, and `--date`; rejects blank values before file access.
- Adds rejection and trimming tests while preserving coverage for legacy pages with empty snapshots.

| File | Description |
| ---- | ----------- |
| `tests/​spec-review-page.test.mjs` | Tests invalid headers, unchanged output, and whitespace trimming. |
| `.claude/​skills/​spec-review-page/​build.py` | Adds shared argparse validation for the four header options. |
</details>

<sub>Review effort: Balanced</sub>
