---
kind: "pull"
number: 299
title: "[#223] Count the text of new files toward the review limit"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T22:13:51Z"
updated_at: "2026-12-25T22:24:53Z"
closed_at: "2026-12-25T22:20:16Z"
merged_at: "2026-12-25T22:20:16Z"
merge_commit: "445607eec704a80f1dec1bd07627130d1b5f1def"
head: "bugfix/223-limit-untracked-file-text"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/299"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,64]
version_set: "1.0.37"
release_runs: ["v1.0.37"]
---

# PR #299: [#223] Count the text of new files toward the review limit

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T22:13:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/299

## Problem

A review measured only the diff of tracked files against its limit of 256 KB. The text of new (untracked) files was not counted (#223). Each new file up to its own limit was read into memory and put in the prompt, with no limit on the number of files. In a test, 300 new files of 2 KB made a prompt of 615 KB.

## Change

`collectReviewContext` in `plugins/copilot/scripts/lib/git.mjs` now counts the text of new files together with the diff:

- New files may use only the bytes that the diff leaves of the 256 KB. When they need more, reading stops, and the text that was read is dropped.
- The prompt then only names each new file. Copilot reads their text from `untracked.md` in the review's patch folder. The prompt also tells Copilot not to open a new file by its own name, because it can be a link to a file outside the repository.
- `untracked.md` is written one file at a time, so its text is not joined in memory first.

This holds for `/copilot:review`, `/copilot:adversarial-review` and the review gate. The README and `docs/architecture.md` say so. Release 1.0.37, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 745 tests, 702 pass, 0 fail, 43 skipped. Nine tests are new, and no test of `main` changed.
- A script with 300 new files of 2 KB: before the fix, the prompt had the text of all 300 files. After it, the prompt has 8 KB with the 300 names, and `untracked.md` has the 300 texts.

CI passed on Windows and Linux.

Not checked: a real review with Copilot above the limit, and macOS.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** one limit of 256 KB for the diff and the text of the new files together. When it is reached, reading stops, the text that was read is dropped, each file is still named, and the patch folder gives the content.
- **Different:** Codex also wants `untracked.md` written one file at a time, because it is joined in memory now. Codex counts the formatted text, Copilot the bytes of the files.
- **Taken:** the file is written in parts, and the formatted text is counted. Not done: a limit on the number of files, because it does not limit the bytes.

Plan review: 3 rounds, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: the new files may use only what the diff leaves of the limit, in every mode; the review uses the patch folder whenever the text was dropped; tests for the exact limit, a failed write and a file that exists already. Rejected: Codex, Copilot: a bounded read for a file that grows between its size check and its read: `main` does the same, and the issue is about the number of files.

loop ended: no finding changed a requirement or a contract

Dropped after planning: a hint that names the links only inside `untracked.md`, because it helped only after Copilot had read that far (review round 2).

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex `needs-attention`, Copilot `approve`, `code-review` one finding fixed and one rejected, docs check nothing found, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: the diff is read again after its size check, so an edit in between can pass the limit: `main` reads the diff twice in the same way, and the issue is about the text of new files.
- code-review: a new file with a code fence breaks out of its block in the prompt and in `untracked.md`: `main` does the same, and the issue is about the size. It has its own ticket, #297.
- code-review: the text of all new files is in one long `untracked.md`, and Copilot can stop after the first part: the issue asks for the text in the patch folder as it is now, which is one file. It has its own ticket, #298.

PR review: 1 round, Copilot no open issues, CodeRabbit one finding, rejected. Rejected findings: CodeRabbit: the diff is read again after its size check, so the total can pass the limit when a file changes in between: the same point as Codex above, with the same reason.

## State

Left for their own tickets: #297 (a code block in a new file) and #298 (one long file with the text of all new files). Known limits: the names of the new files have no limit, and a file that grows between its size check and its read is read whole, as before.

Closes #223

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T22:14:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/299#issuecomment-8077680546

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>98b62</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `98b62`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"98b624ef0a85ab8c1932804919c693ebfaa62af4","coveredCommitId":"98b624ef0a85ab8c1932804919c693ebfaa62af4","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The review context now applies the 256 KB inline limit to tracked diffs and formatted untracked-file text together. When untracked text exceeds the remaining budget, collection stops and omits that text from the prompt. The prompt names the files, and patch output writes their contents incrementally to `untracked.md`.

**Changes: Untracked file review limit**

|Layer / File(s)|Summary|
|:---|:---|
|**Collect within the shared inline limit** <br> `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs`|Untracked text uses the remaining inline byte budget after tracked diffs. If it does not fit, the prompt lists the new files and directs Copilot to `untracked.md`. Patch output writes file text incrementally. Tests cover byte boundaries, file-read stopping, patch output, and write failures.|
|**Document behavior and version 1.0.37** <br> `.specify/bugs/223-limit-untracked-file-text/*`, `README.md`, `docs/architecture.md`, `plugins/copilot/CHANGELOG.md`, version metadata|Bug records and documentation describe the combined limit and patch-folder behavior. Package and plugin metadata update to version 1.0.37.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"98b624ef0a85ab8c1932804919c693ebfaa62af4" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  ReviewRunner->>collectReviewContext: Collect diff and untracked text within the remaining budget
  collectReviewContext-->>ReviewRunner: Return inline context or lightweight context
  alt Untracked text exceeds the budget
    ReviewRunner->>writeReviewPatches: Write patches and untracked.md
    writeReviewPatches-->>ReviewRunner: Return patch entries
    ReviewRunner->>Copilot: Send prompt with new-file names
    Copilot->>ReviewPatchFolder: Read untracked.md
  end
```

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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#223`] Count the text of new files toward the review limit" matches the main change. The PR makes new-file text share the 256 KB review limit with the tracked-file diff, and it stops readin… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#223`] Count the text of new files toward the review limit" matches the main change. The PR makes new-file text share the 256 KB review limit with the tracked-file diff, and it stops reading when the limit is reached. The raw summary confirms this across git.mjs, the README, the changelog, and the tests. The issue number prefix is a minor style detail and does not make the title unclear.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=299)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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



<!-- internal state start -->


<!-- [left out: 18072 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T22:19:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/299#issuecomment-8077787738

CodeRabbit's finding on `git.mjs` line 601 (use the measured diff text for the budget) is rejected. `main` already measures the diff and then reads it again, and this ticket is about the text of new files. A change of a tracked file between the two reads can make the prompt larger by that change only.

***

**Comment** by `tmathura`, 2026-12-25T22:24:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/299#issuecomment-8077879920

Release run v1.0.37

On Windows, on the merge commit 445607e, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51856595405](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51856595405) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `98b624ef0a85ab8c1932804919c693ebfaa62af4`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T22:16:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/299#pullrequestreview-6510658662

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the change enforcing the shared review-context size limit.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/223-limit-untracked-file-text/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #223 by counting new-file text toward the review context’s shared 256 KB limit, preventing many small files from producing oversized inline prompts.

**Changes:**
- Stops collecting inline new-file text when the combined limit is exceeded.
- Falls back to file names and incrementally written `untracked.md` content.
- Adds regression tests, updates documentation, and bumps the version to 1.0.37.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review-safety.test.mjs` | Tests prompt fallback and write-failure cleanup. |
| `tests/​git.test.mjs` | Tests byte limits and patch output. |
| `README.md` | Documents the shared limit and fallback. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Enforces the combined limit and incremental writing. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.37 fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​architecture.md` | Updates the review-context flow. |
| `.specify/​bugs/​223-limit-untracked-file-text/​test.md` | Records verification results and gaps. |
| `.specify/​bugs/​223-limit-untracked-file-text/​fix.md` | Records implementation details. |
| `.specify/​bugs/​223-limit-untracked-file-text/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `98b624ef0a85ab8c1932804919c693ebfaa62af4`)** by `coderabbitai[bot]`, 2026-12-25T22:19:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/299#pullrequestreview-6510671397

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /><img width="136" height="16" alt="Additional comments" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li><div><strong>Use the measured diff text for the inline budget.</strong></div>
<div><code>plugins/copilot/scripts/lib/git.mjs</code>, lines <code>601</code> · <strong>Functional Correctness</strong> · <strong>Minor</strong> · <strong>Low value</strong></div>
<div>The untracked budget at line 601 subtracts <code>diffBytes</code>, measured at line 593. Lines 416-417 run <code>git diff</code> again when <code>collectWorkingTreeContext</code> builds the prompt. If a tracked file changes in between, the inline diff is larger than the measured size. The untracked text was sized against the old measurement, so the total can exceed the 256 KB shared limit by the size of that change. The pre-change code had the same drift for the diff alone, so this PR extends it to the untracked budget.</div>
<div>Fix: capture the staged and unstaged output while measuring, and reuse it only when it fits the limit. Keep the <code>maxBuffer</code> bound for oversized diffs. Do not read the full diff strings before measurement. Pass the captured strings to <code>collectWorkingTreeContext</code>, so the prompt uses the measured bytes. Lines 416-417 then need no second read when the captured text is supplied.</div>
<div>As per PR objectives, the shared byte limit applies to tracked diffs and untracked text together.</div>
<!-- cr-comment:v1:079952f8dc3f5be7ffb3c518 --></li>
</ol>

</dd></dl>

</details>

</dd></dl>

<h6>
<details>
<summary><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="12" height="12" align="absmiddle" alt=""></picture> Review info</summary>
<dl>
<dd>
<br>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</summary>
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
- **Run ID**: `b821f6fa-c7f6-49fb-883e-40c76e56c68b`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between c4397863e8f5f4e6e08b6a81baed969490e0385f and 98b624ef0a85ab8c1932804919c693ebfaa62af4.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 13</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/223-limit-untracked-file-text/assessment.md`
* `.specify/bugs/223-limit-untracked-file-text/fix.md`
* `.specify/bugs/223-limit-untracked-file-text/review.html`
* `.specify/bugs/223-limit-untracked-file-text/test.md`
* `README.md`
* `docs/architecture.md`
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

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=b619d95f-a549-443f-b5ef-45651d08b323 attempt=c6f0b3ab-a8bb-4276-a142-75a407c43a18 batch=1/1 -->
