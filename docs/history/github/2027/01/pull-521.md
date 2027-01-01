---
kind: "pull"
number: 521
title: "[#507] Report a damaged job list instead of an empty one"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T07:39:25Z"
updated_at: "2027-01-01T07:51:28Z"
closed_at: "2027-01-01T07:46:04Z"
merged_at: "2027-01-01T07:46:04Z"
merge_commit: "8c555a577e282f8c7ef89fc45d6ebbfdcb3e5601"
head: "bugfix/507-report-damaged-job-list"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/521"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,68]
version_set: "1.0.69"
release_runs: ["v1.0.69"]
---

# PR #521: [#507] Report a damaged job list instead of an empty one

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T07:39:25Z, https://github.com/tmathura/copilot-plugin-cc/pull/521

## Problem

When the state file of a workspace could not be read, for example because it was damaged, `/copilot:status` said "No jobs recorded yet." with exit code 0. `/copilot:result` and `/copilot:cancel` found no job. So a running job seemed to be gone, and nothing named the cause (#507).

## Change

- `listJobs` now reads the state file strictly. `/copilot:status`, `/copilot:result` and `/copilot:cancel` name the file and the reason, with exit code 1. A file that does not exist still means that there are no jobs.
- `/copilot:rescue` shows this message and stops. Before, it first started its subagent, which then failed.
- The review gate takes its settings and the jobs from one strict read. When that read fails, it gives its note and lets Claude stop, as before.
- When the file only could not be opened, for example because another program uses it, the message says not to delete it. Before, it gave the same advice as for a damaged file.
- `/copilot:setup` still shows its report. A `--cwd` folder that was deleted keeps its answer.
- `main` of the gate script loses its option `timeoutMs`, which no caller passes since #518.
- For scripts: `status --json` with such a file now ends with exit code 1 and no JSON, as every other error does. Before, it gave empty lists.
- Patch release 1.0.69, because it only fixes a defect.

Bug notes: [`.specify/bugs/507-report-damaged-job-list/`](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/507-report-damaged-job-list). Constitution Check: each principle is met or not relevant. Deviations in `fix.md`: the test for `setup` is in another file than planned, and the advice for a file that cannot be opened comes from review round 1.

Upstream reads its list in the same way, with no error. No code was taken from there.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- `npm test`: 1289 tests, 1246 passed, 0 failed, 43 skipped.
- New tests run `status`, `result` and `cancel`, each with and without a job id, and the helper of `/copilot:rescue` with a damaged file. Another one checks the advice for a file that cannot be opened. Four of the six new tests failed before their fix. The other two guard `setup` and the deleted folder.
- The same commands were run by hand on the old and the new code.

CI runs the same commands on Linux and Windows for the head of this PR.

Not checked: the new line of `/copilot:rescue` in a real Claude session; a test checks only its text. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: `listJobs` reads strictly and uses the error text that is there already. All keep the present answer for a deleted `--cwd` folder in `hasOwnJobs`, and leave `/copilot:setup` as it is.
- Difference in the review gate: Copilot CLI changes nothing there, because its first read is strict and has a catch. Codex takes the config and the jobs from that one read. Taken: Codex's way. The second read is outside the catch, so a file that becomes unreadable between the two reads would end the hook without its note.
- Not taken: both change the present test of the gate with a damaged file. It checks exit 0, no block and the note already, so it stays as it is.
- Added by Claude: the text in `docs/operations.md` on a cancel that finds no job, a row in the README on the difference from the Codex plugin, and a wrong comment in the gate script.
- Refactor: `main` of the gate script loses its option `timeoutMs`. No caller passes it since #518.
- Taken from the plan review (Codex): `/copilot:rescue` gets one line for this error, because its helper now ends with it; the effect on `task --resume-last` and the proof of principle VI are described more exactly.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` needs-attention, ended because no finding changed a requirement or a contract. Rejected findings: Codex and Copilot CLI: the gate blocks Claude when the state file becomes unreadable after its own read and before its review starts: by design. The gate is then known to be on, and a review that cannot start must block, as on `main`. Copilot CLI: a file that is good JSON but whose `jobs` field is no list still gives an empty list: rare case. The plugin always writes a list, so only an edit by hand makes such a file.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. Rejected findings: none.

### Copilot (GitHub) closing review (2027-01-01, head e8f84eb3): Copilot (GitHub) no open issues (review 6581937394)

### CodeRabbit closing review (2027-01-01, head e8f84eb3): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #507

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T07:39:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/521#issuecomment-8276149467

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `e8f84eb3612af6b99959397a5304e6da4b4dd30e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"e8f84eb3612af6b99959397a5304e6da4b4dd30e","coveredCommitId":"e8f84eb3612af6b99959397a5304e6da4b4dd30e","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The change makes job-list reads report damaged or unreadable state files instead of returning an empty list. It updates affected callers, adds regression tests, revises troubleshooting and release documentation, and increments the plugin version to 1.0.69.

**Changes: Job-state error handling**

|Layer / File(s)|Summary|
|:---|:---|
|**Strict reads and caller handling** <br> `plugins/copilot/scripts/lib/state.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `plugins/copilot/commands/rescue.md`|`listJobs` now loads state strictly and propagates read errors. The companion checks loaded state, the review gate uses one strict read for jobs and configuration, and rescue stops when its helper reports a state-read error.|
|**Error and compatibility tests** <br> `tests/runtime-helpers.mjs`, `tests/state.test.mjs`, `tests/runtime-jobs.test.mjs`, `tests/runtime-cwd.test.mjs`, `tests/commands.test.mjs`|Tests cover missing, damaged, and unreadable state; command errors and exit codes; unchanged damaged state; setup behavior; rescue instructions; and deleted working folders.|
|**Documentation and patch release** <br> `README.md`, `docs/operations.md`, `plugins/copilot/CHANGELOG.md`, version files, `.specify/bugs/507-report-damaged-job-list/*`|Documentation describes the updated error responses and troubleshooting. The issue notes record assessment, reviews, and verification. Version declarations change to 1.0.69.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"e8f84eb3612af6b99959397a5304e6da4b4dd30e" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Low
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#507`] Report a damaged job list instead of an empty one" matches the main change. The PR makes /copilot:status, /copilot:result, and /copilot:cancel report the state-file path and read err… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#507`] Report a damaged job list instead of an empty one" matches the main change. The PR makes /copilot:status, /copilot:result, and /copilot:cancel report the state-file path and read error when job state is damaged or unreadable, instead of showing an empty job list. The title names the issue number and the core behavior change. It does not cover the rescue, review-gate, or docs changes, which is acceptable.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=521) reviews open-source projects for free.</sub>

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
- **Run ID**: `99306e76-a63f-4016-aea2-eae7f4a2facf`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 42b5fc73843c513c0ef1318e8bdf47f767ae1840 and e8f84eb3612af6b99959397a5304e6da4b4dd30e.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 20</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/507-report-damaged-job-list/assessment.md`
* `.specify/bugs/507-report-damaged-job-list/fix.md`
* `.specify/bugs/507-report-damaged-job-list/review-rounds.md`
* `.specify/bugs/507-report-damaged-job-list/review.md`
* `.specify/bugs/507-report-damaged-job-list/test.md`
* `README.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/commands/rescue.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/state.mjs`
* `plugins/copilot/scripts/stop-review-gate-hook.mjs`
* `tests/commands.test.mjs`
* `tests/runtime-cwd.test.mjs`
* `tests/runtime-helpers.mjs`
* `tests/runtime-jobs.test.mjs`
* `tests/state.test.mjs`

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


<!-- [left out: 18704 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2027-01-01T07:51:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/521#issuecomment-8276354198

Release run v1.0.69

On Windows, on the merge commit 8c555a5, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 53108787650](https://github.com/tmathura/copilot-plugin-cc/actions/runs/53108787650) ended with success |

Steps 1 to 3 ran one after the other, because the computer is low on memory.

***

**Review (COMMENTED, on commit `e8f84eb3612af6b99959397a5304e6da4b4dd30e`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T07:42:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/521#pullrequestreview-6581937394

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the job-state error-handling change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #507 by reporting unreadable job state instead of making recorded jobs appear absent, while preserving missing-file behavior.

**Changes:**
- Makes job listing strict and improves error messages and recovery advice.
- Updates rescue and review-gate handling while preserving setup and deleted-folder behavior.
- Adds regression coverage, updates documentation, and bumps the patch version to 1.0.69.

| File | Description |
| ---- | ----------- |
| `tests/​state.test.mjs` | Covers missing, damaged, and unreadable state. |
| `tests/​runtime-jobs.test.mjs` | Tests command errors and preserved setup behavior. |
| `tests/​runtime-helpers.mjs` | Adds a damaged-state fixture. |
| `tests/​runtime-cwd.test.mjs` | Guards deleted-folder behavior. |
| `tests/​commands.test.mjs` | Checks rescue’s error-handling instruction. |
| `README.md` | Documents the behavior difference from upstream. |
| `plugins/​copilot/​scripts/​stop-review-gate-hook.mjs` | Uses one strict read; removes unused timeout option. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Makes listing strict and refines recovery advice. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Preserves the lenient deleted-folder check. |
| `plugins/​copilot/​commands/​rescue.md` | Stops before delegation on state-read errors. |
| `plugins/​copilot/​CHANGELOG.md` | Describes the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​operations.md` | Updates state-error and cancellation guidance. |
| `.specify/​bugs/​507-report-damaged-job-list/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​507-report-damaged-job-list/​review.md` | Summarizes the change for reviewers. |
| `.specify/​bugs/​507-report-damaged-job-list/​review-rounds.md` | Records review outcomes. |
| `.specify/​bugs/​507-report-damaged-job-list/​fix.md` | Documents implementation and deviations. |
| `.specify/​bugs/​507-report-damaged-job-list/​assessment.md` | Records cause, scope, and remediation. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
