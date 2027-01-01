---
kind: "pull"
number: 519
title: "[#518] Stop fixed times in two test files from failing a slow PC"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T06:09:02Z"
updated_at: "2027-01-01T06:16:50Z"
closed_at: "2027-01-01T06:16:48Z"
merged_at: "2027-01-01T06:16:48Z"
merge_commit: "c51f67ff06da9b2dde71248acaed167be2853970"
head: "bugfix/518-stop-fixed-time-test-failures"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/519"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,67]
version_set: null
release_runs: []
---

# PR #519: [#518] Stop fixed times in two test files from failing a slow PC

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T06:09:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/519

## Problem

Two tests failed in a full `npm test` on a slow computer, with no change in the code under test (#518). One closes a session 60 seconds ago, but the plugin compares that with the start of the process, so the test fails when its file runs for more than 60 seconds. The other one gives Copilot 8 seconds to start, which is also the limit of the gate run.

## Change

Tests only, so this is no release.

- `tests/runtime-jobs.test.mjs`: the test of the resumed session closes the session 1 second before the start of the process.
- `tests/runtime-gate-stop.test.mjs`: the four tests with a limit of 8 seconds now keep the gate's own limit of 14 minutes, and fire it when Copilot and its child run. Copilot gets up to 30 seconds to start, as in the other tests of the file.
- The test of the whole hook now knows the processes that it checks at the end. Before, that list could be empty.
- The second SIGTERM is sent from the stop itself, and not after a fixed time.
- Each of these tests ends its run also when it fails.
- `tests/runtime-jobs.test.mjs`: the test of a companion's stop that hangs uses the mock clock of `node:test`. Before, a computer that stood still for 400 ms failed it.
- Refactor: `waitForGateCopilot` holds the wait for Copilot that three of the gate tests wrote out. The whole-hook test uses it too.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- `npm test`: 1276 tests, 1233 pass, 0 fail, 43 skipped (tests for another system).
- With `process.uptime()` 61 seconds higher, the test of the resumed session failed before the change and passes now.
- With a fake Copilot that starts 10 seconds late, the four gate tests pass.
- Each changed test can still fail: the gate tests fail with the limit taken out of the gate, and the test of the signal fails when the gate removes its handler before the cleanup. The test of the hanging stop fails when the companion's stop may use the whole time.

CI runs the same commands on Linux and Windows for the head of this PR.

Not checked: that 8 seconds were really too short in the run that failed. The log of that run does not show how long Copilot needed. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on both causes. The close of the resumed session is a fixed 60 seconds ago, but the plugin compares it with the start of the process. The gate tests use the same 8 seconds as the limit of the run and as the time that Copilot gets to start. All change tests only, and take the time of the close from the start of the process.
- Difference in the gate tests: Copilot CLI raises the limit from 8 to 30 seconds. Codex lets the test fire the limit itself, after the job names Copilot and its child runs. Taken: Codex's way. Copilot then gets 30 seconds to start, as in the other tests of the file, the tests get faster and not slower, and the real limit of 14 minutes is the one that is used.
- Taken from Codex: the whole-hook test also waits until Copilot and its child run. Before, it could check an empty list of processes. And the test "a companion's stop that hangs does not keep Copilot's stop from starting" gets a clock of its own, because it fails when the computer stands still for 400 ms.
- Refactor: three tests of `tests/runtime-gate-stop.test.mjs` wait for Copilot with the same lines. They and the whole-hook test use one helper for that.
- Taken from the plan review (Codex): the second SIGTERM is sent from the stop itself, while it runs, and not after a fixed time; the limit always fires at the end of a test, so a failed test leaves no run behind; the clock of the hanging stop has an upper bound.
- Rejected in the plan review (Codex): a start with no time limit (the 30 seconds only end a run that hangs); a check that the limit is 14 minutes (not part of this issue); new times in the PID reuse test (they are made right after the spawn).
- Constitution Check: I, II, III and IV are not relevant, because no file of the plugin changes. V is met: the tests run on Windows and Linux in CI, and the signal goes to the handlers of the same process, as before. VI is met: no test is dropped, and each changed test is shown to fail when the plugin is wrong.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the signal test passes when the gate removes its handler before the cleanup: wrong, it was tried and the test fails. Codex: a stop that never ends hangs the test: by design, the tests on `main` wait for the run in the same way.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. Rejected findings: none.

### Copilot (GitHub) closing review (2027-01-01, head 95736e03): Copilot (GitHub) no open issues (review 6581492377)

### CodeRabbit closing review (2027-01-01, head 95736e03): CodeRabbit no actionable comments (no review id)

## State

The comment above `main` in `plugins/copilot/scripts/stop-review-gate-hook.mjs` still says that tests pass a short limit. A change there would be a release, so the next ticket that changes that file corrects it (#507).

Closes #518

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T06:09:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/519#issuecomment-8274578881

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `95736e03fe248c7b7006408c18a5183c31a28d0e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"95736e03fe248c7b7006408c18a5183c31a28d0e","coveredCommitId":"95736e03fe248c7b7006408c18a5183c31a28d0e","kind":"reviewed"} -->

This PR only changes test timing and has no effect on shipped plugin behavior, and no defects were found, so it is ready to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The test updates replace fixed timing assumptions with process-relative timestamps and controlled timers. Gate tests wait for Copilot to start before firing the run limit, then check cancellation and cleanup.

**Changes: Runtime test timing**

|Layer / File(s)|Summary|
|:---|:---|
|**Control gate-stop test timing** <br> `tests/runtime-gate-stop.test.mjs`|The gate tests capture and fire the run-limit timer after Copilot starts. They cover limit-triggered and signal-triggered cancellation, and check job, process, and patch-folder cleanup.|
|**Use process-relative and mocked time** <br> `tests/runtime-jobs.test.mjs`|The resumed-session test sets the close time relative to process start. The hanging-stop test uses mocked timers and awaits both stop outcomes. |

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"95736e03fe248c7b7006408c18a5183c31a28d0e" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the issue number and states the goal: making fixed-time tests in two files stop failing on a slow PC. The objectives confirm both changed files (tests/runtime-jobs.test.mjs and tests/r… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the issue number and states the goal: making fixed-time tests in two files stop failing on a slow PC. The objectives confirm both changed files (tests/runtime-jobs.test.mjs and tests/runtime-gate-stop.test.mjs) and the slow-computer failures from issue `#518` that the changes address. The title is specific and matches the main change, though it does not name the mock-clock or gate-timer approach. The title is also a single sentence and has no file lists or filler.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=519) reviews open-source projects for free.</sub>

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
- **Run ID**: `835a09d4-60d8-426a-a9da-c6425fb42cda`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between f41f8fb4ee0caf6ff1dbf999dfc33a27645ff532 and 95736e03fe248c7b7006408c18a5183c31a28d0e.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `tests/runtime-gate-stop.test.mjs`
* `tests/runtime-jobs.test.mjs`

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


<!-- [left out: 9892 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `95736e03fe248c7b7006408c18a5183c31a28d0e`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T06:11:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/519#pullrequestreview-6581492377

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the tests-only changes aimed at reducing timing-related flakiness.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This tests-only PR addresses #518 by removing timing assumptions that can fail on slow computers. Plugin behavior is unchanged.

**Changes:**
- Uses process-relative timestamps and a mock clock for job tests.
- Makes gate timeout tests wait for process readiness before triggering expiration, and strengthens cleanup and signal checks.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-jobs.test.mjs` | Stabilizes resumed-session and hanging-stop timing. |
| `tests/​runtime-gate-stop.test.mjs` | Makes timeout tests readiness-driven and improves process cleanup checks. |
</details>

<sub>Review effort: Balanced</sub>
