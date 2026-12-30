---
kind: "pull"
number: 83
title: "[#81] Split the runtime tests into smaller files"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-15T19:58:25Z"
updated_at: "2026-10-15T20:17:01Z"
closed_at: "2026-10-15T20:16:57Z"
merged_at: "2026-10-15T20:16:57Z"
merge_commit: "cf49b3b338a6af79f835545e1dddfc1453b6371a"
head: "feature/81-split-runtime-tests-parallel"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/83"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,64]
version_set: null
release_runs: []
---

# PR #83: [#81] Split the runtime tests into smaller files

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-15T19:58:25Z, https://github.com/tmathura/copilot-plugin-cc/pull/83

## Problem
`npm test` took 182.9 s on the owner's machine. `tests/runtime.test.mjs` took almost all of it: `node --test` runs files in parallel, but the 97 tests inside one file run one after the other (#81).

## Change
`tests/runtime.test.mjs` is split into seven test files. The tests move unchanged, and inside each file they keep their old order:

| File | Tests | What |
| --- | --- | --- |
| `tests/runtime-setup.test.mjs` | 13 | setup |
| `tests/runtime-review.test.mjs` | 12 | review and adversarial review arguments, targets and output |
| `tests/runtime-review-safety.test.mjs` | 14 | read-only reviews, the last-turn JSON, stopped reviews, patch folders |
| `tests/runtime-task.test.mjs` | 18 | task, resume, background task, status, cancel from the CLI |
| `tests/runtime-jobs.test.mjs` | 10 | the in-process background start, worker and cancel tests |
| `tests/runtime-hooks.test.mjs` | 25 | the Stop gate, SessionStart and SessionEnd |
| `tests/runtime-gate-stop.test.mjs` | 5 | a gate run stopped by its limit, a killed companion or SIGTERM |

- `tests/runtime-helpers.mjs` (not a `*.test.mjs` file) holds each helper that more than one file uses. The helpers moved unchanged and are now exported. A helper that one file uses stays in that file. No helper is defined twice.
- No file sets `concurrency`, so each file stays serial. `withCompanionEnv` changes `process.env` only inside its own file's process.
- Each file starts with the upstream note, which now says the file was split out of upstream's `tests/runtime.test.mjs`.
- `UPSTREAM.md`: the file-map row for upstream `tests/runtime.test.mjs` names the new files.
- `package.json` and CI do not change: `node --test tests/*.test.mjs` finds the new files.

**Scope change, approved by the owner on the issue:** the issue asked to keep all gate and SessionEnd tests in one file. That file alone takes about 75 s, so the 60 s target could not be met. The five gate-stop tests (41 s) now have their own file. The SessionEnd tests stay in one file with the other 14 gate tests.

Not a release: only test files and `UPSTREAM.md` change.

## Testing
On the owner's machine (Windows, 32 cores):

| | `npm test` | Tests | Pass | Skipped |
| --- | --- | --- | --- | --- |
| Before (`main`) | 182.9 s | 285 | 271 | 14 |
| After | 42.7 s | 285 | 271 | 14 |

- A script compared the old file with the new files. Leaving out imports, the upstream note, blank lines and `export`, the 2108 lines are the same, each once, and the 97 test names are the same.
- `tsc --checkJs --noUnusedLocals` on the new files finds no unused and no unknown names.
- `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
CI, [run 38798188101](https://github.com/tmathura/copilot-plugin-cc/actions/runs/38798188101), time of the "Run test suite" step:

| OS | `main` ([38631255126](https://github.com/tmathura/copilot-plugin-cc/actions/runs/38631255126)) | Attempt 1 | Attempt 2 | Attempt 3 (Windows job only) | Attempt 4 | Attempt 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Ubuntu | 105 s | 54 s | 56 s | | 50 s | 55 s |
| macOS | 156 s | 94 s | 106 s | | 104 s | 98 s |
| Windows | 195 s | 108 s | 116 s, 1 failed | 114 s | 86 s | 123 s |

- On each OS and attempt, the counts equal those on `main`: Ubuntu and macOS 285 tests, 281 pass, 4 skipped; Windows 285 tests, 271 pass, 14 skipped. The 5 s SessionEnd tests and the gate-stop tests passed on every attempt, except as below.
- Attempts 1, 4 and 5 are three full runs with no failure.
- Attempt 2, Windows: "a gate run past its limit blocks ..." (`tests/runtime-gate-stop.test.mjs:95`) saw the job `failed`, not `cancelled`. The cause is a race in the plugin, not in this change: on a timeout the gate stops the companion's tree with `taskkill /T /F` and then cancels the job, but when Copilot dies first, the companion saves the job as `failed`, and the cancel skips a job that is not `running` (`stop-review-gate-hook.mjs:174-181`, `tracked-jobs.mjs:225-256`). More parallel load makes it more likely. The rerun of that job passed. A bug ticket for the race follows after the merge.

## Review rounds
Plan review (Codex and Copilot): 2 rounds, both approve. Round 1 sent the gate-stop departure to the owner, who approved it. Rejected: Copilot, "`npm run build` does not check the test files": every test runs in the suite, so a missing import fails its test, and unused imports were checked with `tsc` by hand. Copilot, "check `docs/` for the old file name": no file in `docs/` names it.
Codex and Copilot on the code: 1 round, both approve.
PR review: 1 round. Copilot: no findings. CodeRabbit: no actionable comments.

Closes #81

***

**Comment** by `coderabbitai[bot]`, 2026-10-15T19:58:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/83#issuecomment-6201075955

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
- **Run ID**: `12b51882-2efd-4c9f-aaaf-05bef16a78e0`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 8d592e0aee180c1d0daac10a6f20fb17681a5a0f and e0a507631aea38d8df0ab397b0aea954a03bb9b0.

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 10</strong></summary>
<dl>
<dd>

* `UPSTREAM.md`
* `tests/runtime-gate-stop.test.mjs`
* `tests/runtime-helpers.mjs`
* `tests/runtime-hooks.test.mjs`
* `tests/runtime-jobs.test.mjs`
* `tests/runtime-review-safety.test.mjs`
* `tests/runtime-review.test.mjs`
* `tests/runtime-setup.test.mjs`
* `tests/runtime-task.test.mjs`
* `tests/runtime.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 9 remain after this review.

</dd>
</dl>
</details>





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

The runtime test suite is split into smaller files by area. Shared test helpers are added, and `UPSTREAM.md` maps the original upstream test file to the new files.

**Changes: Runtime test suite**

|Layer / File(s)|Summary|
|:---|:---|
|**Shared runtime test fixtures** <br> `tests/runtime-helpers.mjs`, `UPSTREAM.md`|Shared helpers provide fake Copilot setup, repository and task fixtures, state inspection, and gate setup. The upstream mapping lists the split files and helper.|
|**Setup and task command tests** <br> `tests/runtime-setup.test.mjs`, `tests/runtime-task.test.mjs`|The suites cover setup reports, task options, resume behavior, background jobs, cancellation, and credential handling.|
|**Review command tests** <br> `tests/runtime-review.test.mjs`, `tests/runtime-review-safety.test.mjs`|The suites cover review results, argument validation, read-only behavior, patch handling, signals, and failure cases.|
|**Background job lifecycle tests** <br> `tests/runtime-jobs.test.mjs`|The suite covers worker startup, PID persistence, cancellation outcomes and retries, missing task payloads, and cancellation races.|
|**Gate and session hook tests** <br> `tests/runtime-hooks.test.mjs`, `tests/runtime-gate-stop.test.mjs`|The suites cover review-gate behavior, session lifecycle and cleanup, and gate-stop timeout and termination cases.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low



**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"e0a507631aea38d8df0ab397b0aea954a03bb9b0" -->
**Change:** Other
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>e0a50</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `e0a50`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"e0a507631aea38d8df0ab397b0aea954a03bb9b0","coveredCommitId":"e0a507631aea38d8df0ab397b0aea954a03bb9b0","kind":"reviewed"} -->

This PR only reorganizes the runtime tests into smaller files so they can run in parallel, and no product code changes. No concrete problems were found. Confirm that the planned CI runs pass on all three platforms, since timing-sensitive tests now run alongside each other.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 3 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> 1 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-inconclusive-14-v2.svg" width="14" height="14" align="middle" alt="Inconclusive" title="Inconclusive"></picture></sup> 1</strong></summary>
<dl>
<dd>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks: 1 warning · 1 inconclusive</strong>

|      Check name     |                                                   Status                                                   | Explanation                                                                                                                                                                                               | Resolution                                                                                                                                        |
| :----------------- | :--------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
|  Docstring Coverage |      ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg)      | Docstring coverage is 40.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 25 functions across 8 files. (1 skipped: … | Write docstrings for the functions missing them to satisfy the coverage threshold.                                                                |
| Linked Issues check | ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg) | Issue `#81` requires the split test suite to pass on Ubuntu, macOS, and Windows for at least three PR runs. The PR evidence reports local results and planned CI runs, but it does not report three comple… | Provide the results for at least three completed CI runs on Ubuntu, macOS, and Windows, including the required test counts and pass/skip results. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 3 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#81`. They add the split runtime test files, the shared runtime helper module, and the corresponding UPSTREAM.md mapping. The helper module inspection shows runtime-test s… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: splitting the runtime tests into smaller files.                                                                                                |

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#81` requires the split test suite to pass on Ubuntu, macOS, and Windows for at least three PR runs. The PR evidence reports local results and planned CI runs, but it does not report three completed CI runs. The available evidence supports the other coding requirements: seven serial test files, shared exported helpers without duplication, preserved test counts and timing limits, the approved gate-stop scope change, upstream notes, and a local runtime of 42.7 seconds.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 40.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 25 functions across 8 files. (1 skipped: 1 unsupported.)

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

- [ ] <!-- {"checkboxId":"585bb3f6-faf5-4dbf-96d2-74e382adf19a"} --> Fix all pre-merge checks with AI
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>✨ Finishing Touches: 💡 1</strong></summary>
<dl>
<dd>

<!-- finishing_touch_suggestion:docstrings -->
<details open>
<summary><strong>📝 Generate docstrings: 💡</strong></summary>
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


<!-- [left out: 26260 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `e0a507631aea38d8df0ab397b0aea954a03bb9b0`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-15T20:00:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/83#pullrequestreview-5539143865

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The required three successful cross-platform CI runs have not yet been verified, leaving timing stability under increased parallel load unconfirmed.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Splits the runtime test suite into smaller files so Node can run them in parallel, reducing test time without changing plugin behavior.

**Changes:**
- Redistributes 97 tests across seven files, preserving assertions, timing limits, and order within each file.
- Extracts shared helpers while keeping each test file serial.
- Updates upstream attribution and file mapping.

| File | Description |
| ---- | ----------- |
| `UPSTREAM.md` | Maps the upstream suite to the split files. |
| `tests/​runtime.test.mjs` | Removes the original combined suite. |
| `tests/​runtime-task.test.mjs` | Groups task, resume, status, and CLI cancellation tests. |
| `tests/​runtime-setup.test.mjs` | Groups setup tests. |
| `tests/​runtime-review.test.mjs` | Groups review arguments and output tests. |
| `tests/​runtime-review-safety.test.mjs` | Groups read-only enforcement and patch tests. |
| `tests/​runtime-jobs.test.mjs` | Groups in-process worker and cancellation tests. |
| `tests/​runtime-hooks.test.mjs` | Keeps session lifecycle and remaining gate tests together. |
| `tests/​runtime-helpers.mjs` | Exports shared runtime test helpers. |
| `tests/​runtime-gate-stop.test.mjs` | Separates five gate termination tests. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>

***

**Review (COMMENTED, on commit `e0a507631aea38d8df0ab397b0aea954a03bb9b0`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-15T20:02:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/83#pullrequestreview-5539166325

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Completion of the three required cross-platform CI runs is not established, leaving timing stability unverified.

**0 open findings**

🧠 **Review effort:** Balanced
