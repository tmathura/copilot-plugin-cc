---
kind: "pull"
number: 352
title: "[#297] Keep a new file with a code block inside its own block"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T23:47:08Z"
updated_at: "2026-12-26T23:57:21Z"
closed_at: "2026-12-26T23:52:33Z"
merged_at: "2026-12-26T23:52:33Z"
merge_commit: "398902458a527d5a9b3b8937445534dfd05c4ed8"
head: "bugfix/297-fence-new-file-text"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/352"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: "1.0.54"
release_runs: ["v1.0.54"]
---

# PR #352: [#297] Keep a new file with a code block inside its own block

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T23:47:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/352

## Problem

A review shows the text of each new file between two lines of three backticks. A code block in the file ended that block early, so the rest of the file could look like text of the review, or like another new file (#297).

## Change

- The lines around the text are now one backtick longer than the longest run of backticks in it, and three at least (`formatUntrackedFile` in `plugins/copilot/scripts/lib/git.mjs`). This holds for the prompt and for `untracked.md`.
- The README names the difference from the Codex plugin.

Release 1.0.54, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 864 tests, 820 pass, 0 fail, 44 skipped. Five tests are new. No test of `main` changed.
- A script with a new file that has a code block: with the new code, the whole file is inside one block.

CI runs the tests on Windows and Linux.

Not checked: a live review with a real Copilot, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `formatUntrackedFile` counts the longest run of backticks in the text, and the fence is one longer, three at least. One function gives the text for every output.
- They differ on the tests. Codex checks the prompt that Copilot gets, Copilot and Claude check the collected context. The plan does both.
- Taken from the plan review: a true sentence on file names, which are not quoted (Codex, Copilot); a test at the exact size limit and with no final new line (Codex); all outputs of the present test helper, and more fence lengths (Copilot).
- Not taken: a check of file names with a new line in them (Codex, as its own issue): it is rare, and nobody has seen it. The order of the merges in the plan (Codex, Copilot): the version is set when the ticket is worked on.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `approve`, `code-review` two findings, both rejected, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a new file that grows from under 24 KB to about 179 MB of only backticks between the size check and the read stops the review: no real file does that, and main has no second size check. code-review: two more places where text of the repo is not marked off in the prompt: main does the same, and the issue is about the block of a new file.
PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

## State

Nothing is left open.

Closes #297

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T23:47:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/352#issuecomment-8106704924

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>5545b</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `5545b`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"5545be3e9f1492e1bb6ab481413f9a5506ae077a","coveredCommitId":"5545be3e9f1492e1bb6ab481413f9a5506ae077a","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Untracked-file text now uses a Markdown fence longer than any backtick run in the text, with a minimum of three backticks. Tests cover inline prompt output and `untracked.md`. Bug documentation and 1.0.54 release metadata are also added or updated.

**Changes: Untracked File Fencing**

|Layer / File(s)|Summary|
|:---|:---|
|**Fence selection and output tests** <br> `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs`|`formatUntrackedFile` selects a fence longer than the longest backtick run, with a minimum of three. Tests cover inline and stored output, byte limits, and a large file read.|
|**Bug record and documentation** <br> `.specify/bugs/297-fence-new-file-text/*`, `README.md`|The bug records document the reported issue, the fence rule, and reported verification results. The README contrasts the fence behavior with Codex.|
|**Patch release metadata** <br> `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `plugins/copilot/CHANGELOG.md`|The package, marketplace, and plugin versions change to 1.0.54. The changelog describes the untracked-file display change.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"5545be3e9f1492e1bb6ab481413f9a5506ae077a" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the issue number and the main change: a new file that contains a code block stays inside its own fence block. The raw summary and objectives confirm that formatUntrackedFile now picks … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the issue number and the main change: a new file that contains a code block stays inside its own fence block. The raw summary and objectives confirm that formatUntrackedFile now picks a fence longer than the longest backtick run in the file text, which keeps each file in its own block. The title is specific and matches the primary change, so it passes.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=352)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `1ffcce9e-dc70-4d75-9d27-de95fb06ccd7`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between c83f2b5386a7c5e20127a122b6fd9814d4b0aa0f and 5545be3e9f1492e1bb6ab481413f9a5506ae077a.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 12</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/297-fence-new-file-text/assessment.md`
* `.specify/bugs/297-fence-new-file-text/fix.md`
* `.specify/bugs/297-fence-new-file-text/review.html`
* `.specify/bugs/297-fence-new-file-text/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/git.test.mjs`
* `tests/runtime-review-safety.test.mjs`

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


<!-- [left out: 13616 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-26T23:57:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/352#issuecomment-8106892825

Release run v1.0.54

On Windows, on the merge commit 3989024, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 52027655896](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52027655896) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `5545be3e9f1492e1bb6ab481413f9a5506ae077a`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T23:49:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/352#pullrequestreview-6518032480

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the untracked-file Markdown fence fix.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/297-fence-new-file-text/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #297 by keeping untracked-file contents inside their Markdown block, preventing embedded code fences from disrupting review prompts or `untracked.md`.

**Changes:**
- Sizes outer fences above the longest backtick run, with a minimum of three.
- Adds formatting, boundary, and output regression tests.
- Documents the fix and updates release versions to 1.0.54.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review-safety.test.mjs` | Checks prompt and patch-file output. |
| `tests/​git.test.mjs` | Covers fence formatting and boundary cases. |
| `README.md` | Documents the upstream difference. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Computes content-safe fences. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​bugs/​297-fence-new-file-text/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​297-fence-new-file-text/​fix.md` | Records implementation details. |
| `.specify/​bugs/​297-fence-new-file-text/​assessment.md` | Records diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
