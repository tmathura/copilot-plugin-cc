---
kind: "pull"
number: 267
title: "[#159] Ask once more when a review ends with an empty last turn"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-24T21:16:23Z"
updated_at: "2026-12-24T21:34:40Z"
closed_at: "2026-12-24T21:31:08Z"
merged_at: "2026-12-24T21:31:07Z"
merge_commit: "6196d9950b48345e1f10140b601c6029fd662d27"
head: "bugfix/159-verdict-after-empty-turn"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/267"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: "1.0.30"
release_runs: ["v1.0.30"]
---

# PR #267: [#159] Ask once more when a review ends with an empty last turn

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-24T21:16:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/267

## Problem
`/copilot:adversarial-review` sometimes ended with exit 1 and no verdict: "Copilot ended its last turn without an answer, so the review has no verdict. Run the review again." In one run, 4 of 13 reviews ended this way.

Copilot's own session records of 1113 past reviews that ended with status 0 show the cause. In 27 of them, the last turn is an assistant message with no text, no tool call and no reasoning, and Copilot reports success. All 27 used one model, `gemini-4-argon` (27 of 215). Other models had none (0 of 898). At least half of the 27 stopped right after the first group of tool calls. The records show no steady link with the length of the focus text or of the review input. The plugin noticed the empty turn, but gave up at once.

## Change
- When a review run ends with status 0 and its last turn has no text (or only white space), the companion resumes the same Copilot session once. It asks Copilot to finish the review and give the JSON verdict. The second run has the same read-only arguments, model, patch folder and start guard.
- The output says that a second try was made: a line in the text, a progress line, and `secondTry: true` in the `--json` result. The field is new and is there only after a second try.
- A second empty turn gives the same error as before, and exit 1. A run that failed or was stopped, and an answer that is not valid JSON, get no second try.
- When the second run throws, for example because the job was cancelled, the error says that the second try failed. The job keeps the pid of a Copilot that could not be stopped.
- `README.md` (also "Differences from the Codex plugin") and `docs/architecture.md` describe the second try.
- Version 1.0.30, a patch release: it fixes a review that failed.

## Testing
- Run locally on Windows 11: `npm ci --include=dev`, `npm run build`, `npm test` (663 tests, 620 passed, 0 failed, 43 skipped), `npm run check-version` and `claude plugin validate .`. All passed.
- Five new tests with the fake Copilot CLI and one renderer test cover: empty then a verdict, empty twice, empty then a failed run, empty then JSON of the wrong shape, a job cancelled between the two runs, a second Copilot that cannot be stopped, and the cases with no second try. Each one fails when the part of the fix that it covers is taken out.
- A live check resumed a finished read-only session on two models. The session still knew the schema, a repo file and a file in the patch folder, and gave JSON that matches the schema.
- Real reviews before the change: the 1113 records above. Real reviews after the change: 20 runs of the changed plugin (default model 7, `gemini-4-neon` 7, `gemini-4-carbon` 6), with short and long focus texts and two diff sizes. All 20 ended with exit 0 and a verdict. None had an empty last turn, so none made a second try.
- The bug test result is `partial`, because the real failure could not be made again: Copilot no longer offers `gemini-4-argon`.

Not checked: a second try after a real empty turn, for the same reason. CI runs the tests on Windows and Linux; macOS is not covered.

## Plan comparison

Codex, Copilot and Claude each planned from the issue text alone.

- **Same in all three:** the plugin finds the empty last turn but gives up at once. The fix is one more turn in the same read-only session, only after a run with status 0 and an empty last turn. A second empty turn keeps today's message and exit 1. The text and the `--json` output say that a second try was made. The README says it too.
- **Measuring:** Codex and Copilot add log lines about the last turn and run 20 new reviews before the fix. Claude read Copilot's own session records of 1113 past reviews that ended with status 0 instead, with only counts, lengths and event types. They show the cause: 27 empty last turns, all with one model (`gemini-4-argon`, 27 of 215), and none with other models (0 of 898). Copilot no longer offers that model, so new reviews before the fix would show nothing. No log lines are added.
- **Length:** the records show no link with the length of the focus text or of the review input.
- **Taken from Codex:** the second turn runs while the patch folder still exists, and a test counts the runs for each case with no second try.
- **Taken from Copilot:** the note is made in the renderer, also when the second try fails, and a test checks the session id and the read-only arguments of the second run.
- **Only in Claude's plan:** the second prompt asks Copilot to finish the review first, because half of the empty turns came right after the first group of tool calls. The reasoning of the first run is kept.
- **Plan review:** 2 rounds with Codex and Copilot. Both asked for changes in both rounds, and every finding was applied. Round 1: a second run that throws also says that it was the second try, and more tests. Round 2: more tests (a Copilot that cannot be stopped, an answer that does not match the schema) and clearer wording.

- Dropped after planning: no option. Review round 1 added one case: white space counts as empty.

## Review rounds
Review round (`code-review`, Codex, Copilot): 2 rounds, last result: `code-review` and the docs check no findings, Copilot `approve`, Codex `needs-attention` with one finding, which was rejected. Ended because no finding changed a requirement or a contract. Rejected findings:
- Codex: the second run can take a verdict from another session: the plugin chooses the session id itself, a live check gave back the same id, and resumed tasks use the same id already, so nothing shows that Copilot changes sessions.
- code-review: with `--json`, a second run that throws prints no JSON: the plan decided this case, any run that throws already prints no JSON, and the error says that the second try failed.
- Codex: when the patch folder cannot be removed, that error replaces the error of a Copilot that could not be stopped: `main` does the same for every review with a patch folder, so this gets its own ticket.

PR review: 1 round, no thread open. Copilot: no open issues. CodeRabbit: one finding in its review body, no other. Rejected findings: CodeRabbit: make the acceptance in `test.md` conditional, because only 15 of the 20 real reviews had ended: all 20 have ended now, and their counts are under Testing, where `test.md` points.

## State
Left open: the patch folder finding above gets its own ticket after the merge. A known limit: Copilot can give a verdict in the second try without finishing the review; the prompt asks it to finish, and the output tells the reader.

Closes #159

***

**Comment** by `coderabbitai[bot]`, 2026-12-24T21:16:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/267#issuecomment-8046590638

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>5e011</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `5e011`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"5e011e125f19b96a29081f332daee07dc6f2bac0","coveredCommitId":"5e011e125f19b96a29081f332daee07dc6f2bac0","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The adversarial review now retries once in the same Copilot session when a successful run ends with an empty or whitespace-only last-turn message. It reports the retry in rendered and JSON output. If the retry does not return a valid verdict, the review fails.

**Changes: Empty-last-turn retry**

|Layer / File(s)|Summary|
|:---|:---|
|**Retry flow and runtime coverage** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/lib/render.mjs`, `tests/fake-copilot-fixture.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/render.test.mjs`|The companion retries once in the same session only after a successful run with an empty last turn. It passes the retry status to the renderer and combines reasoning from both runs. Tests cover successful and failed retries, invalid output, no-retry cases, cancellation, and process handling.|
|**User documentation and release metadata** <br> `README.md`, `docs/architecture.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|Documentation describes the retry, its output, and the failure behavior if no valid verdict follows. Version metadata changes from 1.0.29 to 1.0.30.|
|**Bug assessment and verification records** <br> `.specify/bugs/159-verdict-after-empty-turn/*`|The new assessment, fix, verification report, and generated review page record the issue, proposed and implemented behavior, test results, and verification limits.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"5e011e125f19b96a29081f332daee07dc6f2bac0" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Review command->>Copilot session: Run adversarial review
  Copilot session-->>Review command: Return success with empty last turn
  Review command->>Copilot session: Resume same session with follow-up prompt
  Copilot session-->>Review command: Return retry result
  Review command->>Review renderer: Pass result and retry status
  Review renderer-->>Review command: Render review output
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#159`] Ask once more when a review ends with an empty last turn" matches the main change. The PR adds one same-session retry for adversarial reviews whose successful run ends with an empty … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#159`] Ask once more when a review ends with an empty last turn" matches the main change. The PR adds one same-session retry for adversarial reviews whose successful run ends with an empty last turn, which is the core behavior in the summaries and objectives. The issue number prefix is a minor addition and does not make the title misleading.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=267)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 19088 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-24T21:30:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/267#issuecomment-8046907721

On the CodeRabbit finding about `test.md` (the acceptance while only 15 of the 20 real reviews had ended): all 20 have ended now. Each one gave a verdict, and none had an empty last turn. The counts for each model are in the PR text under Testing, where `test.md` points, so the file does not change. `test.md` still says that a real empty turn was not reproduced.

***

**Comment** by `tmathura`, 2026-12-24T21:34:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/267#issuecomment-8046995506

Release run v1.0.30

On Windows, on the merge commit 6196d99, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51670500016](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51670500016) ended with success |

Steps 2 and 3 ran at the same time. The second try of #159 did not come up in this run.

***

**Review (COMMENTED, on commit `5e011e125f19b96a29081f332daee07dc6f2bac0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-24T21:19:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/267#pullrequestreview-6501168421

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Only 15 of 20 post-change reviews are complete, and real empty-turn recovery remains untested because the affected model is unavailable, requiring human review of the incomplete acceptance evidence.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #159 by letting the Copilot review companion resume the same read-only session once when a successful run ends with an empty answer.

**Changes:**
- Adds one retry while preserving review guards and existing failure behavior.
- Reports the second try in progress, text and JSON output.
- Adds regression coverage and documentation, and bumps the version to 1.0.30.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review-safety.test.mjs` | Covers retry outcomes, cancellation and process tracking. |
| `tests/​render.test.mjs` | Checks second-try notices. |
| `tests/​fake-copilot-fixture.mjs` | Simulates empty turns and resumed runs. |
| `README.md` | Explains retry behavior and the upstream difference. |
| `plugins/​copilot/​scripts/​lib/​render.mjs` | Displays second-try notices. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Implements session retry and result metadata. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​architecture.md` | Documents session retry and patch-folder lifetime. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​test.md` | Records verification and remaining limitations. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​review.html` | Provides the review companion page. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​fix.md` | Records implementation and deviations. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​assessment.md` | Records evidence, remediation and risks. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `5e011e125f19b96a29081f332daee07dc6f2bac0`)** by `coderabbitai[bot]`, 2026-12-24T21:20:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/267#pullrequestreview-6501177843

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /><img width="136" height="16" alt="Additional comments" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li><div><code>.specify/bugs/159-verdict-after-empty-turn/test.md</code>, lines <code>48–49</code> · <strong>Maintainability &amp; Code Quality</strong> · <strong>Minor</strong> · <strong>Low value</strong></div>
<div>⚠️ <strong>Unverified finding</strong>
The reviewer could not settle this from the code. It is shown as a possible risk, not as a verified issue.</div>
<div>The acceptance recommendation is unconditional, but the supplied PR report records only 15 completed post-change reviews against the required 20. This file marks that check <code>not-run</code> and delegates the results to the PR, so whether the remaining five have finished is unresolved.</div>
<div>Record the completed count and remaining outcomes, or make acceptance conditional on completing the 20-review check. Preserve the separate limitation that a real empty turn was not reproduced.</div>
<!-- cr-comment:v1:9cfb1cbb49d89d603949ec20 --></li>
</ol>

</dd></dl>

</details>

</dd></dl>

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
- **Run ID**: `afab427e-6a16-44f0-aa12-ab117e089f5f`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 359b406ac78f7857e4bb1c60f10fe4532878a556 and 5e011e125f19b96a29081f332daee07dc6f2bac0.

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
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 15</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/159-verdict-after-empty-turn/assessment.md`
* `.specify/bugs/159-verdict-after-empty-turn/fix.md`
* `.specify/bugs/159-verdict-after-empty-turn/review.html`
* `.specify/bugs/159-verdict-after-empty-turn/test.md`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/render.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/render.test.mjs`
* `tests/runtime-review-safety.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=fcb0a93b-e098-4ef0-8cfa-d33875798159 attempt=311c81ae-790e-459f-8fe8-45ea9515c070 batch=1/1 -->
