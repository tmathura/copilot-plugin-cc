---
kind: "pull"
number: 523
title: "[#517] Name the failure in the summary of a failed task"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T08:56:47Z"
updated_at: "2027-01-01T09:09:45Z"
closed_at: "2027-01-01T09:02:46Z"
merged_at: "2027-01-01T09:02:46Z"
merge_commit: "b99d454bc5b60d1f6ac4c3af9e7cb4209174e1ee"
head: "bugfix/517-name-failure-in-task-summary"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/523"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,65]
version_set: "1.0.70"
release_runs: ["v1.0.70"]
---

# PR #523: [#517] Name the failure in the summary of a failed task

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T08:56:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/523

## Problem

A task of `/copilot:rescue` can fail after Copilot has sent some text. The summary of its job was then the first line of that text, for example "I fixed the null check.", and did not say that the task failed (#517).

## Change

- The summary of a failed task is now `Task failed:` and the first line of the reason. When Copilot gives no error text, the reason names its exit code.
- A failed task with no answer gets the same start. Before, its summary was only the reason.
- The review gate runs its review as a task, so this holds for the summary of a gate review that failed too. The gate does not read it.
- `status --json` and `task-resume-candidate --json` show the saved summary, so they show the new text. Their fields did not change.
- The summary of a task that succeeded, and what `task` prints with and without `--json`, did not change. When only the stop of Copilot failed, the summary is that error, as before.
- Patch release 1.0.70, because it only fixes a defect.

Bug notes: [`.specify/bugs/517-name-failure-in-task-summary/`](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/517-name-failure-in-task-summary). Constitution Check: each principle is met or not relevant. Deviations in `fix.md`: a comment and a sentence in the docs, from review round 1.

Upstream builds the summary in the same way. No code was taken from there.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- `npm test`: 1292 tests, 1249 passed, 0 failed, 43 skipped.
- Three new tests: a task that fails after a text, the same with no error text, and a task that fails with no answer. Each one failed before the fix, because of the summary.
- The same cases were run by hand on the old and the new code, with the fake Copilot.

CI runs the same commands on Linux and Windows for the head of this PR.

Not checked: a real Copilot run that fails. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: `executeTaskRun` looks at the status first. For a failed task, the summary is `Task failed: ` and the first line of the reason that `explainFailedRun` gives. The stop error stays the summary when Copilot cannot be stopped.
- Taken from Codex: the reason that the JSON output has already is used again, and a test checks that `status <job id>` shows the summary.
- Added by Claude: a test for a failed task with no answer, the text in `docs/operations.md`, and a row in the README on the difference from the Codex plugin.
- Refactor: none.
- Taken from the plan review (Codex): a task that succeeded keeps its present summary in full, also the use of a warning on stderr.

Plan review: 1 round, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex and Copilot CLI: when a failed run ends with a thrown error, the summary stays the text of the request: out of scope. `main` does the same for tasks and reviews in code that they share, the issue names only the summary in `executeTaskRun`, and that text does not read like a success. It gets its own ticket.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. No findings, so none was rejected.

### Copilot (GitHub) closing review (2027-01-01, head f7e2fdd7): Copilot (GitHub) no open issues (review 6582299222)

### CodeRabbit closing review (2027-01-01, head f7e2fdd7): CodeRabbit no actionable comments (no review id)

## State

Left for its own ticket: when a run ends with a thrown error, for example when a failed run cannot be stopped, the summary of the job stays the text of the request. Tasks and reviews share that code.

Closes #517

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T08:57:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/523#issuecomment-8277452117

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `f7e2fdd7b5a755d40e3febc4220469a2160a4f46`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"f7e2fdd7b5a755d40e3febc4220469a2160a4f46","coveredCommitId":"f7e2fdd7b5a755d40e3febc4220469a2160a4f46","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Failed tasks now use a summary that starts with `Task failed:` and includes the first line of the failure reason. Successful task summaries and printed task output remain unchanged. The PR adds tests and supporting documentation, and updates the package and plugin versions to 1.0.70.

**Changes: Task failure summary**

|Layer / File(s)|Summary|
|:---|:---|
|**Set and verify failed task summaries** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-task.test.mjs`, `docs/operations.md`, `README.md`, `plugins/copilot/CHANGELOG.md`, `.specify/bugs/517-name-failure-in-task-summary/*`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|For nonzero-status runs, the task runner uses the failure reason in the task payload and prefixes the summary with `Task failed:`. Tests cover failures with an answer, without error text, and without an answer. The documentation and bug records describe the behavior and its limits. Version metadata changes to 1.0.70.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"f7e2fdd7b5a755d40e3febc4220469a2160a4f46" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#517`] Name the failure in the summary of a failed task" matches the main change. The PR changes failed-task summaries in the task JSON and status output to begin with "Task failed:" follow… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#517`] Name the failure in the summary of a failed task" matches the main change. The PR changes failed-task summaries in the task JSON and status output to begin with "Task failed:" followed by the first line of the failure reason, which is what the title describes. It names the issue number and states the change in plain terms. Successful-task output is unchanged, and the title does not need to cover every detail.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=523) reviews open-source projects for free.</sub>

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
- **Run ID**: `dc5348c5-7cb3-4944-b42d-480dae2c3a51`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 941606d1b7467934e95eb351deaeb4eaf53759fe and f7e2fdd7b5a755d40e3febc4220469a2160a4f46.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 13</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/517-name-failure-in-task-summary/assessment.md`
* `.specify/bugs/517-name-failure-in-task-summary/fix.md`
* `.specify/bugs/517-name-failure-in-task-summary/review-rounds.md`
* `.specify/bugs/517-name-failure-in-task-summary/review.md`
* `.specify/bugs/517-name-failure-in-task-summary/test.md`
* `README.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `tests/runtime-task.test.mjs`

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


<!-- [left out: 14932 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2027-01-01T09:09:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/523#issuecomment-8277654088

Release run v1.0.70

On Windows, on the merge commit b99d454, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 53116672845](https://github.com/tmathura/copilot-plugin-cc/actions/runs/53116672845) ended with success |

Steps 1 to 3 ran one after the other, because the computer is low on memory.

***

**Review (COMMENTED, on commit `f7e2fdd7b5a755d40e3febc4220469a2160a4f46`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T08:59:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/523#pullrequestreview-6582299222

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are identified for the failed-task summary correction.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #517 so failed Copilot tasks report the failure reason in their saved summary rather than potentially successful-sounding output.

**Changes:**
- Uses `Task failed:` summaries while preserving successful-task behavior and printed output.
- Adds regression tests and documents the behavior.
- Updates release versions to 1.0.70 and records verification.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Tests failure summaries, status display, and unchanged output. |
| `README.md` | Documents the task-summary correction. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Selects failure summaries by run status. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes release versions. |
| `docs/​operations.md` | Explains failure summaries and stop-error precedence. |
| `.specify/​bugs/​517-name-failure-in-task-summary/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​517-name-failure-in-task-summary/​review.md` | Summarizes the change for review. |
| `.specify/​bugs/​517-name-failure-in-task-summary/​review-rounds.md` | Records review findings and resolutions. |
| `.specify/​bugs/​517-name-failure-in-task-summary/​fix.md` | Documents implementation and follow-up scope. |
| `.specify/​bugs/​517-name-failure-in-task-summary/​assessment.md` | Records reproduction, cause, and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
