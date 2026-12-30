---
kind: "pull"
number: 326
title: "[#120] Keep the answer when Copilot cannot be stopped"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T11:02:37Z"
updated_at: "2026-12-26T11:11:32Z"
closed_at: "2026-12-26T11:07:03Z"
merged_at: "2026-12-26T11:07:03Z"
merge_commit: "d69fe1f8f87d81790214798e55e47316f9ec45e8"
head: "bugfix/120-keep-finished-answer"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/326"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,63]
version_set: "1.0.46"
release_runs: ["v1.0.46"]
---

# PR #326: [#120] Keep the answer when Copilot cannot be stopped

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T11:02:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/326

## Problem

Copilot can send its whole answer and then not end. The plugin stops it after 5 seconds. When that stop failed, the job kept only the error, and the answer was lost (#120).

## Change

- When Copilot has reported success and only its stop fails, the run now comes back with its answer (`plugins/copilot/scripts/lib/copilot.mjs`). The job is still `failed` and keeps the process number, so `/copilot:cancel` can stop Copilot.
- `/copilot:result` shows the answer and the error. `/copilot:status` names the process, also when the last save of a background job fails.
- A cancel that stops Copilot puts the job's earlier summary back, so the status no longer says that Copilot could not be stopped.
- Every other failed stop gives an error, as before. This includes a run that Copilot reports as failed.
- `docs/operations.md` describes this.

Release 1.0.46, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 821 tests, 777 pass, 0 fail, 44 skipped. Five tests are new. Two tests of `main` changed, because they expected the lost answer: "a run whose Copilot cannot be stopped keeps the Copilot pid, so a cancel can still stop it", and the one for a second try. They now also expect the answer.
- A script of the bug, with the old and the new code: the old code rejects, the new code gives the answer and keeps the process number.

CI runs the tests on Windows and Linux.

Not checked: a real stop that fails (the tests break the stop on purpose), and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the job stays `failed` and keeps `result`, `rendered` and its Copilot pid. `/copilot:result` and `/copilot:cancel` work with such a job already. A `completed` job with a pid would need new code in several places.
- They differ on how the answer travels. Copilot puts it on the thrown error. Codex and Claude return the run with the stop error, because a foreground command then also prints the answer.
- Taken from the plan review: only a run that has a result and no error of its own keeps its answer this way (Codex); the pid and its mark come from the locked state entry (Codex); the status shows the stop error through the job's summary, so it does not depend on the log (Codex, Copilot); the tests check the stored answer before and after a cancel, and the second try (Codex, Copilot).
- Not taken: another exit code for the background worker (Codex): it ends with 0 for each run that ended as `failed`, and nothing reads it.
- The patch folder that cannot be removed (Codex) is #268, which comes first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 3 rounds, last result Codex and Copilot one finding each, both rejected, `code-review` no findings, ended because no finding changed a requirement or a contract. Fixed: after a cancel that worked, the status still said that Copilot could not be stopped (`code-review`, round 1), and an adversarial review still did so after that fix (Codex, `code-review`, round 2). Rejected findings:

- Codex: the worker's second try to save the final status does not save the answer: it needs a failed stop and two failed writes at once. On `main`, the answer of a finished run is then only in the job log too, and the error says so.
- Codex: the worker does not pass on the error of the job file, and says that the log has the output: it needs a failed stop and three failed writes at once. The sentence on the log is the one of `main`.
- Copilot: a cancel can leave the stop error as the summary of a job that has no summary: every job that the plugin makes gets a summary text.

PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). No finding.

## State

Nothing is left open.

Closes #120

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T11:02:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/326#issuecomment-8091391423

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>9fce6</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `9fce6`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"9fce6a9c95e2b3c0c858a1685c53c37532b419b0","coveredCommitId":"9fce6a9c95e2b3c0c858a1685c53c37532b419b0","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

When Copilot reports success but cannot be stopped, the job remains failed and retains its answer and process ID. The change also records the stop error, supports cancellation of the process, and restores the prior summary after cancellation.

**Changes: Finished answer retention**

|Layer / File(s)|Summary|
|:---|:---|
|**Retain the result and process state** <br> `plugins/copilot/scripts/lib/copilot.mjs`, `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`|A successful result is returned when the matching client-exit error occurs during close. Job handling retains the result and Copilot PID, records the stop error, and restores the prior summary after cancellation.|
|**Exercise stop and persistence failures** <br> `tests/fake-copilot-fixture.mjs`, `tests/runtime-helpers.mjs`, `tests/runtime-jobs.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/tracked-jobs.test.mjs`|Tests cover retained results and process IDs, cancellation, other failed-stop cases, and status-save failures.|
|**Document and version the fix** <br> `docs/operations.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.specify/bugs/120-keep-finished-answer/*`|Operations and release records describe the behavior. Bug documents record the assessment, fix, review, and verification. Version metadata changes to `1.0.46`.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"9fce6a9c95e2b3c0c858a1685c53c37532b419b0" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#120`] Keep the answer when Copilot cannot be stopped" matches the main change. The PR keeps a successful Copilot answer, and the job stays failed, when Copilot reports success but its proc… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#120`] Keep the answer when Copilot cannot be stopped" matches the main change. The PR keeps a successful Copilot answer, and the job stays failed, when Copilot reports success but its process cannot be stopped. The issue number prefix links the title to issue `#120`. The title is specific, concise, and it names the primary behavior change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=326)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `5f2c07d5-eeb9-43b4-abec-67e749cefeeb`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 1238ac9a8e7ea01a82e037f95dcc15b699a86732 and 9fce6a9c95e2b3c0c858a1685c53c37532b419b0.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 17</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/120-keep-finished-answer/assessment.md`
* `.specify/bugs/120-keep-finished-answer/fix.md`
* `.specify/bugs/120-keep-finished-answer/review.html`
* `.specify/bugs/120-keep-finished-answer/test.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `plugins/copilot/scripts/lib/tracked-jobs.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/runtime-helpers.mjs`
* `tests/runtime-jobs.test.mjs`
* `tests/runtime-review-safety.test.mjs`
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


<!-- [left out: 20716 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-26T11:11:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/326#issuecomment-8091549372

Release run v1.0.46

On Windows, on the merge commit d69fe1f, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51938879077](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51938879077) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `9fce6a9c95e2b3c0c858a1685c53c37532b419b0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T11:05:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/326#pullrequestreview-6514016849

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the change to retain completed Copilot answers after process-stop failures.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Preserves Copilot’s completed answer when stopping its process fails, while keeping the job failed and its process ID available for cancellation.

**Changes:**
- Retains the answer alongside the stop error and restores the earlier summary after successful cancellation.
- Adds regression coverage for retained results, retries, and failure handling.
- Documents the behavior and updates release metadata to 1.0.46.

| File | Description |
| ---- | ----------- |
| `tests/​tracked-jobs.test.mjs` | Covers status reporting after storage failures. |
| `tests/​runtime-review-safety.test.mjs` | Covers retained review answers and retries. |
| `tests/​runtime-jobs.test.mjs` | Covers background results, cancellation, and failure handling. |
| `tests/​runtime-helpers.mjs` | Adds stop-failure simulation and process cleanup. |
| `tests/​fake-copilot-fixture.mjs` | Supports events after a result. |
| `plugins/​copilot/​scripts/​lib/​tracked-jobs.mjs` | Stores answers and pending-stop details. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Returns successful answers despite stop failures. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Propagates stop errors and restores cancellation summaries. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​operations.md` | Documents retained-answer outcomes. |
| `.specify/​bugs/​120-keep-finished-answer/​test.md` | Records verification and remaining risks. |
| `.specify/​bugs/​120-keep-finished-answer/​review.html` | Provides the review companion. |
| `.specify/​bugs/​120-keep-finished-answer/​fix.md` | Records implementation and review adjustments. |
| `.specify/​bugs/​120-keep-finished-answer/​assessment.md` | Documents the cause and remediation decisions. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
