---
kind: "pull"
number: 104
title: "[#93] Escape backslashes in status table cells"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-20T10:22:29Z"
updated_at: "2026-10-20T10:31:53Z"
closed_at: "2026-10-20T10:26:59Z"
merged_at: "2026-10-20T10:26:59Z"
merge_commit: "829d37fec00fef39df98ba9dd4049ccca7885e24"
head: "bugfix/93-escape-backslashes-status-table-cells"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/104"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,45]
version_set: "1.0.17"
release_runs: ["v1.0.17"]
---

# PR #104: [#93] Escape backslashes in status table cells

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T10:22:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/104

## Problem
CodeQL alert #1 (`js/incomplete-sanitization`, level high) points at `escapeMarkdownCell` in `plugins/copilot/scripts/lib/render.mjs`. It escapes `|` as `\|` but leaves a `\` that is already in the value. A value that holds `\|` becomes `\\|`, so a running job whose summary holds `\|` gets a row with 9 cells in the `/copilot:status` active jobs table, not 8 (reproduced on `main`, split as CommonMark reads it). On GitHub the cell stays but the backslash is lost. Issue #93.

## Change
- `plugins/copilot/scripts/lib/render.mjs`: `escapeMarkdownCell` doubles the backslashes just before a `|`, then escapes the `|` (`.replace(/(\\*)\|/g, "$1$1\\|")`). `\|` becomes `\\\|`, as the issue asks. Other backslashes stay as written, so a path in a code span still shows one backslash. The newline handling and `trim()` do not change, and the function stays private. The "Changed from upstream" notice names the change.
- `README.md` "Differences from the Codex plugin": the new bullet (upstream main `db52e28` still has the old code).
- Patch release **1.0.17** (the status output changes): `npm run bump-version -- 1.0.17` and the `CHANGELOG.md` entry.
- Bug notes: `.specify/bugs/093-escape-backslashes-status-table/`. The fix departs from the assessment (which doubled every backslash); `fix.md` "Deviations from Assessment" says why.

Known cost: on GitHub, a `\|` inside a code span in a cell shows one extra backslash. GitHub's table parser needs `\\|` there, and a viewer that counts backslashes needs `\\\|` to keep the cell, so no text is right in both. The issue sets `\\\|`.

## Testing
- New test in `tests/render.test.mjs`: `renderStatusReport` with a running job that holds `a\|b` (cell `a\\\|b`), a path and a `\|` in code spans, a trailing backslash, two backslashes before a pipe, and a CRLF line break with outer spaces. It checks the exact cell text and an 8-cell row and header, split as CommonMark reads them. It fails on `main` (the summary splits) and on the first fix (every backslash doubled).
- Local, Windows: `npm ci --include=dev`, `npm run build`, `npm test` (291 tests, 0 failed), `npm run check-version` (1.0.17), `claude plugin validate .` pass. `/speckit-bug-test`: verified.
- After the merge: check that CodeQL alert #1 is closed.

## Plan comparison
- **Agree:** Claude, Codex and Copilot find the same root cause: `escapeMarkdownCell` escapes `|` but not `\`, so `\|` becomes `\\|` and the pipe ends the cell. All three add `.replace(/\\/g, "\\\\")` before the `|` replace, keep the newline handling and `trim()`, test the status table row with a parity-aware split (a pipe after an even number of backslashes is a cell break), and add the README bullet (upstream main `db52e28` still has the old code). On today's code the row has 9 cells, not 8.
- **Differ:** Copilot would export `escapeMarkdownCell` to test it directly. Codex and Claude keep it private and test through `renderStatusReport`; the summary cell must be exactly `a\\\|b`, the same text as the acceptance example.
- **Taken from Codex:** test cases for a lone backslash, more than one backslash before a pipe, and CRLF and trim handling.
- **Plan review (1 round):** both approved. Taken from Copilot's notes: the split is a small helper in the test file, and a value that ends in `\` gets a case too.
- Patch release 1.0.17, because the status output changes.

## Review rounds
Review round (`code-review`, Codex, Copilot): 3 rounds, last result approve for all three. Round 1: Codex and Copilot approved; `code-review` showed that doubling every backslash showed a code-span path with two backslashes, so the fix now doubles only the backslashes before a pipe. Round 2: Codex raised the code-span `\|` cost (rejected, see "Known cost"); `code-review` fixes to the comment, the docs wording and the test. Round 3: no findings.

Rejected findings:
- Codex: a `\|` in a code span shows one extra backslash on GitHub: no text is right in both GitHub and a counting viewer; the issue sets `\\\|`.
- code-review: a lone CR, HTML in a cell, a backslash before punctuation in plain text: the same on `main`, and outside the issue.
- code-review: the test helper pairs a backslash with any character and tests no GFM split: the pairing matters only before `\` or `|`, and every pipe from a value gets a backslash.
- code-review: `assessment.md` still shows the first fix: REFERENCE.md "Bug triage" allows edits there only before the first fix; the change is under Deviations in `fix.md`.
- code-review: one comment wording point: wording only, from round 3 on.

PR review: 1 round, done (Copilot: no findings; CodeRabbit: no findings).

Closes #93

***

**Comment** by `coderabbitai[bot]`, 2026-10-20T10:22:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/104#issuecomment-6288761928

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
- **Run ID**: `b61d05fd-3153-403c-bc3f-c75c795cb439`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 24510281d4c8faee74b0d1215d90d9de3401fa00 and 16bbb77578d6c933906b1c5699ebe0262d27c9eb.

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
<summary><strong>📒 Files selected for processing: 10</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/093-escape-backslashes-status-table/assessment.md`
* `.specify/bugs/093-escape-backslashes-status-table/fix.md`
* `.specify/bugs/093-escape-backslashes-status-table/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/render.mjs`
* `tests/render.test.mjs`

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

The status renderer now doubles backslashes before escaping pipes in table cells. Tests cover rendered values and table cell counts. Documentation and release metadata describe the fix and update the version to 1.0.17.

**Changes: Status-table cell escaping**

|Layer / File(s)|Summary|
|:---|:---|
|**Escape and verify status-table cells** <br> `plugins/copilot/scripts/lib/render.mjs`, `tests/render.test.mjs`|The renderer doubles backslashes before escaping pipe characters. Tests cover backslashes, escaped pipes, multiline labels, and code-formatted values, and check that the table retains eight cells.|
|**Document and version the fix** <br> `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.specify/bugs/093-escape-backslashes-status-table/*`|The README and changelog describe the escaping behavior. Package and plugin metadata advance to version 1.0.17. Bug records document the assessment and verification.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"16bbb77578d6c933906b1c5699ebe0262d27c9eb" -->
**Change:** Bug fix · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>16bbb</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `16bbb`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"16bbb77578d6c933906b1c5699ebe0262d27c9eb","coveredCommitId":"16bbb77578d6c933906b1c5699ebe0262d27c9eb","kind":"reviewed"} -->

The escaping fix and accompanying tests are ready to merge.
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

|      Check name     |                                                   Status                                                   | Explanation                                                                                                                                                                                                | Resolution                                                                                                          |
| :----------------- | :--------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
|  Docstring Coverage |      ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg)      | Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (8 skipped: 8…  | Write docstrings for the functions missing them to satisfy the coverage threshold.                                  |
| Linked Issues check | ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg) | Issue `#93` is directly linked and remains open. The reported implementation changes `escapeMarkdownCell` to double only backslashes before `\|`, preserves newline replacement and `trim()`, adds status-t… | Provide the post-merge CodeQL result for `plugins/copilot/scripts/lib/render.mjs`. Confirm that alert `#1` is closed. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 3 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: escaping backslashes in status table cells.                                                                                                    |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#93`. The source change fixes Markdown cell escaping. The tests verify the affected status-table behavior. README, changelog, version updates, and bug records document or … |

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within issue `#93`. The source change fixes Markdown cell escaping. The tests verify the affected status-table behavior. README, changelog, version updates, and bug records document or support the fix. No unrelated implementation change is shown.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (8 skipped: 8 unsupported.)

**Resolution**

Write docstrings for the functions missing them to satisfy the coverage threshold.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#93` is directly linked and remains open. The reported implementation changes `escapeMarkdownCell` to double only backslashes before `|`, preserves newline replacement and `trim()`, adds status-table coverage including the `\|` case and cell count, documents the upstream difference, and updates version 1.0.17. The available evidence does not show the post-merge result for CodeQL alert `#1`, which is an acceptance criterion.

**Resolution**

Provide the post-merge CodeQL result for `plugins/copilot/scripts/lib/render.mjs`. Confirm that alert `#1` is closed.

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


<!-- [left out: 12576 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-20T10:31:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/104#issuecomment-6288911090

Release run v1.0.17

Run on Windows (win32) on the merge commit 829d37fec00fef39df98ba9dd4049ccca7885e24, with the plugin from that commit, in a throwaway repo and data folder.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready: Copilot CLI 1.0.95, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged file; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed (hash differs) |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fix pass | pass | A new review job ran and the hook did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/39408016507 `success` |

Cleanup: the gate is off, no job is left running, every recorded pid is gone, no timer process is left, and the three folders are removed.

***

**Review (COMMENTED, on commit `16bbb77578d6c933906b1c5699ebe0262d27c9eb`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-20T10:24:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/104#pullrequestreview-5583786259

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The localized fix matches the acceptance example, includes targeted regression coverage, and has no identified blocking issues.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes status-table escaping for values containing backslashes before pipes, addressing issue #93.

**Changes:**
- Preserves cell boundaries while leaving unrelated backslashes unchanged.
- Adds regression coverage for escaping, column counts, and whitespace handling.
- Documents the fix and updates release metadata to 1.0.17.

| File | Description |
| ---- | ----------- |
| tests/​render.test.mjs | Tests escaped values and table column counts. |
| README.md | Documents the difference from upstream. |
| plugins/​copilot/​scripts/​lib/​render.mjs | Corrects backslash escaping before pipes. |
| plugins/​copilot/​CHANGELOG.md | Records the 1.0.17 fix. |
| plugins/​copilot/​.claude-plugin/​plugin.json | Updates plugin version. |
| package.json | Updates package version. |
| package-lock.json | Synchronizes lockfile versions. |
| .specify/​bugs/​093-escape-backslashes-status-table/​test.md | Records verification and remaining limitations. |
| .specify/​bugs/​093-escape-backslashes-status-table/​fix.md | Documents implementation and deviations. |
| .specify/​bugs/​093-escape-backslashes-status-table/​assessment.md | Records bug assessment and proposed remediation. |
| .claude-plugin/​marketplace.json | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
