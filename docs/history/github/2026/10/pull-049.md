---
kind: "pull"
number: 49
title: "[#40] Keep a trailing no-break space on the last file of a branch review"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T22:03:04Z"
updated_at: "2026-10-12T22:07:48Z"
closed_at: "2026-10-12T22:07:45Z"
merged_at: "2026-10-12T22:07:45Z"
merge_commit: "e7a6b8060fb6cdfc2a09f9f43c8aa493eeb489aa"
head: "bugfix/40-keep-trailing-nbsp-branch"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/49"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,35]
version_set: "1.0.11"
release_runs: []
---

# PR #49: [#40] Keep a trailing no-break space on the last file of a branch review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T22:03:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/49

## Problem

For a large review, `withReviewPatches` in `plugins/copilot/scripts/copilot-companion.mjs` built the review input from `context.content.trimEnd()`. JavaScript's `trimEnd()` also removes U+00A0. In a large branch review the last section is "Changed Files". So when the last changed file's name ended in a no-break space, Copilot saw a different name. #28 (PR #39) fixed this in `formatSection` and named this case as an exception in the README. See #40.

## Change

- `withReviewPatches` removes only trailing new lines from the context, as `formatSection` does. All three callers (the review, the adversarial review and the review gate) get the fix.
- The README exception note from #28 is removed.
- Patch release 1.0.11 (a fix; no command, flag or output shape changes), with its `CHANGELOG.md` entry.

## Testing

- New test in `tests/runtime.test.mjs`: a large branch review whose last changed file is `z.txt` + U+00A0 has that name in the final review input, just before "## Patch Files". It fails on the old code.
- `npm test` (245 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 3 findings, all rejected:

- An untracked file's content and the diff stat's first line: outside this ticket.
- Rely on `formatSection`'s single trailing new line: the explicit form does not depend on it.

Codex and Copilot: 2 rounds. Codex approved. Copilot said the test file name used an ASCII space. Rejected: the name is the escape ` `, which the diff shows as a blank, and the test passes on Windows. Round 2: Copilot approves.
PR review: 1 round. Copilot recommends approval with no findings; CodeRabbit has no findings (Minimal merge risk).

Closes #40

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T22:03:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/49#issuecomment-6133442857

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
- **Run ID**: `ca621cb5-b291-48ee-98e7-7a7765023bd4`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 7b12f5378b5110029138bdf1991ecf35744c763e and 2f020132be8668362f7f4ffe05757a07870a043c.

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
* `plugins/copilot/scripts/copilot-companion.mjs`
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

The Copilot patch prompt now removes trailing newlines instead of all trailing whitespace. A regression test covers a large branch review with a final filename ending in a non-breaking space. The README, changelog, and version metadata are updated.

### Changes

**Large branch review filename handling**

|Layer / File(s)|Summary|
|:---|:---|
|**Preserve trailing filename whitespace** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The patch prompt removes trailing newline characters while preserving whitespace at the end of the final changed filename. A regression test checks a filename ending in a non-breaking space. The README, changelog, and version values are updated for release 1.0.11.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"2f020132be8668362f7f4ffe05757a07870a043c" -->
**Change:** Bug fix · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `2f020`
<!-- final_review_risk_coverage:{"sourceCommitId":"2f020132be8668362f7f4ffe05757a07870a043c","coveredCommitId":"2f020132be8668362f7f4ffe05757a07870a043c","kind":"reviewed"} -->

The change addresses the reported trailing-space issue and adds a regression test. No actionable merge-blocking risk is established.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks (5 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly describes the main change: preserving a trailing non-breaking space in the last filename during branch reviews.                                                                         |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#40` requires preserving a trailing U+00A0 in the final input for large branch reviews. `withReviewPatches` now removes only trailing newlines, and the regression test checks that a large branch … |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The reviewed changes are connected to issue `#40`. The runtime change and regression test implement the fix. The README update removes the obsolete exception. The changelog and version updates support t… |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Docstring coverage is 100.00% which is sufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 1 functions across 2 files. (5 skipped: 5 … |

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


<!-- [left out: 10076 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `2f020132be8668362f7f4ffe05757a07870a043c`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T22:04:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/49#pullrequestreview-5496438387

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused fix satisfies the issue requirements with appropriate regression coverage and synchronized release metadata.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes large branch reviews so trailing no-break spaces in filenames remain intact.

**Changes:**
- Removes only trailing newlines from review context.
- Adds regression coverage and updates documentation.
- Releases version 1.0.11.

| File | Description |
| ---- | ----------- |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Preserves trailing filename whitespace. |
| `tests/​runtime.test.mjs` | Adds regression coverage. |
| `README.md` | Removes the resolved exception. |
| `plugins/​copilot/​CHANGELOG.md` | Documents the fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps plugin version. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
| `package.json`, `package-lock.json` | Synchronize package versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
