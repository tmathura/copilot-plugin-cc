---
kind: "pull"
number: 537
title: "[#529] Show how the commands of a failed test ended"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T18:47:28Z"
updated_at: "2027-01-01T19:35:18Z"
closed_at: "2027-01-01T19:35:16Z"
merged_at: "2027-01-01T19:35:16Z"
merge_commit: "f41a7e472a0256851cee9808c0c810859f376e49"
head: "feature/529-show-failed-command-output"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/537"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,71]
version_set: null
release_runs: []
---

# PR #537: [#529] Show how the commands of a failed test ended

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T18:47:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/537

## Problem

A test that runs a review command fails now and then on the Windows CI machine, and the log does not show why. In CI runs 53132656085, 53110946058 and 53068424619 the log leaves out the exit code or an output of the command. So nobody can tell if it is the machine, the tests or the plugin.

## Change

Tests and one docs line only, so this is no release.

- `tests/helpers.mjs`: when a test fails, the report shows its last 5 commands: the command, its exit code or signal, the start error, and the last 2000 characters of stdout and of stderr. `run()` notes each command, so no test needs a change for it. The environment and the input are not shown. A test that passes prints nothing new.
- `git()` and `gitBytes()` name the command, its exit code and both outputs when git fails.
- `tests/runtime-review-safety.test.mjs`: two tests start a review with `spawn` and threw its output away. They now note it with the new `noteChild`, and wait for `close` in place of `exit`, so that the output is complete. Their checks are the same.
- `tests/runtime-helpers.mjs`: `brokenStopEnv()` loaded the test helpers into the companion process. With the new hooks, the test runner would start there and write its report into the output of the companion. It now gives the companion only the source of the function that it needs.
- `docs/conventions.md`: the list of the helpers says this.

The likely cause of the three failures is in the issue. It is not proven, and nothing points to the plugin.

## Testing

On Windows 11, by the workflow session:

- The new tests failed before the change, and pass after it, on Node 24 and on Node 22.
- By hand, in a copy: the review commands of the companion ended at once with exit code 1 and a text on stderr. The report of two plain and two JSON review tests then showed the command, the exit code, the empty stdout and the text, in the TAP form that CI prints on Node 22.
- On Linux, in a container with Node 22, before review round 1: the new tests and the two `spawn` tests passed.
- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- The tests of `npm test` passed, with 4 test files at a time (`node --test --test-concurrency=4 tests/*.test.mjs`), because this computer is slow: 1321 tests, 1278 pass, 0 fail, 43 skipped.

CI runs `npm test` on Linux and Windows for the head of this PR.

Not checked: macOS. The dot form of `npm run test:short` does not show the new lines.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: the helpers return the raw result, `JSON.parse` fails before the check of the exit code, and `git()` shows only one text. One function in the helpers describes a command, with limits and no environment.
- Different: where the text is added. Copilot CLI gives each run an expected exit code and stops before `JSON.parse`. That needs a change at each call, and it misses a wrong text with the right exit code. Codex puts a wrapper around the two review test files. Claude uses one `afterEach` in the helpers, which holds for every test file that imports them, with no change in a test. Taken: Claude's.
- Different: Codex also takes in the commands that the safety tests start with `spawn`. First not taken, then taken for the two review tests that check an exit code, after the plan review.
- Taken from Codex: `gitBytes()` too, and a mark for an empty output.
- From the plan review: `t.diagnostic` in place of a change of the error, a new list for each test, and a child test run without `NODE_TEST_CONTEXT`.
- Found in the full test run: one helper loaded the test helpers into the companion process. It now gives only the source of the function that it needs.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex needs-attention, Copilot CLI approve, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a parent whose own checks pass, and that fails only through a subtest, does not show its commands: by design; the plan review decided that a test shows its own commands only, the subtest shows its own, and a git command that fails in the parent names itself in its error.
PR review: 4 rounds (2 of the online reviewers, 2 local passes on the fixes), Copilot (GitHub) changes recommended with its one last finding rejected, CodeRabbit no actionable comments on bb41c28a. Copilot had 5 findings in the first round, 2 of them fixed. The local review of the fixes had 1 finding of Codex, fixed (Copilot CLI and `code-review`: approve). Rejected findings: Copilot (GitHub): subtests that run at the same time can show each other's commands: rare case; each subtest in this repo is awaited before the next one starts, and no test sets a concurrency. Copilot (GitHub): noteChild keeps all output of a child in memory until the test ends: rare case; only two tests use it, each for one review of the stand-in Copilot, which prints a few lines. Copilot (GitHub): the list keeps every command of a test and the ones that run while the file loads, not only the last five: rare case; a test runs few commands, and its list goes away when it ends. Copilot (GitHub): when the wait for the start times out, the report can say that the companion still runs, because the test does not stop it first: by design; the companion does still run then, and a stop would show the exit code of the stop in its place.

CodeRabbit: not available for 9fa8388a (review limit reached).

```text
PR review round 4 (2027-01-01, head 9fa8388a): Copilot (GitHub) changes recommended, 1 findings (review 6585599035); CodeRabbit: not available, review limit reached

rejected: Copilot (GitHub): when the wait for the start times out, the report can say that the companion still runs, because the test does not stop it and wait for its end first: by design: the companion does still run then, so the report is right and has the output so far, and a stop would show the exit code of the stop in its place
```

## State

The cause of the three CI failures stays open. The next failure of this kind shows how the command ended.

Closes #529

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T18:47:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#issuecomment-8288303124

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `bb41c28aedf137a3cd97ef083119d8471b6aa8c6`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"bb41c28aedf137a3cd97ef083119d8471b6aa8c6","coveredCommitId":"bb41c28aedf137a3cd97ef083119d8471b6aa8c6","kind":"reviewed"} -->

This change only adds failure diagnostics to test helpers and docs, and no concrete defect was found, so it is ready to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Shared test helpers now report bounded command details when tests fail. Git assertion failures include formatted command results. Two signal-handling tests capture spawned-process output and wait for process closure.

**Changes: Test command diagnostics**

|Layer / File(s)|Summary|
|:---|:---|
|**Record and report test command results** <br> `tests/helpers.mjs`, `tests/helpers.test.mjs`, `docs/conventions.md`|The helpers record synchronous command results and report up to five recent commands after a test failure. Formatted diagnostics include command status or startup error and bounded stdout and stderr, but omit environment and input. Git assertion failures use the same formatting. Tests cover the report contents and exclusions; the convention describes the behavior and `noteChild`.|
|**Capture spawned review-process output** <br> `tests/runtime-helpers.mjs`, `tests/runtime-review-safety.test.mjs`|Two signal-handling tests capture and record child-process output, then wait for `close`. `brokenStopEnv` embeds the required function in its preload source instead of importing the test helpers.|

<!-- change_assessment_start -->








**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"bb41c28aedf137a3cd97ef083119d8471b6aa8c6" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#529`] Show how the commands of a failed test ended" matches the main change. The PR adds failure diagnostics to shared test helpers. When a test fails, its report lists its last five comma… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#529`] Show how the commands of a failed test ended" matches the main change. The PR adds failure diagnostics to shared test helpers. When a test fails, its report lists its last five commands with exit code or signal, start error, and truncated stdout and stderr. The issue number prefix is a reference, not noise, and the title is specific and concise.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=537) reviews open-source projects for free.</sub>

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
- **Run ID**: `e6bd9edf-9c98-40a6-9d2e-6f97b7dd005c`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 735fa02711a8195ee48f358e835ef05c126dbf1a and bb41c28aedf137a3cd97ef083119d8471b6aa8c6.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 5</strong></summary>
<dl>
<dd>
<br>

* `docs/conventions.md`
* `tests/helpers.mjs`
* `tests/helpers.test.mjs`
* `tests/runtime-helpers.mjs`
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


<!-- [left out: 11872 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `bb41c28aedf137a3cd97ef083119d8471b6aa8c6`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T18:52:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585419450

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The test helpers retain unbounded child-process output and can attribute a passing subtest’s commands to a concurrent failing sibling.

<details open>
<summary><strong>5 open issues</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Isolate command tracking by test identity](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329610) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Bound captured child output while streaming](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329624) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Preserve child exit status after IPC errors](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329642) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Record only five bounded commands per test](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329650) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Avoid eagerly formatting successful Git output](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329670) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR adds failure diagnostics to the plugin’s test suite so intermittent Windows CI failures are easier to investigate. It does not change plugin behavior or fix the underlying flake.

**Changes:**
- Report up to five recent commands when a test fails, including exit codes or signals, startup errors, and truncated stdout and stderr. Passing tests stay quiet.
- Improve Git failure messages and capture complete output from two spawned review commands.
- Add regression tests for the new diagnostics.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review-safety.test.mjs` | Captures output from two spawned reviews and waits for their streams to close. |
| `tests/​runtime-helpers.mjs` | Keeps test-runner hooks out of the companion process. |
| `tests/​helpers.test.mjs` | Tests diagnostic formatting, subprocess failures, and output isolation. |
| `tests/​helpers.mjs` | Records recent commands and formats their results on failure. |
| `docs/​conventions.md` | Documents failure diagnostics and `noteChild`. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:26:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585578181

_(empty)_

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:26:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585578258

_(empty)_

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:26:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585578327

_(empty)_

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:26:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585578400

_(empty)_

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:26:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585578482

_(empty)_

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T19:31:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585599035

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

On startup timeout or patch-folder assertion failure, cleanup can return before the companion exits, leaving the failure report incomplete.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Wait for companion shutdown before reporting startup failures](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118492358) · New
</details>

<details>
<summary><strong>5 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Avoid eagerly formatting successful Git output](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329670)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Record only five bounded commands per test](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329650)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Preserve child exit status after IPC errors](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329642)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Bound captured child output while streaming](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329624)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Isolate command tracking by test identity](https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329610)
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `9fa8388a02a6bb09e1dfd1cce491bf042ec8c4a9`)** by `tmathura`, 2027-01-01T19:32:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#pullrequestreview-6585603091

_(empty)_

***

**Review thread on `tests/helpers.mjs` line 30 (resolved)** by `copilot-pull-request-reviewer`, 2027-01-01T18:52:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329610

This stack does not isolate concurrently running subtests. A standalone Node test with two overlapping siblings reported the passing sibling’s output under the failing sibling, contrary to #529’s requirement to show only the failed test’s own commands. Track commands by test identity rather than stack depth, and add an overlapping-sibling regression case.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:26:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118473286

Not changed. No test in this repo runs subtests at the same time: each one is awaited before the next one starts, and no test sets a concurrency. When a test needs that, the list can be kept for each test.

***

**Review thread on `tests/helpers.mjs` line 67 (resolved)** by `copilot-pull-request-reviewer`, 2027-01-01T18:52:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329624

The 2,000-character limit is applied only when rendering the failure. This handler still accumulates all output from both pipes, so a noisy child can run the test process out of memory before it prints the diagnostics. Keep a 2,000-character tail and a discarded-character count per stream as chunks arrive.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:26:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118473350

Not changed. Only two tests use `noteChild`, each for one review of the stand-in Copilot, which prints a few lines. A limit here would only add code.

***

**Review thread on `tests/helpers.mjs` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2027-01-01T18:52:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329642

A ChildProcess `error` is not always a start failure: `companion.send()` in the IPC review test can emit one if the companion has already exited. If that error arrives after `exit`, this handler erases the known exit code and reports `exit code null`. Preserve the exit status for children that started, while still recording the IPC error.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:26:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118473449

Fixed in 73f7b0e5. Only a child that could not start gets no exit code. An error after the exit is added and the exit code stays. The test covers it.

***

**Review thread on `tests/helpers.mjs` line 84 (resolved)** by `copilot-pull-request-reviewer`, 2027-01-01T18:52:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329650

The five-command limit only applies when printing the report: `run()` keeps every full result until the test ends, and calls outside a test stay in the root list. Have `run()` and `noteChild()` (line 63) share a recorder that skips calls outside tests and keeps only five bounded records per test.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:26:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118473517

Not changed. A test runs few commands, and its list goes away when the test ends. The commands of the file start are few too.

***

**Review thread on `tests/helpers.mjs` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2027-01-01T18:52:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118329670

`gitBytes()` decodes the entire stdout buffer to build the assertion message even when Git succeeds, including patches over 1 MiB. Format the message only when Git does not exit with code 0. The same eager formatting happens in `git()` at `tests/helpers.mjs:110`.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:26:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118473587

Fixed in 73f7b0e5. `git()` and `gitBytes()` build the text only when git fails.

***

**Review thread on `tests/runtime-review-safety.test.mjs` line 706 (resolved)** by `copilot-pull-request-reviewer`, 2027-01-01T19:31:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118492358

If the startup poll times out, cleanup can return before the companion exits, so the report may say `(still running)` or miss output. The same happens if the patch-folder assertion fails at `tests/runtime-review-safety.test.mjs:511`. On both paths, stop the companion and wait for `close` with a timeout before reporting the original failure.

***

**Reply in the thread** by `tmathura`, 2027-01-01T19:32:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/537#discussion_r5118495867

Not changed. When the wait times out, the companion does still run, so the report says the right thing and shows the output so far. To stop it first would show the exit code of that stop in its place.
