---
kind: "pull"
number: 46
title: "[#22] Show the /copilot:setup step when rescue cannot run Copilot"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T19:52:40Z"
updated_at: "2026-10-12T19:56:50Z"
closed_at: "2026-10-12T19:56:47Z"
merged_at: "2026-10-12T19:56:47Z"
merge_commit: "861853c359ca3bcb44fcefd0d98b363aa823195d"
head: "bugfix/22-rescue-setup-step"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/46"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,50]
version_set: "1.0.8"
release_runs: []
---

# PR #46: [#22] Show the /copilot:setup step when rescue cannot run Copilot

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T19:52:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/46

## Problem

`/copilot:rescue` gave an empty answer when Copilot was missing, too old or not logged in. `commands/rescue.md` told Claude to send the user to `/copilot:setup` "if the helper reports that Copilot is missing or unauthenticated", but `task-resume-candidate` never checks the CLI, so that rule could never fire. The `copilot-rescue` agent and the `copilot-cli-runtime` skill said "If the Bash call fails or Copilot cannot be invoked, return nothing". So the companion's error was dropped, even though it already said "…then rerun `/copilot:setup`". Upstream (`db52e28`) has the same flaw. See #22.

## Change

Decision (recorded in the issue comment, because the port spec is history): the subagent returns the companion's output when `task` fails. The rejected option was that the helper reports readiness. That option would cost a version check on every rescue, and it would miss `--resume`/`--fresh` and a subagent that Claude starts on its own.

- `agents/copilot-rescue.md` and `skills/copilot-cli-runtime/SKILL.md`: "If the Bash call fails, return its output exactly as-is, with nothing added. When Copilot is missing or too old, that output names `/copilot:setup` as the next step." The Bash tool merges stdout and stderr on a failure, so the rule does not pick a stream.
- `commands/rescue.md`: the helper rule that could never fire is replaced. The new rule returns the companion's error verbatim, and says that a background run that fails later shows as failed in `/copilot:status`, with the reason in `/copilot:result`.
- README "Differences from the Codex plugin" (correctness). Patch release 1.0.8 (a fix; no command, flag or output shape changes), with its `CHANGELOG.md` entry.
- A `/copilot:setup` hint for a missing login needs a change in the companion, outside this ticket's files. It is #45.

## Testing

- `tests/commands.test.mjs` checks the new rules in the three files, and that "return nothing" and the old helper rule are gone.
- New tests in `tests/runtime.test.mjs`:
  - `task` with a missing CLI (empty PATH) or an old CLI, in the foreground and the background, fails with an error that names `/copilot:setup`, and Copilot never runs;
  - without a login, a foreground task prints Copilot's login steps;
  - without a login, a background task starts, then fails, and `/copilot:result` shows the login steps.
- `npm test` (241 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 9 findings. 5 confirmed and fixed: no double output, no login claim for background runs, an empty PATH in the test, a login test, and the docs wording. 1 confirmed and moved to #45 (a login hint in the companion). 3 rejected:

- The result-handling skill's `/copilot:setup` rule agrees with the error.
- The general "return stdout" lines sit right above the explicit failure exception.
- Agent and skill carry the same rules, as upstream's do.

Codex and Copilot: 5 rounds. Codex approved every round. Copilot:

- Round 1: stdout and stderr split. Rejected: a run's reason is appended to stdout, and this is tested.
- Round 2: the Bash tool merges the streams. Confirmed; the rule no longer picks a stream.
- Round 3: background runs. The rule and a test were fixed; the `--resume-last` path was rejected.
- Round 4: the background `/copilot:result` was untested. A test was added.
- Round 5: both approve.

PR review: 1 round. Copilot recommends approval with no findings; CodeRabbit has no findings (Minimal merge risk).

Closes #22

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T19:52:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/46#issuecomment-6131537699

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
- **Run ID**: `b8759a8a-7f6d-41ca-8323-216f83f5c352`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 1e29b929be29682e3d836a9a4ed8cb57eb007735 and 9b20642f5355092f111a5b15f881b78e3679c2c2.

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
<summary><strong>📒 Files selected for processing (10)</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/agents/copilot-rescue.md`
* `plugins/copilot/commands/rescue.md`
* `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`
* `tests/commands.test.mjs`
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

The rescue instructions now return Copilot task failure output instead of suppressing it. Tests cover missing, outdated, and unauthenticated CLI cases. Documentation and version metadata are updated for release 1.0.8.

### Changes

**Rescue error reporting**

|Layer / File(s)|Summary|
|:---|:---|
|**Rescue error forwarding and release updates** <br> `plugins/copilot/agents/copilot-rescue.md`, `plugins/copilot/commands/rescue.md`, `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`, `tests/commands.test.mjs`, `tests/runtime.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The rescue agent and runtime skill return Bash failure output unchanged. The rescue command returns companion errors and foreground failures verbatim. Tests cover missing or outdated CLI errors and unauthenticated foreground and background tasks. The README and changelog describe the behavior, and the package and plugin versions change to 1.0.8.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"9b20642f5355092f111a5b15f881b78e3679c2c2" -->
**Change:** Bug fix · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `9b206`
<!-- final_review_risk_coverage:{"sourceCommitId":"9b20642f5355092f111a5b15f881b78e3679c2c2","coveredCommitId":"9b20642f5355092f111a5b15f881b78e3679c2c2","kind":"reviewed"} -->

The reported test failure is not present. No identified issue blocks merging after normal checks.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks</strong> · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 3 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> 2</summary>
<dl>
<dd>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks (2 warnings)</strong>

|      Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                                                                                                                                         |
| :----------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linked Issues check | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | The implementation meets the behavior and test requirements in `#22`. The rescue agent, runtime skill, and command now preserve failure output, and runtime tests cover missing, old, and unauthenticated … | Add a new spec or a dated entry in the required spec folder that records the selected failure-output approach and its rationale. Then verify the related tests and validation commands still pass. |
|  Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 0.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 1 functions across 2 files. (8 skipped: 8 … | Write docstrings for the functions missing them to satisfy the coverage threshold.                                                                                                                 |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks (3 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly describes the main change: showing the `/copilot:setup` next step when rescue cannot run Copilot. It is concise and specific.                                                           |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changed files support `#22`. The command, agent, skill, runtime tests, command-rule tests, README note, changelog entry, and version updates document, implement, test, or release the rescue behavior… |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

The implementation meets the behavior and test requirements in `#22`. The rescue agent, runtime skill, and command now preserve failure output, and runtime tests cover missing, old, and unauthenticated CLI cases in foreground and background runs. The README update also addresses the required correctness note. However, `#22` requires the decision to be recorded in the spec folder. The PR states that the decision was recorded only in an issue comment, and the changed-file summary contains no spec-folder entry.

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 0.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 1 functions across 2 files. (8 skipped: 8 unsupported.)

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


<!-- [left out: 14576 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `9b20642f5355092f111a5b15f881b78e3679c2c2`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T19:54:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/46#pullrequestreview-5495372994

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The rescue contracts, documentation, tests, and release metadata are consistent and cover the reported failure paths.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes `/copilot:rescue` so immediate Copilot failures are shown instead of discarded.

**Changes:**
- Returns companion errors verbatim and documents background failure retrieval.
- Adds missing, outdated, and unauthenticated CLI coverage.
- Releases the fix as version 1.0.8.

| File | Description |
| ---- | ----------- |
| `tests/​runtime.test.mjs` | Tests failure output and background results. |
| `tests/​commands.test.mjs` | Verifies updated rescue rules. |
| `README.md` | Documents the upstream behavior difference. |
| `plugins/​copilot/​skills/​copilot-cli-runtime/​SKILL.md` | Preserves failed command output. |
| `plugins/​copilot/​commands/​rescue.md` | Routes errors verbatim. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.8 fix. |
| `plugins/​copilot/​agents/​copilot-rescue.md` | Returns Bash failure output. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps plugin version. |
| `package.json` | Bumps package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
