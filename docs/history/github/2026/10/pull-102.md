---
kind: "pull"
number: 102
title: "[#78] Read the review verdict when Copilot writes text around the JSON"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-20T09:47:49Z"
updated_at: "2026-10-20T10:01:59Z"
closed_at: "2026-10-20T09:55:35Z"
merged_at: "2026-10-20T09:55:34Z"
merge_commit: "24510281d4c8faee74b0d1215d90d9de3401fa00"
head: "bugfix/78-read-verdict-text-before-json"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/102"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,46]
version_set: "1.0.16"
release_runs: ["v1.0.16"]
---

# PR #102: [#78] Read the review verdict when Copilot writes text around the JSON

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T09:47:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/102

## Problem
`/copilot:adversarial-review` reported "Copilot did not return valid structured JSON" when Copilot wrote a line of text before its one fenced JSON verdict. `stripCodeFence` only handles an answer that is one fence and nothing else, so the text reached `JSON.parse` (`Unexpected token 'F', "Fine; EPER"...`). Seen with plugin 1.0.12 on Windows. Issue #78.

## Change
- `plugins/copilot/scripts/lib/copilot.mjs`: when the first parse (`JSON.parse(stripCodeFence(rawOutput))`) fails, `parseStructuredOutput` finds the fenced blocks line by line (`fencedBlocks`: fences paired from left to right, `null` when one is left open) and reads the verdict from the one block when there is exactly one closed block. Any other answer (no block, two blocks, an open fence, a block that is not JSON) keeps the first error and the raw output. The prompt and the schema check do not change; a fenced verdict still goes through the schema check.
- `README.md` "Differences from the Codex plugin" and `docs/architecture.md`: the review accepts the JSON inside exactly one code fence, also with text around it.
- Patch release **1.0.16** (a review result users see): `npm run bump-version -- 1.0.16` and the `CHANGELOG.md` entry.
- Bug notes: `.specify/bugs/078-read-verdict-text-before-json/`.

Out of scope, as today: `~~~` fences, fences of four or more backticks, a fence on one line, and words or a space around the language word.

## Testing
- New `tests/runtime-review.test.mjs` tests, through the fake Copilot CLI:
  - the reported answer (a line, a blank line, the fence), text after, text on both sides, and CRLF line ends: the verdict is read;
  - ten failure cases (two verdict blocks with and without text; a verdict with a non-JSON or an empty block, both orders; an invalid fence alone and with text; an unclosed fence alone and after a verdict block): `parseError` equals the first parse error, `result` null, `rawOutput` the whole answer, the job `failed`; one case without `--json` shows "Parse error" and the raw output;
  - a wrong-shape fenced verdict with text around it: the schema error.
- With the fallback switched off, the two new tests that need it fail.
- Local, Windows: `npm ci --include=dev`, `npm run build`, `npm test` (290 tests, 0 failed), `npm run check-version` (1.0.16), `claude plugin validate .` pass. `/speckit-bug-test`: verified.

## Plan comparison
- **Agree:** Claude, Codex and Copilot find the same root cause: `stripCodeFence` needs the whole message to be one fence. All three keep the first parse as it is. When it fails, they find all fenced blocks and parse only when there is exactly one; otherwise the old error and the raw output stay. All three test with `FAKE_COPILOT_ANSWER`, extend the README bullet, and make release 1.0.16. All three rejected an unanchored first-match regex, because it would ignore a second block.
- **Taken from Codex:** tests for text after the block, text on both sides, and CRLF line ends.
- **Plan review (5 rounds):** the returned error is the first one, from `JSON.parse(stripCodeFence(rawOutput))`, as today. Blocks pair from left to right, and an opening line with no closing line is an error. More failure tests: a valid block with an invalid or empty block (in both orders), a bare invalid fence, and an unclosed fence. A wrong-shape verdict in a fence still gets the schema error. `docs/architecture.md` is updated too.

## Review rounds
Review round (`code-review`, Codex, Copilot): 4 rounds, under the #95 record rules. Codex and Copilot approved every round. `code-review` raised 7, 5, 6 and 2 findings; from round 2 on it repeated none of the recorded rejections. Rounds 2 and 3 were about the comment on `fencedBlocks` and the bug notes; round 3 kept the one finding that mattered (say why an open fence gives `null`). Round 4 fixed nothing and recorded its rejections in an empty commit.

Rejected findings (main ones; the full list is in the round commit bodies):
- a verdict next to a code-sample block still fails, and a single invalid block shows the first error: the issue requires both;
- an unfenced JSON verdict with text around it: outside the issue;
- merge `stripCodeFence` into `fencedBlocks`: keeping it keeps today's first error exactly;
- `~~~` fences, four-backtick fences and "``` json": out of scope, as today;
- wording only, from round 3 on: the comment naming "fenced JSON", a test count in a note, a 103-character line.

PR review: 1 round, done (Copilot: no findings; CodeRabbit: no findings).

Closes #78

***

**Comment** by `coderabbitai[bot]`, 2026-10-20T09:48:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/102#issuecomment-6288186463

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
- **Run ID**: `88ebb5f1-5a05-4ee4-aaff-0b66ff4d2b2e`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 6233b5ab32c151521bf98ed216761369f154aa87 and 9ca74f8cc14bcbd53d35a58e04c85ab186a8c678.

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
<summary><strong>📒 Files selected for processing: 11</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/078-read-verdict-text-before-json/assessment.md`
* `.specify/bugs/078-read-verdict-text-before-json/fix.md`
* `.specify/bugs/078-read-verdict-text-before-json/test.md`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `tests/runtime-review.test.mjs`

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

The Copilot adapter now reads JSON from exactly one complete fenced block when direct parsing fails. Tests cover surrounding text, CRLF line endings, invalid block cases, and schema validation. Documentation and release metadata describe version 1.0.16.

**Changes: Fenced verdict parsing**

|Layer / File(s)|Summary|
|:---|:---|
|**Parser fallback and validation** <br> `plugins/copilot/scripts/lib/copilot.mjs`, `tests/runtime-review.test.mjs`, `README.md`, `docs/architecture.md`|After direct JSON parsing fails, the adapter parses a response only when it contains exactly one complete fenced block. Tests cover surrounding text, CRLF, invalid or multiple blocks, preserved parse errors and raw output, and schema validation. The documentation describes this parsing rule.|
|**Release and bug records** <br> `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `plugins/copilot/CHANGELOG.md`, `.specify/bugs/078-read-verdict-text-before-json/*`|Marketplace, package, and plugin versions advance from 1.0.15 to 1.0.16. The changelog and bug records document the parsing change and verification.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal

**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"9ca74f8cc14bcbd53d35a58e04c85ab186a8c678" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>9ca74</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `9ca74`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"9ca74f8cc14bcbd53d35a58e04c85ab186a8c678","coveredCommitId":"9ca74f8cc14bcbd53d35a58e04c85ab186a8c678","kind":"reviewed"} -->

The fenced-verdict change appears ready to merge after normal checks; no actionable risk remains from this review.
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

|      Check name     |                                                   Status                                                   | Explanation                                                                                                                                                                                               | Resolution                                                                                                                                   |
| :----------------- | :--------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
|  Docstring Coverage |      ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg)      | Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (9 skipped: 9… | Write docstrings for the functions missing them to satisfy the coverage threshold.                                                           |
| Linked Issues check | ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg) | The implementation matches issue `#78`. `parseStructuredOutput` keeps the initial parse, then accepts exactly one closed fenced block and preserves the first error and raw output for other cases. The su… | Provide reviewable CI results for Windows, macOS, and Linux, or other evidence that the required cross-platform automated validation passed. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 3 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly describes the main change: reading a Copilot review verdict when surrounding text appears around the JSON.                                                                              |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#78`. The parser and runtime tests implement the fenced-verdict behavior. The README, architecture documentation, bug notes, changelog, and version updates document and re… |

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within issue `#78`. The parser and runtime tests implement the fenced-verdict behavior. The README, architecture documentation, bug notes, changelog, and version updates document and release that behavior. No unrelated code or feature change is demonstrated. The listed fence-format exclusions remain within the issue scope.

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

Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (9 skipped: 9 unsupported.)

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

The implementation matches issue `#78`. `parseStructuredOutput` keeps the initial parse, then accepts exactly one closed fenced block and preserves the first error and raw output for other cases. The summary reports tests for surrounding text, multiple and invalid blocks, unclosed fences, CRLF, and schema validation. The prompt and schema check remain unchanged. The README, architecture documentation, patch release, changelog, and fake-Copilot tests are included. The available evidence reports local Windows validation, but it does not establish that CI passed on Windows, macOS, and Linux as required by issue `#78`.

**Resolution**

Provide reviewable CI results for Windows, macOS, and Linux, or other evidence that the required cross-platform automated validation passed.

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


<!-- [left out: 12832 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-20T10:01:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/102#issuecomment-6288417999

Release run v1.0.16

Run on Windows (win32) on the merge commit 24510281d4c8faee74b0d1215d90d9de3401fa00, with the plugin from that commit, in a throwaway repo and data folder.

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
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/39404235694 `success` |

Cleanup: the gate is off, no job is left running, every recorded pid is gone, no timer process is left, and the three folders are removed.

***

**Review (COMMENTED, on commit `9ca74f8cc14bcbd53d35a58e04c85ab186a8c678`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-20T09:49:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/102#pullrequestreview-5583452040

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused fallback preserves existing safeguards, includes success and failure coverage, and has no identified blocking issues.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #78 by allowing adversarial reviews to read a single fenced JSON verdict surrounded by prose.

**Changes:**
- Adds fallback parsing while preserving original errors, raw output, and schema validation.
- Adds regression coverage for successful parsing, ambiguous blocks, and invalid verdicts.
- Updates documentation and release metadata to 1.0.16.

| File | Description |
| ---- | ----------- |
| tests/​runtime-review.test.mjs | Tests fallback parsing and failure handling. |
| README.md | Documents acceptance of surrounding text. |
| plugins/​copilot/​scripts/​lib/​copilot.mjs | Extracts exactly one closed fenced block. |
| plugins/​copilot/​CHANGELOG.md | Records the parsing fix. |
| plugins/​copilot/​.claude-plugin/​plugin.json | Sets plugin version to 1.0.16. |
| package.json | Sets package version to 1.0.16. |
| package-lock.json | Synchronizes lockfile versions. |
| docs/​architecture.md | Updates structured-answer parsing documentation. |
| .specify/​bugs/​078-read-verdict-text-before-json/​test.md | Records verification results. |
| .specify/​bugs/​078-read-verdict-text-before-json/​fix.md | Documents implementation and checks. |
| .specify/​bugs/​078-read-verdict-text-before-json/​assessment.md | Records root cause and remediation scope. |
| .claude-plugin/​marketplace.json | Updates marketplace versions to 1.0.16. |
</details>

<sub>Review effort: Balanced</sub>
