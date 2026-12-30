---
kind: "pull"
number: 47
title: "[#45] Name /copilot:setup when a Copilot run fails without a login"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T20:15:36Z"
updated_at: "2026-10-12T20:21:54Z"
closed_at: "2026-10-12T20:21:52Z"
merged_at: "2026-10-12T20:21:52Z"
merge_commit: "9bf0ce4c9b6c6b200bd1a8fedccae2e3593784c7"
head: "bugfix/45-setup-hint-missing-login"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/47"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,55]
version_set: "1.0.9"
release_runs: []
---

# PR #47: [#45] Name /copilot:setup when a Copilot run fails without a login

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T20:15:36Z, https://github.com/tmathura/copilot-plugin-cc/pull/47

## Problem

When a task, a review or a review gate run failed because Copilot was not logged in, the plugin showed only Copilot's own error ("Error: No authentication information found." and its login steps). It never named `/copilot:setup`, which has advice those steps lack, for example a token for a system with no credential store. A missing or too old CLI already ends with "rerun `/copilot:setup`". The review gate was worse: for any failed run, it showed the task's raw JSON output instead of a reason. Found by the code review of #22. See #45.

## Change

- `scripts/lib/copilot.mjs`: when Copilot stops before it sends a result and its stderr matches the existing `NOT_LOGGED_IN_PATTERN`, the error ends with "Run `/copilot:setup` to check the login and see how to log in." Copilot's own text stays. No extra login check runs, because it costs a premium request.
- `copilot-companion.mjs`:
  - the task's JSON output has `failureMessage`: the run's reason when it failed, with an exit-code fallback, and `null` when it did not;
  - `review --json` puts the same failure text in `copilot.stderr` as the rendered output.
- `stop-review-gate-hook.mjs`: the gate's message for a failed run reads `failureMessage` first, so it gives the reason, not the raw JSON.
- README "Differences from the Codex plugin" (correctness). Patch release 1.0.9 (a fix; one added JSON field, nothing removed), with its `CHANGELOG.md` entry.

## Testing

- New tests in `tests/runtime.test.mjs`. Without a login, these all name `/copilot:setup` after Copilot's error:
  - a foreground task, and a background task's `/copilot:result`;
  - an adversarial review, a native review, and `review --json`;
  - the review gate's message.
- Another new test: a failed task's JSON gives its reason, and a finished task's gives `null`.
- `npm test` (243 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 8 findings. 4 confirmed and fixed:

- an exit-code fallback for an empty reason;
- the gate reads the payload before stderr;
- a native review test;
- a shorter hint that does not repeat Copilot's text.

4 rejected:

- Other login texts: no evidence of them.
- The rescue files still say "missing or too old": still true.
- The spec data model: the folder is history.
- Parsing the gate's JSON twice: a small helper.

Codex and Copilot: 2 rounds.

- Round 1: Codex found that `review --json` dropped the hint (fixed, with a test). Copilot's protocol-error point was rejected; its payload test was added.
- Round 2: both approve.

PR review: 1 round. Copilot recommends approval with no findings; CodeRabbit has no findings (Minimal merge risk).

Closes #45

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T20:15:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/47#issuecomment-6131876330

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
- **Run ID**: `d512bb62-396a-4e35-8d12-7c695a1a4a3a`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 861853c359ca3bcb44fcefd0d98b363aa823195d and 66ae0ff8a6420e16de6c773b951af56122c36631.

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>⛔ Files ignored due to path filters (1)</strong></summary>
<dl>
<dd>

* `package-lock.json` is excluded by `!**/package-lock.json`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing (9)</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `plugins/copilot/scripts/stop-review-gate-hook.mjs`
* `tests/runtime.test.mjs`

<hr>

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 7 remain after this review.

<hr>

</dd>
</dl>
</details>

---



<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

## Walkthrough

This release adds `/copilot:setup` guidance to matching login failures. Failed task JSON includes `failureMessage`, and the review gate uses that field to report the failure reason.

### Changes

**Login failure reporting**

|Layer / File(s)|Summary|
|:---|:---|
|**Create and expose login failure details** <br> `plugins/copilot/scripts/lib/copilot.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime.test.mjs`|Matching authentication errors now include `/copilot:setup`. Native review output and failed task JSON use the combined failure text. Successful task JSON sets `failureMessage` to `null`. Runtime tests check task and review output.|
|**Read failure details in the review gate** <br> `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `tests/runtime.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|For nonzero task exits, the review gate prefers JSON `failureMessage` over stderr and stdout. Tests and documentation cover failure reporting, and version metadata is updated to 1.0.9.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal

**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"66ae0ff8a6420e16de6c773b951af56122c36631" -->
**Change:** Bug fix
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  participant ReviewGate as stop-review-gate-hook.mjs
  participant Companion as copilot-companion.mjs
  participant TaskJSON as task JSON
  ReviewGate->>Companion: Run task with JSON output
  Companion-->>ReviewGate: Return task JSON in stdout
  ReviewGate->>TaskJSON: Read failureMessage
  TaskJSON-->>ReviewGate: Return failure reason
```

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `66ae0`
<!-- final_review_risk_coverage:{"sourceCommitId":"66ae0ff8a6420e16de6c773b951af56122c36631","coveredCommitId":"66ae0ff8a6420e16de6c773b951af56122c36631","kind":"reviewed"} -->

Matching login failures include setup guidance in task output, and the review gate reads that failure reason. No actionable regression is established in the reviewed changes; merge is reasonable with normal checks.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks</strong> · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> 1</summary>
<dl>
<dd>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks (1 warning)</strong>

|     Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                         |
| :---------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 28.57% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 7 functions across 4 files. (5 skipped: 5… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks (4 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: naming `/copilot:setup` when a Copilot run fails because the user is not logged in.                                                            |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#45` is directly linked and remains open. The reviewed whole-PR summary shows the existing `NOT_LOGGED_IN_PATTERN` path now appends `/copilot:setup` while retaining Copilot's error, without an ex… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changed files support issue `#45`. Runtime changes implement login-failure hints and failure reporting. Tests cover the required behavior. README, changelog, and version updates document and release… |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 28.57% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 7 functions across 4 files. (5 skipped: 5 unsupported.)

</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

- [ ] <!-- {"checkboxId":"585bb3f6-faf5-4dbf-96d2-74e382adf19a"} --> Fix all pre-merge checks with AI
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>✨ Finishing Touches 💡 1</strong></summary>
<dl>
<dd>

<!-- finishing_touch_suggestion:docstrings -->
<details open>
<summary><strong>📝 Generate docstrings 💡</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId":"3e1879ae-f29b-4d0d-8e06-d12b7ba33d98"} --> Commit to this branch
- [ ] <!-- {"checkboxId":"7962f53c-55bc-4827-bfbf-6a18da830691"} --> Create a new PR

<hr>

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

<hr>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 13912 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `66ae0ff8a6420e16de6c773b951af56122c36631`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T20:18:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/47#pullrequestreview-5495558965

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The implementation satisfies the linked requirements with consistent error propagation and comprehensive regression coverage.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Adds actionable `/copilot:setup` guidance when runs fail due to missing authentication and improves review-gate failure reporting.

**Changes:**
- Appends setup guidance to authentication failures across tasks and reviews.
- Adds structured `failureMessage` output for tasks and consumes it in the review gate.
- Adds regression tests and releases version 1.0.9.

| File | Description |
| ---- | ----------- |
| `tests/​runtime.test.mjs` | Tests task, review, JSON, background, and gate failures. |
| `README.md` | Documents behavior differences from upstream. |
| `plugins/​copilot/​scripts/​stop-review-gate-hook.mjs` | Reads structured task failure reasons. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Adds the setup hint to authentication errors. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Exposes consistent structured failure messages. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.9 fixes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version. |
| `package.json` | Bumps the package version. |
| `package-lock.json` | Synchronizes the package version. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
