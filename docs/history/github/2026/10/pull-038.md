---
kind: "pull"
number: 38
title: "[#17] Keep equals signs in long option values"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T17:58:22Z"
updated_at: "2026-10-12T18:03:11Z"
closed_at: "2026-10-12T18:03:06Z"
merged_at: "2026-10-12T18:03:06Z"
merge_commit: "19fbe3fdfd156943e0c01f686d7cb8bb237b0b26"
head: "bugfix/17-keep-equals-option-values"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/38"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,32]
version_set: "1.0.3"
release_runs: []
---

# PR #38: [#17] Keep equals signs in long option values

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T17:58:22Z, https://github.com/tmathura/copilot-plugin-cc/pull/38

## Problem

`parseArgs` in `plugins/copilot/scripts/lib/args.mjs` split a long option with `token.slice(2).split("=", 2)`. A split with a limit drops the rest, so `--option=a=b` gave `a`, and `--base=refs/x=y` gave `refs/x`, with no error. The bug comes from upstream codex-plugin-cc (`db52e28`). See #17.

## Change

- A long option is split at the first `=` only; the rest of the token is the value. `--option=` still gives an empty string, as before.
- Nothing else in `parseArgs` or `splitRawArgumentString` changed.
- `args.mjs` gets the upstream change notice, and the README section "Differences from the Codex plugin" lists the change (correctness).
- Patch release 1.0.3 (a fix; no command, flag or output shape changes), with its `CHANGELOG.md` entry.

## Testing

- New `tests/args.test.mjs`: `--option=a=b`, a value with several `=`, `--option=`, and the existing behaviour of `--flag`, `--flag=false`, `--flag=true`, `--option value`, `-x value`, `--`, an unknown long option, and a missing value.
- `npm test` (225 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 5 findings, all rejected. `--option=` giving `""` is what the issue asks. `--wait=0` counting as true, and `-C=dir`, are older upstream behaviour that the issue says not to change. The fake CLI's `split("=")` only reads tool names, which never contain `=`. The merged port spec is history.
Codex and Copilot: 1 round, both approve.
PR review: 1 round. Copilot recommends approval with no findings; CodeRabbit has no findings (Minimal merge risk).

Closes #17

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T17:58:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/38#issuecomment-6129729154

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
- **Run ID**: `246cb979-9757-4339-b683-5691c73f5b3a`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between a1db4229f4824811cba8f7b0d8a9fd8439917d0b and 33c126959071ac9341640c6c2a094e516e100619.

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
<summary><strong>📒 Files selected for processing (7)</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/args.mjs`
* `tests/args.test.mjs`

<hr>

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 6 remain after this review.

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

The Copilot argument parser now splits inline long-option arguments at the first `=` and retains the remainder, including further `=` characters. Tests cover empty and multi-`=` values and existing option forms. Documentation and changelog describe the difference, and package and plugin versions move from 1.0.2 to 1.0.3.

### Changes

**Inline option value parsing**

|Layer / File(s)|Summary|
|:---|:---|
|**Parsing behavior and release updates** <br> `plugins/copilot/scripts/lib/args.mjs`, `tests/args.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|Long-option parsing splits at the first `=` and preserves the rest of the inline value. Tests cover multiple and empty values, along with existing argument behavior. Documentation describes the Copilot-versus-Codex difference. Package and plugin metadata versions change to 1.0.3.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low



**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"33c126959071ac9341640c6c2a094e516e100619" -->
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
**Merge Risk:** **⚪ Minimal** · up to `33c12`
<!-- final_review_risk_coverage:{"sourceCommitId":"33c126959071ac9341640c6c2a094e516e100619","coveredCommitId":"33c126959071ac9341640c6c2a094e516e100619","kind":"reviewed"} -->

The parser preserves the intended inline option values, and the added tests are selected by the project’s test and CI commands. No actionable merge-blocking risk is established.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v1.svg" width="14" height="17" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

<details>
<summary><strong>✅ Passed checks (5 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#17` is directly linked and has coding requirements. The summary shows that `parseArgs` now splits long options at the first `=` and preserves later `=` characters. It retains an empty value for … |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#17`. The parser fix and tests implement the requested behavior. The README notice, upstream-change comment, changelog entry, and version updates document and release the … |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Docstring coverage is 100.00% which is sufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 1 functions across 2 files. (5 skipped: 5 … |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: preserving equals signs in long option values.                                                                                                 |

</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>✨ Finishing Touches</strong></summary>
<dl>
<dd>

<details open>
<summary><strong>📝 Generate docstrings</strong></summary>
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


<!-- [left out: 10572 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `33c126959071ac9341640c6c2a094e516e100619`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T18:00:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/38#pullrequestreview-5494358671

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused implementation satisfies the issue requirements with appropriate regression coverage and consistent version metadata.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes long-option parsing so values retain all `=` characters after the first separator.

**Changes:**
- Corrects inline long-option parsing and adds regression tests.
- Documents the upstream divergence.
- Bumps the patch version to 1.0.3.

| File | Description |
| ---- | ----------- |
| `plugins/​copilot/​scripts/​lib/​args.mjs` | Splits long options at the first `=`. |
| `tests/​args.test.mjs` | Tests corrected and existing argument behavior. |
| `README.md` | Documents the upstream difference. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix in 1.0.3. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
