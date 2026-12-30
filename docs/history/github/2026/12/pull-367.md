---
kind: "pull"
number: 367
title: "[#127] Remove the patch folder when a review is cancelled"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T05:57:32Z"
updated_at: "2026-12-27T06:10:22Z"
closed_at: "2026-12-27T06:03:45Z"
merged_at: "2026-12-27T06:03:45Z"
merge_commit: "b1541f3965fc698c39cc0d2da8debb9dacd1b612"
head: "feature/127-remove-patches-after-cancel"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/367"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,65]
version_set: "1.0.60"
release_runs: ["v1.0.60"]
---

# PR #367: [#127] Remove the patch folder when a review is cancelled

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T05:57:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/367

## Problem

A review of a large change writes its diff to a folder, so that Copilot can read it (#127). On Windows, a cancel kills the review before its own clean-up. So the folder with the user's code stayed until the plugin removed the job: at the end of the Claude session, or after 50 newer jobs.

## Change

- `cancelJob` in `plugins/copilot/scripts/copilot-companion.mjs` removes the folder of the job right after the stops, when each of them succeeded. This is so on every system, also when the job record cannot be saved after them.
- After a failed stop the folder stays, because the review may still use it. The next cancel that stops the process removes it.
- Cancel checks the job id before it deletes, as the plugin does for its other deletes, so a damaged job list cannot lead to another folder.
- A folder that cannot be removed does not fail the cancel. The plugin tries it again when it removes the job.
- The README no longer names the leftover folder as accepted, and `docs/operations.md` says when the folder goes.

Release 1.0.60, a patch: no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 914 tests, 870 pass, 0 fail, 44 skipped.
- Three tests are new. Three tests of `main` check the folder too: a cancelled review (now with a large diff), a record that cannot be saved, and a stop that fails first and works later. What they checked before stays.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); a folder that another program really holds open.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one removal of the folder in `cancelJob`, on every system, and never after a failed stop.
- Difference: a folder that cannot be removed does not fail the cancel. The blind plans do not name this case.
- Taken from the plan review: the stops decide, not the save of the job record after them (both); the spec says that the review's own clean-up stays as it is (Codex) and that a locked folder can stay (Codex); each command must pass, and the Windows job in CI too (both).
- Not taken: `/speckit-analyze` as a task (Copilot). The workflow runs it in each review round.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each other finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning. Review round 1 added the check of the job id (FR-006).

## Review rounds

Review round (`code-review`, Codex, Copilot, `/speckit-analyze`): 2 rounds, last result Codex `needs-attention` with one finding, rejected; Copilot `approve`; `code-review` two findings on code that `main` has too, rejected; `/speckit-analyze` one text point, fixed; the docs check found no deviation; ended because no finding changed a requirement or a contract.

Rejected findings:

- Codex: two cancels at the same moment, the second one removes the folder while a child that survived the first stop still runs: each cancel follows FR-002 for its own stops, and only a read of a review that is cancelled can fail; one owner of a cancel across processes is far more than the issue asks.
- Codex: a stop whose `taskkill` ran out of time counts as done when no living child is named, so the folder can go too early: `main` reports that cancel as a success too, the spec ties the removal to that outcome, and only a read of a review that is cancelled can fail.
- code-review: a cancel writes the job file of an id that is a path outside the jobs folder: `main` does the same, and only the user can write the job list.
- code-review: the log path in the job list is deleted with no check when the job is removed: `main` does the same, and only the user can write the job list.

PR review: 1 round, Copilot no open issues, CodeRabbit no actionable comments.

## State

Known limit: when a cancel fails because a child that the job does not know still runs, a new cancel cannot reach that child. The folder then stays until the plugin removes the job. When two cancels run at the same moment, or when `taskkill` runs out of time, the folder can go while a child of Copilot still runs. Only that cancelled review could miss it.

Closes #127

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T05:57:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/367#issuecomment-8113339175

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>1890e</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `1890e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"1890eaacde51f585332f990505fc2bf35967c517","coveredCommitId":"1890eaacde51f585332f990505fc2bf35967c517","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Cancellation now removes a job’s patch folder when process stops permit it and the job ID is valid. Failed stops can leave the folder for a later cancellation attempt. Removal errors do not fail cancellation. Tests, documentation, and version metadata are updated.

**Changes: Cancellation patch-folder cleanup**

|Layer / File(s)|Summary|
|:---|:---|
|**Requirements and plan** <br> `.specify/specs/127-remove-patches-after-cancel/*`|The specification, plan, tasks, and review page record the cleanup conditions, failure cases, validation, and release scope.|
|**Cancellation implementation and release updates** <br> `plugins/copilot/scripts/*`, `tests/runtime-*.test.mjs`, `README.md`, `docs/operations.md`, `plugins/copilot/CHANGELOG.md`, version metadata|`cancelJob` validates the job ID and removes the patch folder when process-stop outcomes permit it. Tests cover cleanup, retention, removal errors, and path-like IDs. Documentation and version metadata describe release 1.0.60.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"1890eaacde51f585332f990505fc2bf35967c517" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  CancelCommand->>cancelJob: Request cancellation
  cancelJob->>ProcessStops: Stop job processes
  ProcessStops-->>cancelJob: Return stop outcomes
  cancelJob->>isPlainId: Validate job ID
  isPlainId-->>cancelJob: Return ID validity
  cancelJob->>PatchDirectory: Remove directory when eligible
  PatchDirectory-->>cancelJob: Return removal result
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#127`] Remove the patch folder when a review is cancelled" matches the main change. The PR removes the job's patch folder in cancelJob after the job's processes stop, and it ties the change… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#127`] Remove the patch folder when a review is cancelled" matches the main change. The PR removes the job's patch folder in cancelJob after the job's processes stop, and it ties the change to issue `#127`. The title names the folder, the cancel action, and the issue number. It does not mention the stop-success condition or the Windows scope, but it does not need to cover every detail.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=367)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 17008 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-27T06:10:22Z, https://github.com/tmathura/copilot-plugin-cc/pull/367#issuecomment-8113551153

Release run v1.0.60

On Windows, on the merge commit b1541f3, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52066402675](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52066402675) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `1890eaacde51f585332f990505fc2bf35967c517`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T06:00:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/367#pullrequestreview-6519573112

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the cancellation cleanup change.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/specs/127-remove-patches-after-cancel/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #127 by removing review patch folders after successful cancellation, including on Windows, rather than waiting for job removal.

**Changes:**
- Adds cleanup after successful stops, with job-ID validation and best-effort deletion.
- Extends tests for cancellation, failed stops, and job-record save failures.
- Updates documentation, planning artifacts, and version metadata for 1.0.60.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Checks cleanup after cancelling a large review. |
| `tests/​runtime-jobs.test.mjs` | Covers cleanup and failure scenarios. |
| `README.md` | Updates documented cancellation behavior. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Exports the shared job-ID validator. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Removes patch folders after successful stops. |
| `plugins/​copilot/​CHANGELOG.md` | Records the cancellation fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version. |
| `package.json` | Bumps the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​operations.md` | Explains cleanup timing and retries. |
| `.specify/​specs/​127-remove-patches-after-cancel/​tasks.md` | Tracks implementation and verification tasks. |
| `.specify/​specs/​127-remove-patches-after-cancel/​spec.md` | Defines cleanup requirements and exceptions. |
| `.specify/​specs/​127-remove-patches-after-cancel/​plan.md` | Records the implementation approach. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `1890eaacde51f585332f990505fc2bf35967c517`)** by `coderabbitai[bot]`, 2026-12-27T06:02:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/367#pullrequestreview-6519581243

<!-- coderabbit-ai-generated:v1 -->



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
- **Run ID**: `da646b0f-92bb-400c-9b74-b2c582e2f2d3`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between c0bacc3bd31744c1a57a0302451bc44480cecea9 and 1890eaacde51f585332f990505fc2bf35967c517.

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
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 14</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/specs/127-remove-patches-after-cancel/plan.md`
* `.specify/specs/127-remove-patches-after-cancel/review.html`
* `.specify/specs/127-remove-patches-after-cancel/spec.md`
* `.specify/specs/127-remove-patches-after-cancel/tasks.md`
* `README.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/state.mjs`
* `tests/runtime-jobs.test.mjs`
* `tests/runtime-task.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=2efbc9a8-fe04-4b1d-adea-3d883a316245 attempt=b8a48661-4303-47ea-a3d9-ce83329d3f7b batch=1/1 -->
