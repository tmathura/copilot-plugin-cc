---
kind: "pull"
number: 42
title: "[#34] Get a verdict when a Copilot review ends without valid JSON"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T19:02:19Z"
updated_at: "2026-10-12T19:06:38Z"
closed_at: "2026-10-12T19:06:26Z"
merged_at: "2026-10-12T19:06:26Z"
merge_commit: "c2552e6d91016204d4927add83d1b665ca63456f"
head: "bugfix/34-verdict-without-valid-json"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/42"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,51]
version_set: "1.0.6"
release_runs: []
---

# PR #42: [#34] Get a verdict when a Copilot review ends without valid JSON

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T19:02:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/42

## Problem

`/copilot:adversarial-review` sometimes ended with "Copilot did not return valid structured JSON" and no verdict. The plugin only asked for JSON in the prompt ("Return only valid JSON matching the provided schema."). Copilot sometimes called a tool to return it (`json`, `_`, `bash`), and the read-only guard stopped the run. Sometimes Copilot's last turn had no message, and the plugin showed an earlier message, such as "Need to check what setup prints.", as the answer. The examples collected on 2026-10-12 and the chosen fix are in the issue comment. See #34.

## Change

- `prompts/adversarial-review.md`: asks for the answer as plain text in the final message, as only valid JSON that matches the schema in `<output_schema>`, and says not to call a tool for it or end without that message. With the original wording, 4 of 7 runs on 2026-10-12 had no verdict. With this instruction, 9 of 9 gave a verdict.
- `scripts/lib/copilot.mjs`: the adapter also returns `lastTurnMessage`, the message of Copilot's last turn. A turn is one model call.
- `copilot-companion.mjs`: the adversarial review parses only `lastTurnMessage`. If a successful run's last turn has no answer, the review fails with "Copilot ended its last turn without an answer, so the review has no verdict. Run the review again." That message also appears when Copilot wrote warnings to stderr. `payload.copilot.stdout` holds the same last-turn answer. A failed run still reports its own error. A `json` tool call is still stopped with the existing error: `Copilot started the tool "json", which a read-only run does not allow.`
- `/copilot:review`, tasks and the review gate are unchanged. In 28 real job logs, every JSON answer was in Copilot's last turn.
- README "Differences from the Codex plugin" (correctness) and `docs/architecture.md` describe the change.
- Patch release 1.0.6 (a fix; no command, flag or output shape changes), with its `CHANGELOG.md` entry.

## Testing

- New fake CLI mode `no-final-message`: a message, then a last turn with only reasoning and a stderr warning. Also `FAKE_COPILOT_TOOL` for `forbidden-tool`, and `FAKE_COPILOT_EARLIER` for a first-turn message.
- New tests in `tests/runtime.test.mjs`:
  - the prompt wording;
  - a last turn with no answer (also after an earlier approval JSON) gives the clear error, with no earlier message shown;
  - JSON in the last turn after an earlier message still passes;
  - a failed run with an empty last turn reports its failure;
  - a `json` tool call is stopped with the clear error.
- `npm test` (235 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 7 findings. 3 confirmed and fixed: stderr no longer replaces the clear message, `copilot.stdout` holds the last-turn answer, and the header notice is rewrapped. 4 rejected:

- JSON followed by an empty turn would fail: no such run in 28 real job logs.
- Apply the rule to `/copilot:review`, tasks and the gate: outside this ticket, with no evidence of the problem there.
- Update the spec contract: the spec folder is history. `docs/architecture.md` was updated.
- A test for JSON followed by an empty turn: same reason as the first.

Codex and Copilot: 3 rounds.

- Round 1: Codex approved. Copilot found 2: a stream without turn events (rejected, because it falls back to the old behaviour and every real run has turn events), and a failed run with an empty last turn untested (test added).
- Round 2: Codex approved. Copilot's earlier-message pass test was added.
- Round 3: both approve.

PR review: 1 round. Copilot recommends approval with no findings; CodeRabbit has no findings (Minimal merge risk).

Closes #34

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T19:02:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/42#issuecomment-6130738330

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
- **Run ID**: `a5f7727b-6b67-4bb5-9194-f01913601655`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 839df3a6db1cfbe7a54e1cb054cc3146deceb725 and 37f57bd0fbad5ff2e26591e443777b62abf05eb8.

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
<summary><strong>📒 Files selected for processing (11)</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/prompts/adversarial-review.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `tests/fake-copilot-fixture.mjs`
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

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

## Walkthrough

The adversarial review prompt requests plain-text JSON without a tool call. The companion now uses Copilot’s last-turn message as its answer and reports an error when a successful run has no answer. Tests cover these cases and forbidden tool calls. Plugin and package versions are updated to 1.0.6.

### Changes

**Adversarial review output**

|Layer / File(s)|Summary|
|:---|:---|
|**Specify and capture the final-turn answer** <br> `plugins/copilot/prompts/adversarial-review.md`, `plugins/copilot/scripts/lib/copilot.mjs`|The prompt requires plain-text JSON in the final response and prohibits returning it through a tool. Turn capture tracks the latest nonempty assistant message for each turn and adds `lastTurnMessage` to the run result.|
|**Use and validate the final-turn answer** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/fake-copilot-fixture.mjs`, `tests/runtime.test.mjs`, `README.md`, `docs/architecture.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|The companion parses and emits the last-turn message. A successful run without a last-turn answer returns a no-verdict error; a failed run retains its run failure message. Tests cover missing and present answers, failed runs, and forbidden tool calls. Documentation describes the behavior, and version metadata is updated to 1.0.6.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low



**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"37f57bd0fbad5ff2e26591e443777b62abf05eb8" -->
**Change:** Bug fix · **Severity of issue fixed:** Low
<!-- change_assessment_end -->



</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `37f57`
<!-- final_review_risk_coverage:{"sourceCommitId":"37f57bd0fbad5ff2e26591e443777b62abf05eb8","coveredCommitId":"37f57bd0fbad5ff2e26591e443777b62abf05eb8","kind":"reviewed"} -->

No actionable issue remains identified for this change. Merge after the normal checks.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v1.svg" width="14" height="17" align="middle" alt="Passed" title="Passed"></picture></sup> 4 | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v1.svg" width="14" height="17" align="middle" alt="Failed" title="Failed"></picture></sup> 1</strong></summary>
<dl>
<dd>

**❌ Failed checks (1 warning)**

|     Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                         |
| :---------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 60.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 5 functions across 4 files. (7 skipped: 7… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong>✅ Passed checks (4 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#34` is directly linked and open. The PR changes the adversarial-review prompt to require plain-text JSON in the final message and no tool call. The adapter captures `lastTurnMessage`, and the co… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changed files support issue `#34`. Prompt, adapter, companion, fixture, and runtime test changes implement or test the adversarial-review behavior. README, architecture documentation, changelog, and… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly summarizes the main change: handling Copilot reviews that end without valid JSON by providing a verdict or clear error.                                                                 |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 60.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 5 functions across 4 files. (7 skipped: 7 unsupported.)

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


<!-- [left out: 16036 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `37f57bd0fbad5ff2e26591e443777b62abf05eb8`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T19:04:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/42#pullrequestreview-5494944850

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The implementation satisfies the issue requirements with focused failure-path coverage and consistent documentation and version updates.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Ensures adversarial reviews use only Copilot’s final-turn JSON and report a clear error when no verdict is returned.

**Changes:**
- Tracks and parses the last turn’s message.
- Strengthens prompt instructions and adds regression tests.
- Updates documentation and releases version 1.0.6.

| File | Description |
| ---- | ----------- |
| `tests/​runtime.test.mjs` | Adds end-to-end regression coverage. |
| `tests/​fake-copilot-fixture.mjs` | Simulates missing final messages and tool calls. |
| `README.md` | Documents the Copilot-specific behavior. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Captures the last-turn message. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Parses only the last-turn answer. |
| `plugins/​copilot/​prompts/​adversarial-review.md` | Requires final-message JSON without tools. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.6 fixes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version. |
| `package.json` | Bumps the package version. |
| `package-lock.json` | Synchronizes the package version. |
| `docs/​architecture.md` | Documents final-turn parsing. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
