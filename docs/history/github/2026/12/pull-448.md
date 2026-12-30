---
kind: "pull"
number: 448
title: "[#137] Do not count an empty snapshot as a previous page"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T05:30:24Z"
updated_at: "2026-12-30T05:37:28Z"
closed_at: "2026-12-30T05:37:21Z"
merged_at: "2026-12-30T05:37:21Z"
merge_commit: "2be001070defca4c9bc61e40597277758a66cd0a"
head: "feature/137-empty-snapshot-no-previous"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/448"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,56]
version_set: null
release_runs: []
---

# PR #448: [#137] Do not count an empty snapshot as a previous page

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T05:30:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/448

## Problem

A spec review page with an empty snapshot counted as a previous page (#137). So a page could show "What moved" with no commit to start from. Such pages are from before #135, which refuses an empty snapshot.

## Change

No release.

- `.claude/skills/spec-review-page/build.py`: the read of the previous page gives two answers: did the skill write it, and which snapshot does it have. A page with an empty snapshot may still be written over. A "What moved" section fails the build then, and the error says that the page carries no snapshot.
- `.claude/skills/spec-review-page/SKILL.md`: the rule on "What moved" asks for a snapshot that is not empty. The command that takes the snapshot leaves `review.html` out, so a commit of the page alone does not move it.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1174 tests, 1130 pass, 0 fail, 44 skipped.
- The test that allowed an empty snapshot is turned round, as the decision in the issue asks. It runs for an empty snapshot and for one of only spaces. One more test shows that such a page is written over when there is no "What moved" section.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); the tests of a page that cannot be read run only on Linux, in CI.

## Plan comparison

Decision, 2026-12-25: a page with an empty snapshot is no previous page. The owner gave the permission to take the recommendation.

- Codex, Copilot CLI (blind plans) and Claude agree: such a page counts as written by the skill, so it may be written over, but it gives no start for "What moved". The error says that it carries no snapshot. The snapshot command leaves `review.html` out.
- Taken from the plan review: the test empties the snapshot in a page that was built well, because #135 refuses an empty one (both); a snapshot of only spaces counts as empty (both); the rule on "What moved" in `SKILL.md` says it too (Codex); the command keeps its output form (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: an older version of the page that the caller names cannot be used when the page in the folder has an empty snapshot: rare case: none of the 48 snapshots ever committed is empty, and the builder refuses to make one since #135.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for 0300b62a (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 0300b62): Copilot (GitHub) no open issues (review 6555868459)

## State

Nothing is left open.

Closes #137

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T05:30:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/448#issuecomment-8211130859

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
> - **Run ID**: `cc940812-2651-4706-940a-966977994fb6`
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
> Reviewing files that changed from the base of the PR and between 43976cf0e030a816c275da194b22fdd2ea214e7a and 0300b62aea3e8d3fbfbf3eea3ab491da955b130f.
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
> * `.claude/skills/spec-review-page/SKILL.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=448)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `0300b62aea3e8d3fbfbf3eea3ab491da955b130f`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T05:32:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/448#pullrequestreview-6555868459

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of the changes separating legacy-page replacement eligibility from snapshot validity.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Implements #137’s decision: empty snapshots cannot support “What moved,” but legacy pages remain eligible for replacement.

**Changes:**
- Separates page replacement eligibility from snapshot validity.
- Documents the nonempty snapshot requirement and excludes `review.html` from snapshot selection.
- Tests empty and whitespace-only snapshots, rejection without overwriting, and replacement without “What moved.”

| File | Description |
| ---- | ----------- |
| `tests/​spec-review-page.test.mjs` | Tests rejection, preservation, and replacement of legacy pages. |
| `.claude/​skills/​spec-review-page/​SKILL.md` | Clarifies snapshot requirements and updates the snapshot command. |
| `.claude/​skills/​spec-review-page/​build.py` | Separates overwrite eligibility from snapshot validity and clarifies errors. |
</details>

<sub>Review effort: Balanced</sub>
