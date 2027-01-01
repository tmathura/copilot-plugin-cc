---
kind: "pull"
number: 535
title: "[#528] Keep time-limited tests from failing on a slow computer"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T17:03:09Z"
updated_at: "2027-01-01T17:13:17Z"
closed_at: "2027-01-01T17:13:15Z"
merged_at: "2027-01-01T17:13:15Z"
merge_commit: "455d0729f58fe48adce4fe0d254926a055b68b85"
head: "feature/528-stop-time-limit-test-failures"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/535"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,63]
version_set: null
release_runs: []
---

# PR #535: [#528] Keep time-limited tests from failing on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T17:03:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/535

## Problem

Three tests have a fixed time limit that a slow computer does not keep. Each one failed once in a full test run, with no fault in the code. In `tests/prompt-mode.test.mjs`, the limit of the run starts before the stand-in programs have started. In `tests/history.test.mjs`, the speed test of `check` also counts the time of other programs and of the disk.

## Change

Tests only, so this is no release.

- `tests/prompt-mode.test.mjs`: the new helper `holdRunLimit` keeps the run limit of the client, and the test ends the limit itself when the programs are ready. Five tests use it: the one with a part of a line, the three with a limit while another process holds the output open, and the one with a hanging Copilot at the end of the file. The helper also checks that the client sets one timer with the right time and does not cancel it. An order of events takes the place of the check that compared times. The check of the seconds after the exit is gone, because the child that is still alive proves the same.
- The same file: waits that only end a run that hangs get 30 seconds in place of 10. One test reads the report of its program when the output has ended, not at the exit.
- `tests/history.test.mjs`: both speed checks measure the processor time of the test, not the time on the clock. The long rows of spaces get 200,000 characters in place of 50,000, so that a fast computer still finds a slow pattern.

## Testing

On Windows 11, by the workflow session:

- With each program that the tests of `prompt-mode` start held for 10 seconds: 7 tests failed before the change, and all pass after it.
- Each changed test still fails when the code is wrong. In a copy, by hand: the guards on the error, the run limit and the rule for a run that has worked were taken out, and the limit got a wrong time, a second timer or an early cancel.
- The speed test fails with each of two slow patterns put back into `check`. It passes when the measured time is multiplied by 10.
- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- The tests of `npm test` passed, with 4 test files at a time (`node --test --test-concurrency=4 tests/*.test.mjs`), because this computer is slow: 1319 tests, 1276 pass, 0 fail, 43 skipped.

CI runs `npm test` on Linux and Windows for the head of this PR.

Not checked: the 10 second delay on Linux and macOS, where one more test of the file runs. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the causes: the limit of a run counts from the start of the process, and the test of `check` measures the clock on the wall. All change tests only, let the test end the limit when the programs are ready, and measure processor time in `tests/history.test.mjs`.
- Different: Codex and Copilot CLI use the mock timers of `node:test`. Claude holds only the one timer of the run limit, as #518 did for the gate. Codex names this as the simpler way. Taken: Claude's. The stop of a process and the waits of the test use `setTimeout` too, and they must run in real time.
- Different: Codex and Copilot CLI compare the processor time of a small and a large text. Claude keeps one limit of 2000 ms and makes the text longer. Taken: Claude's. The right code needs less than the smallest step of the clock on Windows, so a ratio has no meaning there.
- Taken from Codex: the test of a hanging Copilot at the end of the file, and order of events in place of a comparison of times. A new mode of the fake Copilot is not needed.
- Found by a trial with programs that need 10 seconds to start: two more tests with a wait of 10 seconds.
- From the plan review: the default wait of the file goes from 10 to 30 seconds, one test waits for the end of the output, and the long rows get 200,000 characters.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Copilot CLI: no test checks that the client clears the run limit after the end of a run: out of scope; no test checked this before, and the client clears both timers in `finish`. Codex: a run that ends some seconds too late after the exit of Copilot passes, because only the living child is checked: by design; the check had to show that the run does not wait for the child, and the child proves that.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. Rejected findings: none.

### Copilot (GitHub) closing review (2027-01-01, head a454d2b5): Copilot (GitHub) no open issues (review 6584834173)

### CodeRabbit closing review (2027-01-01, head a454d2b5): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #528

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T17:03:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/535#issuecomment-8286245303

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `a454d2b546d8c3ebf09f2e45c183b177aff8e7d3`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"a454d2b546d8c3ebf09f2e45c183b177aff8e7d3","coveredCommitId":"a454d2b546d8c3ebf09f2e45c183b177aff8e7d3","kind":"reviewed"} -->

This is a tests-only change with no defects found, so it is safe to merge; Linux CI and slow-machine behavior were not directly reported.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The changes update tests only. History performance checks measure process CPU time and use longer whitespace runs. Prompt-mode tests control when the run-limit timer fires, allow more time for process startup, and adjust process completion and event-order checks.

**Changes: Test timing reliability**

|Layer / File(s)|Summary|
|:---|:---|
|**Measure history performance with CPU time** <br> `tests/history.test.mjs`|Adds a CPU-time helper for the performance checks and increases generated whitespace runs from 50,000 to 200,000 characters. Both checks retain the 2,000 ms limit.|
|**Control prompt-mode run limits** <br> `tests/prompt-mode.test.mjs`|Adds harness support to capture and fire the run-limit timer. Timeout tests use it to control when the limit applies. Related waits increase to 30 seconds, and tests update process-close and event-order checks.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"a454d2b546d8c3ebf09f2e45c183b177aff8e7d3" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the main goal of the change: keeping time-limited tests from failing on slow machines. The changeset matches this. It changes the history tests to measure CPU time and enlarges the whi… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the main goal of the change: keeping time-limited tests from failing on slow machines. The changeset matches this. It changes the history tests to measure CPU time and enlarges the whitespace runs, and it changes the prompt-mode tests to use a controllable run-limit timer and a longer wait. The title does not name the specific technique, but it does describe the primary intent, and it fits linked issue `#528`.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=535) reviews open-source projects for free.</sub>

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
- **Run ID**: `c3884037-6292-4650-926f-e19d7b28b466`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between b7e4aaf20b98a77b5e0199ef2ae5a66cdb46c576 and a454d2b546d8c3ebf09f2e45c183b177aff8e7d3.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `tests/history.test.mjs`
* `tests/prompt-mode.test.mjs`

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


<!-- [left out: 11064 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `a454d2b546d8c3ebf09f2e45c183b177aff8e7d3`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T17:05:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/535#pullrequestreview-6584834173

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of these tests-only changes aimed at reducing slow-computer failures.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This tests-only PR reduces slow-computer failures in prompt-mode and history checks without changing plugin behavior, continuing the work from #518.

**Changes:**
- Fires run-limit timers after test processes are ready.
- Uses event ordering and output completion instead of timing comparisons.
- Measures history-check CPU time and enlarges performance fixtures.

| File | Description |
| ---- | ----------- |
| `tests/​prompt-mode.test.mjs` | Controls timeout firing, improves process synchronization, and extends hang safeguards. |
| `tests/​history.test.mjs` | Uses CPU-time measurements and larger fixtures to detect slow patterns. |
</details>

<sub>Review effort: Balanced</sub>
