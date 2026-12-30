---
kind: "pull"
number: 284
title: "[#219] Save the final job status when the job file cannot be written"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T15:34:32Z"
updated_at: "2026-12-25T16:33:24Z"
closed_at: "2026-12-25T16:27:06Z"
merged_at: "2026-12-25T16:27:06Z"
merge_commit: "751a330ed5a671192b805c73a057b441d3e675b3"
head: "bugfix/219-save-final-job-status"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/284"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,61]
version_set: "1.0.34"
release_runs: ["v1.0.34"]
---

# PR #284: [#219] Save the final job status when the job file cannot be written

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T15:34:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/284

## Problem

When the job file of a finished run could not be written, for example on a full disk, `state.json` was not saved either (#219). The job stayed `running` with its old process ids. In a second case, a run failed while its Copilot could not be stopped and its job file was damaged: the new job file did not have the id of that Copilot.

## Change

All code changes are in `plugins/copilot/scripts/lib/tracked-jobs.mjs`:

- The final status is saved in `state.json` also when the job file cannot be written. The ids of ended processes are removed.
- The job then has an error message, which `/copilot:result` shows: `The result could not be saved in the job file (<reason>). If the job log has it, it is only there: <path>`.
- The state is saved before the log is written, because on an almost full disk the log could take the space that the state needs. So the message cannot know whether the log write works, and its words are true in both cases.
- A failed run takes `copilotPid` and its mark from the state entry when its Copilot still runs.

The README names this difference from the Codex plugin. Release 1.0.34, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All 27 test files, one process for each: 698 tests, 655 pass, 0 fail, 43 skipped. Twelve tests are new, and no test of `main` changed.
- A script with both cases of the issue: before the fix, the job stayed `running` and the job file lost the id. After it, both are right.

CI runs the tests on Windows and Linux.

Not checked: a disk that is really full (the tests make the writes fail), and macOS.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** the job file is written inside the state update, so its error stops the state update too. The error is caught inside the same locked update, and the state entry gets the final status. A damaged job file takes the id of a Copilot that still runs from the state entry. A failed progress write is tried again as before.
- **Different:** Codex also wants the state lock to need only the state folder, not the `jobs` folder. Copilot looked at writing the state first and the job file later, and dropped it, because a cancel could come between the two.
- **Taken:** the catch inside the locked update, only for the final status. The state lock stays as it is: a deleted `jobs` folder is made again, and a folder that was replaced by something else is another case.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: more tests on failed runs and damaged job files, the README entry, and a lower severity. Rejected: Codex: a `jobs` folder that was replaced by something else still stops the update: not what the issue describes. Codex: `/copilot:result` stops on a job file that is damaged and cannot be replaced: it needs both faults at once, and `main` reports a damaged file in the same way.

loop ended: no finding changed a requirement or a contract

Dropped after planning: the final output goes to the log before the state is saved (review round 1: the log could take the space that the state needs). A second state update adds the path of the log (review round 2: it can fail or come late).

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds, last result Codex `needs-attention`, Copilot `approve`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings: Copilot: an output of only spaces is reported as saved in the log: such an output has no result that can be lost. `code-review`: a log file can be made again after its job was removed: `main` writes the log at the same moment. Codex: SessionEnd skips a failed job whose Copilot still runs, and a cancel stops when the job file cannot be written: the issue asks for the failed status with the kept id, and `main` has the same cancel problem, which is now #283. Codex: `/copilot:result` stops on a job file that another program holds, so its message is not shown: `main` stops on such a file for every job, and the message stays in the state and is shown when the file is free.

PR review: 1 round, last result Copilot no open issues, CodeRabbit no actionable comments. Rejected findings: none.

## State

Ready to merge. Left for its own ticket, #283: a cancel stops nothing when the job file cannot be written.

Closes #219

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T15:34:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/284#issuecomment-8070026036

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>08a9e</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `08a9e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"08a9e10d1ffeeb11aed419b3121b2a4916759093","coveredCommitId":"08a9e10d1ffeeb11aed419b3121b2a4916759093","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Finalization now updates `state.json` when the final job-file write fails, records an error message, and preserves a still-running Copilot PID and mark when rebuilding failed-job data. Tests cover job-file and log-write failures. The PR also adds issue documentation and updates release metadata to version 1.0.34.

**Changes: Final job status on write failure**

|Layer / File(s)|Summary|
|:---|:---|
|**Finalization and failure handling** <br> `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `tests/tracked-jobs.test.mjs`|Finalization captures final job-file write errors and applies an error patch to the state entry. Failed-run record building can recover the Copilot PID and mark from that entry. Tests cover job-file and log-write failures, final statuses, error messages, and retained process metadata.|
|**Bug record and 1.0.34 release** <br> `.specify/bugs/219-save-final-job-status/*`, `README.md`, `plugins/copilot/CHANGELOG.md`, version metadata|The issue documents describe the reported cases, changes, and verification. The README and changelog describe the failure behavior. Package and plugin metadata change to version 1.0.34.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"08a9e10d1ffeeb11aed419b3121b2a4916759093" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Runner->>updateRunningJob: Finalize job
  updateRunningJob->>JobFile: Write final record
  JobFile-->>updateRunningJob: Return write error
  updateRunningJob->>state.json: Save final status and error patch
  updateRunningJob-->>Runner: Return update outcome
  Runner->>JobLog: Log captured errors after state update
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#219`] Save the final job status when the job file cannot be written" matches the main change. The tracked-jobs.mjs changes save the final job status in state when the job file write fails,… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#219`] Save the final job status when the job file cannot be written" matches the main change. The tracked-jobs.mjs changes save the final job status in state when the job file write fails, and the summary and objectives confirm this as the primary purpose. The title is specific, names the issue, and states the behavior. The changes to version files, the CHANGELOG, and the bug docs are supporting work that the title does not need to cover.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=284)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `05ba2b45-db88-4f76-adf6-0cffd5ea45ac`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 3196c5b5b86634a7d6a3f68d6e9290168ad28335 and 08a9e10d1ffeeb11aed419b3121b2a4916759093.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/219-save-final-job-status/assessment.md`
* `.specify/bugs/219-save-final-job-status/fix.md`
* `.specify/bugs/219-save-final-job-status/review.html`
* `.specify/bugs/219-save-final-job-status/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/tracked-jobs.mjs`
* `tests/tracked-jobs.test.mjs`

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


<!-- [left out: 15588 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T16:23:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/284#issuecomment-8071007979

@coderabbitai review

***

**Comment** by `tmathura`, 2026-12-25T16:33:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/284#issuecomment-8071208608

Release run v1.0.34

On Windows, on the merge commit 751a330, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51814437513](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51814437513) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `08a9e10d1ffeeb11aed419b3121b2a4916759093`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T15:36:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/284#pullrequestreview-6508808975

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the final job-state persistence and process-ID recovery changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #219 by preserving final job state when the job file cannot be written, preventing finished runs from retaining stale status and process IDs.

**Changes:**
- Saves final state despite job-file write failures and reports the log fallback.
- Recovers IDs of still-running Copilot processes from state when job files are damaged.
- Adds regression coverage, documents the fix, and updates versions to 1.0.34.

| File | Description |
| ---- | ----------- |
| `tests/​tracked-jobs.test.mjs` | Covers write failures and damaged job files. |
| `README.md` | Documents the persistence difference from Codex. |
| `plugins/​copilot/​scripts/​lib/​tracked-jobs.mjs` | Preserves final state and recovers process IDs. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fixes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.specify/​bugs/​219-save-final-job-status/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​219-save-final-job-status/​review.html` | Provides the review companion. |
| `.specify/​bugs/​219-save-final-job-status/​fix.md` | Records implementation and design deviations. |
| `.specify/​bugs/​219-save-final-job-status/​assessment.md` | Documents root causes and remediation. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
