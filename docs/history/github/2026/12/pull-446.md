---
kind: "pull"
number: 446
title: "[#136] Read the previous review page only once"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T04:50:02Z"
updated_at: "2026-12-30T04:56:44Z"
closed_at: "2026-12-30T04:56:37Z"
merged_at: "2026-12-30T04:56:37Z"
merge_commit: "f905e04528f0b2000f8645b6fbfff4c17b9a6322"
head: "feature/136-read-previous-page-once"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/446"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,56]
version_set: null
release_runs: []
---

# PR #446: [#136] Read the previous review page only once

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T04:50:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/446

## Problem

The builder of the spec review page read the previous page twice (#136): once to see if it may write over it, and once for the hint and the check of "What moved". Without `--out`, or when `--out` named the page of the spec folder in another way, both reads were of the same file. They could disagree when the file changed in between.

## Change

No release.

- `.claude/skills/spec-review-page/build.py`: when both paths are the same file, the result of the first read is used for all checks. A preview in another file still reads the page of the spec folder too. The error texts do not change.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1171 tests, 1127 pass, 0 fail, 44 skipped.
- Three new tests count the reads: one without `--out`, one with a relative path to the page of the spec folder, two for a preview. No test of `main` changed.
- By hand, in a case-sensitive folder on Windows: a preview named `REVIEW.html` is compared with `review.html`, not with itself. No test guards this, because not each computer has such a folder.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); an `--out` with a short Windows name (the check of the operating system for the same file covers it).

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: when the page to write is the page of the spec folder, the first read is used for both checks. A preview file still gets a second read.
- The plan review of Codex is applied. The error texts do not change.
- Plan review: 1 round, Codex `needs-attention`, Copilot CLI `approve`.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex `needs-attention`, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Round 1 fixed one finding of Codex: a preview whose path differs from the page only in letter case counted as the page. Rejected findings: Codex: another program can replace the preview by a hard link to the page between the read and the check for the same file: rare case: the issue asks for this check at this place, and nothing in the workflow makes such a link.
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head f9d5e4b): Copilot (GitHub) no open issues (review 6555516125)

### CodeRabbit closing review (2026-12-30, head f9d5e4b): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #136

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T04:50:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/446#issuecomment-8210315688

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `f9d5e4b8a960eba008e6f5d487ba846679aa9fde`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"f9d5e4b8a960eba008e6f5d487ba846679aa9fde","coveredCommitId":"f9d5e4b8a960eba008e6f5d487ba846679aa9fde","kind":"reviewed"} -->

This is a small internal optimization to a documentation page builder that avoids a duplicate file read, and it is ready to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The builder now reuses the first previous-page snapshot when the output is the spec page. Preview outputs still read the spec page separately. Tests verify read counts and generated output for both cases.

**Changes: Previous page snapshot reuse**

|Layer / File(s)|Summary|
|:---|:---|
|**Reuse snapshot and verify read counts** <br> `.claude/skills/spec-review-page/build.py`, `tests/spec-review-page.test.mjs`|`same_file` accepts a `pathlib.Path` or string. When the output resolves to the spec page, the builder reuses the output snapshot. Tests verify one read for the spec page, two reads for a preview, and the generated output.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"f9d5e4b8a960eba008e6f5d487ba846679aa9fde" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Bug fix
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#136`] Read the previous review page only once" names the main change: the builder now reads the spec folder's review.html once and reuses that snapshot when the output is the same file. It… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#136`] Read the previous review page only once" names the main change: the builder now reads the spec folder's review.html once and reuses that snapshot when the output is the same file. It matches linked issue `#136` and the read-count tests. The issue number prefix is harmless context, and the title is specific enough for a teammate scanning history.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=446)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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



<!-- recent_review_start -->

<h6>
<details>
<summary><strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="12" height="12" align="absmiddle" alt=""></picture> Recent review info</strong></summary>
<dl>
<dd>
<br>

<!-- review_info_content -->
<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</strong></summary>
<dl>
<dd>
<br>

- **Source mode**: Auto
- **Repository**: Unavailable
- **Branch**: Unavailable
- **File**: No configuration file from this repository applied
- **Commit**: Unavailable
- **Layers**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `a5e61672-4e49-47f2-89b3-bc35ea3bb144`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 5256d2f274898196376a0eae32686552f15ff6ea and f9d5e4b8a960eba008e6f5d487ba846679aa9fde.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/spec-review-page/build.py`
* `tests/spec-review-page.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- recent_review_end -->

<!-- internal state start -->


<!-- [left out: 8852 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `f9d5e4b8a960eba008e6f5d487ba846679aa9fde`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T04:51:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/446#pullrequestreview-6555516125

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the snapshot-reuse change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #136 by reusing the previous-page snapshot when the output names the spec folder’s `review.html`, avoiding inconsistent duplicate reads.

**Changes:**
- Reuses the first read for same-file outputs while preserving separate reads for previews.
- Adds read-count tests for default, relative-path, and preview outputs.
- Preserves existing error messages; no plugin release changes.

| File | Description |
| ---- | ----------- |
| `tests/​spec-review-page.test.mjs` | Tests snapshot reuse and separate preview reads. |
| `.claude/​skills/​spec-review-page/​build.py` | Reuses the snapshot when both paths identify the same file. |
</details>

<sub>Review effort: Balanced</sub>
