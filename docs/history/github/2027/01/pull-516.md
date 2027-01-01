---
kind: "pull"
number: 516
title: "[#502] Say first that a review failed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T05:07:03Z"
updated_at: "2027-01-01T05:21:19Z"
closed_at: "2027-01-01T05:14:50Z"
merged_at: "2027-01-01T05:14:50Z"
merge_commit: "f41f8fb4ee0caf6ff1dbf999dfc33a27645ff532"
head: "bugfix/502-failed-review-says-so-first"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/516"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,66]
version_set: "1.0.68"
release_runs: ["v1.0.68"]
---

# PR #516: [#502] Say first that a review failed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T05:07:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/516

## Problem

`/copilot:review` can fail after Copilot has sent some text. The report then started with that text and did not say that the review failed, and the job summary was the first line of the text. With a text such as "No issues found so far.", a failed review looked like a clean one (#502).

## Change

- The report of a failed `/copilot:review` now first says "Copilot review failed.", then gives the reason, and then the text, under `Raw final message:`. With no error text, the reason names Copilot's exit code.
- The summary of such a job is `Review failed: <first line of the reason>`. When Copilot cannot be stopped, the summary stays that error, because it names the process to stop.
- The fences around the error and the raw text are longer than any run of backticks in them, so a code block in a review cannot end them.
- The report of a review that succeeded stays the same, but for a warning with three backticks or more, which broke its block before. The JSON output does not change.
- Refactors: `explainFailedRun` in `copilot-companion.mjs` and `codeFence` in `git.mjs`. The plan comparison below names their callers.
- Patch release 1.0.68, because it only fixes a defect.

Bug notes: [`.specify/bugs/502-failed-review-says-so-first/`](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/502-failed-review-says-so-first). Constitution Check: each principle is met. Deviation in `fix.md`: one line in `docs/operations.md`, from review round 1.

Upstream has the same defect. No code was taken from there.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- `npm test`: 1276 tests, 1233 passed, 0 failed, 43 skipped.
- New tests cover a failed review with an error text, without one, with code blocks in both texts, and with a Copilot that cannot be stopped. They check the report, the summary, `/copilot:result` and the JSON output. Four of the six new tests failed before the fix. The other two guard what must stay.

CI runs the same commands on Linux and Windows for the head of this PR.

Not checked: a failed review of the real Copilot CLI. The tests use the fake one. Not run on macOS.

## Plan comparison

Codex and Copilot CLI each wrote a plan from this issue alone.

- **Same in all three plans:** both places take any text as the review, with no look at the status. The fix looks at the status first, in `renderNativeReviewResult` and in the summary of `executeReviewRun`. The report then has the failure, the reason, and the text marked as raw. The JSON output and the report of a review that succeeded do not change. Patch release 1.0.68.
- **Different:** the summary. Codex: only "Copilot review failed." Copilot CLI: the reason. Claude: `Review failed: ` and the first line of the reason, because the first line on stderr can be a warning.
- **Only in Claude's plan:** the fence around the raw text is longer than each fence in it, because a review text often has code blocks.
- **Taken from the others:** a reason also when there is no error text (Codex), and a test that the JSON fields of a failed review stay (both).
- **Refactor:** the text for a failed run with no error text becomes one function (callers: the adversarial review, `task`, and now this review). The safe fence in `git.mjs` becomes the function `codeFence` (callers: the part for untracked files, and now `renderNativeReviewResult`). The reason: no second and third copy. The present outputs stay the same.

Plan review: 1 round, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex and Copilot CLI: a run that fails and whose Copilot cannot be stopped does not use the new report: by design. Such a run gives only the stop error, never the text as a review, and the job is `failed`. `main` does this on purpose since #120.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments and 1 question, rejected. Nothing was changed.

PR review round 1 (2027-01-01, head 0bfa06d3): Copilot (GitHub) no open issues (review 6581246827); CodeRabbit no actionable comments, 1 finding (no review id)

rejected: CodeRabbit: it is not clear if the shared function explainFailedRun changes the output of the adversarial review and of task: wrong: both had the same expression before, with the same text for a run with no error text, so their output is the same

## State

Left for its own ticket: the summary of a failed `task` is still the first line of its answer.

Closes #502

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T05:07:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/516#issuecomment-8273629554

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e","coveredCommitId":"0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

### Changes

A failed `/copilot:review` now reports the failure and reason before showing prior Copilot text as raw output. Failed-job summaries identify the failure. The change also updates tests, documentation, and package versions to 1.0.68.

**Failed review reporting**

|Layer / File(s)|Summary|
|:---|:---|
|**Compute failure reasons and summaries** <br> `plugins/copilot/scripts/copilot-companion.mjs`|Failed native reviews use an explicit failure reason or an exit-code fallback. Their summaries begin with `Review failed:` and the first line of the reason. Failed adversarial reviews and tasks also use the shared failure explanation.|
|**Render and test failure-first output** <br> `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/scripts/lib/render.mjs`, `tests/fake-copilot-fixture.mjs`, `tests/render.test.mjs`, `tests/runtime-review.test.mjs`|Failed reports place the reason before any prior Copilot text, which appears under `Raw final message:`. Fences adapt to embedded backticks. Tests cover failed and successful output, silent failures, JSON fields, and stop errors.|
|**Document behavior and version 1.0.68** <br> `.specify/bugs/502-failed-review-says-so-first/*`, `README.md`, `docs/*`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|Bug records and project documentation describe the output and summary changes. Package and plugin version declarations change from 1.0.67 to 1.0.68.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  participant Copilot as Copilot process
  participant Companion as copilot-companion.mjs
  participant Renderer as renderNativeReviewResult
  participant Summary as Job summary

  Copilot->>Companion: Return status, stdout, and stderr
  Companion->>Renderer: Pass output and failure reason
  Renderer-->>Companion: Return failure-first report
  Companion->>Summary: Store failure reason in summary
```

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 3 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-inconclusive-14-v2.svg" width="14" height="14" align="middle" alt="Inconclusive" title="Inconclusive"></picture></sup> 1</strong></summary>
<dl>
<dd>
<br>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks: 1 inconclusive</strong>

| Check | Details |
| :- | :- |
| ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 3 passed</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#502`] Say first that a review failed" names the main change: failed /copilot:review reports now state the failure first. It matches the raw summary (renderNativeReviewResult failure-first … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#502`] Say first that a review failed" names the main change: failed /copilot:review reports now state the failure first. It matches the raw summary (renderNativeReviewResult failure-first output, job summary change) and the linked issue `#502` objective. The issue number prefix is acceptable and the title is specific.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=516) reviews open-source projects for free.</sub>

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
- **Run ID**: `be67aa04-045a-4526-8c38-f3602fb6171a`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 8e73654309a56ff11c53bdeda3eded9242d0cb7b and 0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 18</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/502-failed-review-says-so-first/assessment.md`
* `.specify/bugs/502-failed-review-says-so-first/fix.md`
* `.specify/bugs/502-failed-review-says-so-first/review-rounds.md`
* `.specify/bugs/502-failed-review-says-so-first/review.md`
* `.specify/bugs/502-failed-review-says-so-first/test.md`
* `README.md`
* `docs/architecture.md`
* `docs/operations.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/git.mjs`
* `plugins/copilot/scripts/lib/render.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/render.test.mjs`
* `tests/runtime-review.test.mjs`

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


<!-- [left out: 17744 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2027-01-01T05:10:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/516#issuecomment-8273673818

About the inconclusive "Out of Scope Changes" check: `explainFailedRun` does not change the output of the adversarial review or of `task`. Both had the same expression before (`failureMessage || "Copilot reported a failed run (exit code <n>)."`). It only moved into one function, because the plain review needs it too.

***

**Comment** by `tmathura`, 2027-01-01T05:21:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/516#issuecomment-8273845848

Release run v1.0.68

On Windows, on the merge commit f41f8fb, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 53093172950](https://github.com/tmathura/copilot-plugin-cc/actions/runs/53093172950) ended with success |

Steps 1 to 3 ran one after the other, because the computer is low on memory.

***

**Review (COMMENTED, on commit `0bfa06d3e4b77cd74b169dae047ba83f84b9dd3e`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T05:09:41Z, https://github.com/tmathura/copilot-plugin-cc/pull/516#pullrequestreview-6581246827

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the change that makes failed Copilot reviews clearly report failure.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #502 so failed `/copilot:review` runs cannot appear successful when Copilot returns partial text.

**Changes:**
- Shows the failure and reason before raw output, and identifies failure in job summaries.
- Reuses safe Markdown fences and failure explanations while preserving JSON output.
- Adds regression coverage, updates documentation, and bumps the patch version to 1.0.68.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review.test.mjs` | Tests failed reports, summaries, stored results, and JSON. |
| `tests/​render.test.mjs` | Tests failure ordering and safe fences. |
| `tests/​fake-copilot-fixture.mjs` | Adds failure without stderr. |
| `README.md` | Documents corrected review behavior. |
| `plugins/​copilot/​scripts/​lib/​render.mjs` | Renders failure before raw output. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Exports the reusable fence helper. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Adds failure summaries and shared explanations. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​operations.md` | Clarifies failed-review summaries. |
| `docs/​architecture.md` | Describes reports and the stop-error exception. |
| `.specify/​bugs/​502-failed-review-says-so-first/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​502-failed-review-says-so-first/​review.md` | Provides a review companion page. |
| `.specify/​bugs/​502-failed-review-says-so-first/​review-rounds.md` | Records prior review outcomes. |
| `.specify/​bugs/​502-failed-review-says-so-first/​fix.md` | Documents implementation and follow-ups. |
| `.specify/​bugs/​502-failed-review-says-so-first/​assessment.md` | Defines the defect and remediation. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
