---
kind: "pull"
number: 440
title: "[#165] Add badges and a note on AI use to the README"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T02:44:27Z"
updated_at: "2026-12-30T02:52:15Z"
closed_at: "2026-12-30T02:52:11Z"
merged_at: "2026-12-30T02:52:11Z"
merge_commit: "3fbb00f6c26c516a77434586632b231acaa9925a"
head: "feature/165-readme-badges-and-ai-note"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/440"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,59]
version_set: null
release_runs: []
---

# PR #440: [#165] Add badges and a note on AI use to the README

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T02:44:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/440

## Problem

The README did not say that the code is written with AI help, or how it is checked. It also had no badges (#165).

## Change

No release.

- Four badges below the intro: CI on `main`, the latest release, the licence, and the Node version from `package.json`. Each reads its value live, so a release needs no edit.
- One note of three sentences on AI use, with a link to `docs/development.md`.
- Three statements of the issue are not true today, so the note does not make them: the macOS CI job is paused, the owner can start a run that merges with no question for each merge, and the workflow asks for the approval of the plan only when a ticket starts without an issue.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1165 tests, 1121 pass, 0 fail, 44 skipped.
- The four images were loaded: they show "passing", the latest release, "Apache-2.0" and ">=22".
- The links to the workflow runs and the releases open.

CI runs the tests on Windows and Linux.

Not checked: nothing more.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: `README.md` only, four badges with live values, and one short note.
- Difference to the issue: the note says less, because it must be true. The macOS CI job is paused, and the owner can start a run that merges by the rules of the project.
- Taken from the plan review: the note named the approval of the plan too (both; taken out again in code review round 1, because it is not always true); it says "as a rule" for the reviewers (Codex); it is one quoted block (Codex); the images and the link targets are looked at in GitHub's preview (Codex); all four commands run (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: the statement that the owner approves each plan, because it is not always true. From code review round 1 (`code-review`).

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex `needs-attention` with one finding, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the note says that several AI reviewers read each change, but a history export can merge with a review of Copilot (GitHub) only: by design: the note is about the code; an export PR holds only copies that a command wrote, and a code change needs both local reviewers.
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head b908b91): Copilot (GitHub) no open issues (review 6554526936)

### CodeRabbit closing review (2026-12-30, head b908b91): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #165

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T02:44:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/440#issuecomment-8207729159

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `b908b9121d5e626bbab95473acdcc87399a46ced`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"b908b9121d5e626bbab95473acdcc87399a46ced","coveredCommitId":"b908b9121d5e626bbab95473acdcc87399a46ced","kind":"reviewed"} -->

Documentation-only badges and a short process note, with links and values that resolve; safe to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The README adds four project badges below the introduction and a quoted note about code authorship, AI review, CI coverage, and the merge process.

**Changes: README updates**

|Layer / File(s)|Summary|
|:---|:---|
|**Project badges and AI-use note** <br> `README.md`|Adds four badges and a quoted note describing code authorship, AI review, CI coverage, and the merge process.|

<!-- change_assessment_start -->


**Estimated code review effort:** 1 (Trivial) | ~5 minutes

<!-- change_assessment_commit:"b908b9121d5e626bbab95473acdcc87399a46ced" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Other · **Severity of issue fixed:** Low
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#165`] Add badges and a note on AI use to the README" matches the main change. The raw summary and objectives both describe four live-value badges (CI, release, license, Node version) and a… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#165`] Add badges and a note on AI use to the README" matches the main change. The raw summary and objectives both describe four live-value badges (CI, release, license, Node version) and an AI-use note added to README.md, which is the only changed file. The issue number prefix is a reference and does not hurt clarity. The title is specific and concise, and a teammate scanning history would understand the primary change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=440)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `744da9f4-a01e-45b1-a3e2-f17bd66ad5ba`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 8133c88148eef015aa3bf91863e1cc999907db3a and b908b9121d5e626bbab95473acdcc87399a46ced.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</strong></summary>
<dl>
<dd>
<br>

* `README.md`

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


<!-- [left out: 7052 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `b908b9121d5e626bbab95473acdcc87399a46ced`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T02:46:00Z, https://github.com/tmathura/copilot-plugin-cc/pull/440#pullrequestreview-6554526936

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the README-only update adding status badges and an AI-assisted development note.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Improves the README’s visibility into project status and how AI-assisted development is checked. No runtime changes or release.

**Changes:**
- Adds live CI, release, license, and Node.js requirement badges.
- Adds a short AI-use note linking to the development workflow and reflecting current review, merge, and CI practices.

| File | Description |
| ---- | ----------- |
| `README.md` | Adds four status badges and a linked note on AI-assisted development. |
</details>

<sub>Review effort: Balanced</sub>
