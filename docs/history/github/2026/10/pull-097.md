---
kind: "pull"
number: 97
title: "[#84] Keep a stopped gate job cancelled when it was saved as failed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-20T00:24:29Z"
updated_at: "2026-10-20T00:37:16Z"
closed_at: "2026-10-20T00:30:01Z"
merged_at: "2026-10-20T00:30:01Z"
merge_commit: "223b6350bb88b08417a35fdcbd8ff8ae6053893c"
head: "bugfix/84-keep-stopped-gate-job-cancelled"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/97"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,46]
version_set: "1.0.15"
release_runs: ["v1.0.15"]
---

# PR #97: [#84] Keep a stopped gate job cancelled when it was saved as failed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T00:24:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/97

## Problem
When the Stop gate's review runs past its limit, or the hook is stopped, the gate stops its companion and then cancels the job. On Windows, `taskkill /T /F` can stop Copilot before the companion. The companion's runner then fails and saves the job as `failed`. `cancelCompanionJob` only looks for a `running` job, and `cancelJob` refuses a finished job, so the job stays `failed` with the companion's error instead of `cancelled` with "The stop-time review timed out.". This failed `tests/runtime-gate-stop.test.mjs:95` on Windows in PR #83 (CI run 38798188101, attempt 2). Issue #84.

## Change
- `plugins/copilot/scripts/copilot-companion.mjs`: `cancelJob` gets an internal option, `overrideFailed`. With it, a `failed` job is cancelled like an active one, in the same locked step, and any pid it still holds is stopped. Without it nothing changes, so `/copilot:cancel` behaves as before.
- `plugins/copilot/scripts/stop-review-gate-hook.mjs`: `cancelCompanionJob` takes `{ overrideFailed }`. Only the timeout and signal branch passes it, after the companion's tree is stopped, so the order "stop the companion, then cancel" stays. The branch for a companion that ended by itself is unchanged, so a real failure there stays `failed`. The comment and the "Changed from upstream" notice say so.
- `docs/operations.md`: the job state diagram gets `failed --> cancelled` for the gate's stop, and the gate bullet says so.
- Patch release **1.0.15** (a fix of the job status that `/copilot:status` shows): `npm run bump-version -- 1.0.15` and the `CHANGELOG.md` entry.
- Bug notes: `.specify/bugs/084-keep-stopped-gate-job-cancelled/` (assessment with its Constitution Check, fix, test).

A job that `completed` just at the limit keeps `completed`. A run that failed for its own reason just before the limit also ends `cancelled`, with the gate's reason in place of its own error (the assessment accepts this in Risks; the gate's reply to Claude is the same either way).

## Testing
- New `tests/runtime-gate-stop.test.mjs` test: the `terminateImpl` seam stops the tree and then saves the job as `failed`, the order the Windows race produces. The job ends `cancelled` with the gate's reason, once past the limit and once after a signal, with no pids and no patch folder left. With the gate's override switched off, this test fails with `['failed', 'Copilot exited.', null, null]`, the same mismatch as the CI failure.
- New `tests/runtime-jobs.test.mjs` test: `overrideFailed` cancels a `failed` job and stops the `copilotPid` it kept; without the option a `failed` job is refused; with it a `completed` job is refused.
- `tests/runtime-hooks.test.mjs`: the existing `fail` case now also checks that a run whose companion ended by itself keeps its job `failed`.
- Local, Windows: `npm ci --include=dev`, `npm run build`, `npm test` (287 tests, 0 failed), `npm run check-version` (1.0.15), `claude plugin validate .` pass. `/speckit-bug-test`: verified.
- The existing gate test's assertions and time limits are unchanged. CI runs everything on ubuntu, macOS and Windows.

## Plan comparison
- **Agree:** Claude, Codex and Copilot find the same root cause: the `running` filter in `cancelCompanionJob`, and `cancelJob` refusing a finished job. All three add an internal `cancelJob` option that turns a `failed` job into `cancelled`. Only the gate's timeout and signal branch uses it, after the companion is stopped. The "companion ended before its job did" branch stays as it is. All three test with the `terminateImpl` seam. All three rejected having the gate rewrite the record itself, because `cancelJob` already has the lock, log and pid handling.
- **Differ:** Codex suggested overriding the job whatever its status. Claude keeps a `completed` job `completed`, because a finished review has a real result.
- **Plan review (3 rounds):** added tests for a `failed` job that keeps a `copilotPid`, the signal path ("was stopped"), and a natural failure that stays `failed`. The Risks section now says that a run that failed for its own reason just before the limit also ends `cancelled`.

## Review rounds
Review round (`code-review`, Codex, Copilot): 6 rounds, last result approve for all three. Codex approved every round; Copilot approved rounds 1, 3, 5 and 6. Fixed along the way: `docs/operations.md`, the CHANGELOG wording ("always" dropped), the new test's wait bounded by the run limit, comment wrapping, and `fix.md` notes. Rejected findings:
- code-review: the gate's "ended by itself" branch skips a `failed` job that kept its `copilotPid`: that code is the same as on `main`; it gets its own ticket after this merge (listed in `fix.md` Follow-ups).
- code-review: cancel first, then stop the companion: the issue asks to keep the stop-then-cancel order.
- Copilot, code-review: the override can replace a real failure that came just before the limit: accepted in the assessment's Risks.
- code-review: the test fakes only `state.json`: it checks the record that `/copilot:status` shows, and `updateJobRecord` writes both files from one record.
- code-review: the status check is in two places: letting `cancelJob` decide would make the "ended by itself" branch report "nothing to cancel" errors.
- Copilot: no test for a failed companion stop with a `failed` job: a failed stop is tested at `runtime-gate-stop.test.mjs:102`, and the override changes only the status check.
- code-review: header lines of 102 and 103 characters: no width rule is written down, and lines of the same block on `main` are 103 and 101.

PR review: 1 round, done (Copilot: no findings; CodeRabbit: no findings).

Closes #84

***

**Comment** by `coderabbitai[bot]`, 2026-10-20T00:24:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/97#issuecomment-6280363470

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_start -->

No actionable comments were generated in the recent review. 🎉

<details>
<summary><strong>ℹ️ Recent review info</strong></summary>
<dl>
<dd>

<details>
<summary><strong>⚙️ Run configuration</strong></summary>
<dl>
<dd>

- **Configuration used**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `d1ddddf9-ed2a-414f-b2de-8281476edc7a`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between e4568d2465edd93d859b23f2e4ffc05b6bfec95e and 1eefd3f711d949e5be46e1c37bb46951a2a4fe3a.

</dd>
</dl>
</details>

<details>
<summary><strong>⛔ Files ignored due to path filters: 1</strong></summary>
<dl>
<dd>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 13</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/084-keep-stopped-gate-job-cancelled/assessment.md`
* `.specify/bugs/084-keep-stopped-gate-job-cancelled/fix.md`
* `.specify/bugs/084-keep-stopped-gate-job-cancelled/test.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/stop-review-gate-hook.mjs`
* `tests/runtime-gate-stop.test.mjs`
* `tests/runtime-hooks.test.mjs`
* `tests/runtime-jobs.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 8 remain after this review.

</dd>
</dl>
</details>





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

The review-gate stop path can now cancel a companion job that was saved as failed during termination. Tests cover timeout and signal stops, and the package and Copilot plugin versions are updated to 1.0.15.

**Changes: Review-gate cancellation**

|Layer / File(s)|Summary|
|:---|:---|
|**Failed-job cancellation support** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-jobs.test.mjs`|`cancelJob` accepts `overrideFailed` to allow cancellation of eligible failed jobs. Tests verify that failed jobs without a retained Copilot PID and completed jobs remain non-cancellable.|
|**Gate stop integration and validation** <br> `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `tests/runtime-gate-stop.test.mjs`, `tests/runtime-hooks.test.mjs`, `docs/operations.md`, `.specify/bugs/084-keep-stopped-gate-job-cancelled/*`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|Timeout and signal stops enable `overrideFailed`. Tests check the final cancelled state and preserve the gate job’s own terminal outcome. Operations guidance, bug records, and release metadata document the change.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"1eefd3f711d949e5be46e1c37bb46951a2a4fe3a" -->
**Change:** Bug fix · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>1eefd</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `1eefd`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"1eefd3f711d949e5be46e1c37bb46951a2a4fe3a","coveredCommitId":"1eefd3f711d949e5be46e1c37bb46951a2a4fe3a","kind":"reviewed"} -->

The stopped review gate retains the intended cancelled status and reason. No issue identified here prevents merging after normal checks.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the primary change: preserving a cancelled state for a stopped gate job that was saved as failed.                                                               |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#84` requires the gate stop path to leave the job `cancelled` with the gate reason after a timeout or signal, including when shutdown first saves `failed`. The change adds `overrideFailed` to `ca… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#84` and its release support. The implementation and regression tests address the stop race. The operations documentation, changelog, version updates, and bug notes docume… |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Docstring coverage is 100.00% which is sufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 3 functions across 5 files. (8 skipped: 8 … |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#84` requires the gate stop path to leave the job `cancelled` with the gate reason after a timeout or signal, including when shutdown first saves `failed`. The change adds `overrideFailed` to `cancelJob`, uses it only in the timeout and signal paths after stopping the companion, and preserves `completed` jobs. Tests cover the failed-job race, retained PIDs, both stop reasons, unchanged assertions and limits, and natural companion failures. The summary reports passing tests and cross-platform validation.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within issue `#84` and its release support. The implementation and regression tests address the stop race. The operations documentation, changelog, version updates, and bug notes document and release the fix. No unrelated behavior change is identified; normal cancellation and natural companion failures remain unchanged.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 100.00% which is sufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 3 functions across 5 files. (8 skipped: 8 unsupported.)

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>✨ Finishing Touches</strong></summary>
<dl>
<dd>

<details open>
<summary><strong>📝 Generate docstrings</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId":"3e1879ae-f29b-4d0d-8e06-d12b7ba33d98"} --> Commit to this branch
- [ ] <!-- {"checkboxId":"7962f53c-55bc-4827-bfbf-6a18da830691"} --> Create a new PR

</dd>
</dl>
</details>
<details open>
<summary><strong>🧪 Generate unit tests (beta)</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Commit to this branch
- [ ] <!-- {"checkboxId": "f47ac10b-58cc-4372-a567-0e02b2c3d479", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Create a new PR

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 14784 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-20T00:37:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/97#issuecomment-6280529355

Release run v1.0.15

Run on Windows (win32) on the merge commit 223b6350bb88b08417a35fdcbd8ff8ae6053893c, with the plugin from that commit, in a throwaway repo and data folder.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.95, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed (hash differs) |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fix pass | pass | A new review job ran and the hook did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/39348000413 `success` |

Cleanup: the gate is off, no job is left running, every recorded pid is gone, and the three folders are removed.

***

**Review (COMMENTED, on commit `1eefd3f711d949e5be46e1c37bb46951a2a4fe3a`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-20T00:27:00Z, https://github.com/tmathura/copilot-plugin-cc/pull/97#pullrequestreview-5579368275

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The narrow override preserves existing behavior outside gate-triggered stops and has focused regression coverage with no blocking findings.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #84 so gate-stopped reviews become `cancelled` even when the companion first saves them as `failed`.

**Changes:**
- Adds a gate-only cancellation override while preserving completed jobs and normal cancellation behavior.
- Covers timeout, signal, retained-process, and natural-failure cases.
- Documents the fix and updates release metadata to 1.0.15.

| File | Description |
| ---- | ----------- |
| tests/​runtime-jobs.test.mjs | Tests override behavior and process cleanup. |
| tests/​runtime-hooks.test.mjs | Checks natural outcomes remain unchanged. |
| tests/​runtime-gate-stop.test.mjs | Reproduces the race for timeouts and signals. |
| plugins/​copilot/​scripts/​stop-review-gate-hook.mjs | Enables the override after gate-triggered stops. |
| plugins/​copilot/​scripts/​copilot-companion.mjs | Adds optional failed-job cancellation. |
| plugins/​copilot/​CHANGELOG.md | Records the fix. |
| plugins/​copilot/​.claude-plugin/​plugin.json | Updates plugin version. |
| package.json | Updates package version. |
| package-lock.json | Synchronizes release version. |
| docs/​operations.md | Documents the cancellation transition. |
| .specify/​bugs/​084-keep-stopped-gate-job-cancelled/​test.md | Records verification results. |
| .specify/​bugs/​084-keep-stopped-gate-job-cancelled/​fix.md | Documents implementation and follow-ups. |
| .specify/​bugs/​084-keep-stopped-gate-job-cancelled/​assessment.md | Records cause, remediation, and accepted risks. |
| .claude-plugin/​marketplace.json | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
