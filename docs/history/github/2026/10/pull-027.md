---
kind: "pull"
number: 27
title: "[#16] Show non-ASCII file names unquoted in the review context"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-11T19:04:13Z"
updated_at: "2026-10-11T19:13:30Z"
closed_at: "2026-10-11T19:13:28Z"
merged_at: "2026-10-11T19:13:28Z"
merge_commit: "ef019ebf5614b6fe8cd7a1e6392796b806edfda5"
head: "bugfix/16-quoted-untracked-file-names"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/27"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,57]
version_set: "1.0.1"
release_runs: []
---

# PR #27: [#16] Show non-ASCII file names unquoted in the review context

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T19:04:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/27

## Problem

With git's default `core.quotePath`, a file name with non-ASCII letters comes back quoted and
escaped, for example `"caf\303\251.js"`. Untracked files were already read correctly (`ls-files -z`,
since #9), but the staged list, the unstaged list, the branch file list, `git status` and the patch
headers in the review context still showed the quoted form. Copilot saw one file under two names.

## Change

- `plugins/copilot/scripts/lib/git.mjs`: every git call now gets `-c core.quotePath=false`. Git then
  prints a non-ASCII name as it is, so the status, the file lists and the patches agree. Git still
  quotes a name with a tab, a newline, a quote or a backslash, so those names stay on one line.
- The untracked list keeps `ls-files -z`, so an untracked file with a tab or newline in its name is
  still read.
- The staged, unstaged and branch name lists no longer `trim()` the git output. An unquoted name can
  end with Unicode white space, such as U+00A0, and `trim()` removed it, so one file could count
  twice.
- This departs from the issue's suggested `-z` for the staged, unstaged and branch lists. `-z` would
  fix only those lists; `core.quotePath=false` fixes them and the status and patch headers in one
  place, and keeps names with control characters quoted on one line.
- README "Differences from the Codex plugin" and `CHANGELOG.md` updated.
- Release: patch 1.0.1. It is a fix; no command, flag or output shape changes.

Known limit: a name that is not valid UTF-8 now shows U+FFFD in the status and patch headers
instead of git's exact octal form. The untracked `-z` list already had this limit.

## Testing

- `npm test`: 230 tests, 217 pass, 13 skipped (platform skips), 0 fail.
- `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
- New tests in `tests/git.test.mjs`: staged and unstaged `café.js` and `café.js` + U+00A0 counted
  once by their real names, with the real name in the status and patch headers; branch file list;
  untracked `café.js` in the lightweight context; untracked name with a tab (skipped on Windows).
  The staged and branch tests fail without the fix, and with `trim()` put back.
- CI runs the tests on Ubuntu, macOS and Windows.

## Review rounds

Codex: 2 rounds, last result approve. Round 1 found the `trim()` problem (fixed).
Local code review rejected: repeated git calls for the branch list and `getWorkingTreeState` (same as
upstream); quote, backslash and tab names stay git-quoted in the tracked lists (by design); non-UTF-8
names (rare, same limit as `-z`); bidi characters shown raw (Copilot reads code points, and file
contents already carry them).
PR review: 1 round. Copilot: approval recommended, 0 findings. CodeRabbit: no actionable comments;
its docstring-coverage and linked-issue checks were answered in a PR comment (rejected, with
reasons).

Closes #16

***

**Comment** by `coderabbitai[bot]`, 2026-10-11T19:04:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/27#issuecomment-6112589646

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_start -->

No actionable comments were generated in the recent review. 🎉

<details>
<summary><strong>ℹ️ Recent review info</strong></summary>
<dl>
<dd>
<dl>
<dd>

<details>
<summary><strong>⚙️ Run configuration</strong></summary>
<dl>
<dd>
<dl>
<dd>

- **Configuration used**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `a1b6e471-767d-4b24-a3f5-d28629ae443b`

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between c7271ad61dc97d4231b8d5a6eaf571dc168b5331 and 7c6d2af8833b5a40ee03ff5c33925f1b7f5544cf.

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>⛔ Files ignored due to path filters (1)</strong></summary>
<dl>
<dd>
<dl>
<dd>

* `package-lock.json` is excluded by `!**/package-lock.json`

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing (7)</strong></summary>
<dl>
<dd>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/git.test.mjs`

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 8 remain after this review.

<hr>

</dd>
</dl>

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

Git path handling changed to display non-ASCII filenames without Git quoting and to preserve trailing whitespace when splitting path output. Tests, documentation, changelog entries, and package versions were updated for version 1.0.1.

### Changes

**Git filename handling**

|Layer / File(s)|Summary|
|:---|:---|
|**Git path output handling** <br> `plugins/copilot/scripts/lib/git.mjs`|Git path options now set `core.quotePath=false`. Working-tree and branch path output is split without trimming.|
|**Filename coverage and release updates** <br> `tests/git.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|Tests cover non-ASCII filenames, trailing no-break spaces, tab-containing names, and quoted filenames in branch changes. The README and changelog describe filename display. Package and plugin versions changed to 1.0.1.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal



**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"7c6d2af8833b5a40ee03ff5c33925f1b7f5544cf" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

<hr>

</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `7c6d2`
<!-- final_review_risk_coverage:{"sourceCommitId":"7c6d2af8833b5a40ee03ff5c33925f1b7f5544cf","coveredCommitId":"7c6d2af8833b5a40ee03ff5c33925f1b7f5544cf","kind":"reviewed"} -->

Non-ASCII filenames are covered in both review contexts, and the inspected path parsing preserves trailing Unicode whitespace without introducing empty entries. No concrete merge risk remains in the supplied scope.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v1.svg" width="14" height="17" align="middle" alt="Passed" title="Passed"></picture></sup> 3 | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v1.svg" width="14" height="17" align="middle" alt="Failed" title="Failed"></picture></sup> 1 | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-inconclusive-14-v1.svg" width="14" height="17" align="middle" alt="Inconclusive" title="Inconclusive"></picture></sup> 1</strong></summary>
<dl>
<dd>

### ❌ Failed checks (1 warning, 1 inconclusive)

|      Check name     |                                                   Status                                                   | Explanation                                                                                                                                                                                               | Resolution                                                                                                                                                |
| :----------------- | :--------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
|  Docstring Coverage |      ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg)      | Docstring coverage is 20.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 5 functions across 2 files. (5 skipped: 5… | Write docstrings for the functions missing them to satisfy the coverage threshold.                                                                        |
| Linked Issues check | ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg) | Issue `#16` requires untracked `café.js` content in both inline and lightweight context, consistent staged/unstaged naming, safe Git options on every call, the README correctness rationale, and passing … | Provide reviewable evidence that an untracked `café.js` is read in inline context and that every Git call retains the safe options required by issue `#16`. |

<details>
<summary><strong>✅ Passed checks (3 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The version updates, changelog entry, README update, and tests support the filename-handling fix for issue `#16`. The Git changes address status, file lists, and patch headers within the stated review-c… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: displaying non-ASCII file names without Git quoting in review context.                                                                         |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#16` requires untracked `café.js` content in both inline and lightweight context, consistent staged/unstaged naming, safe Git options on every call, the README correctness rationale, and passing validation. The summary supports `-z` parsing, non-trimming, the README update, and the reported validation results. It identifies an untracked `café.js` test for lightweight context, but it does not establish the required inline-context result or the exact safe options on every Git call.

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 20.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 5 functions across 2 files. (5 skipped: 5 unsupported.)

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
<dl>
<dd>

<!-- finishing_touch_suggestion:docstrings -->
<details open>
<summary><strong>📝 Generate docstrings 💡</strong></summary>
<dl>
<dd>
<dl>
<dd>
<dl>
<dd>

- [ ] <!-- {"checkboxId":"3e1879ae-f29b-4d0d-8e06-d12b7ba33d98"} --> Commit to this branch
- [ ] <!-- {"checkboxId":"7962f53c-55bc-4827-bfbf-6a18da830691"} --> Create a new PR

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>
<details open>
<summary><strong>🧪 Generate unit tests (beta)</strong></summary>
<dl>
<dd>
<dl>
<dd>

- [ ] <!-- {"checkboxId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Commit to this branch
- [ ] <!-- {"checkboxId": "f47ac10b-58cc-4372-a567-0e02b2c3d479", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Create a new PR

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

<hr>

</dd>
</dl>

<hr>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 12580 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-11T19:11:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/27#issuecomment-6112657626

Review round 1: what happened to the findings in the CodeRabbit summary (they have no threads).

- **Docstring coverage (warning): rejected.** `docs/conventions.md` says to write a comment only to say why the code is the way it is. Upstream codex-plugin-cc has no docstrings, and this repo keeps its style.
- **Linked issues check (inconclusive): rejected, the evidence is in the PR.**
  - Untracked `café.js` in the inline context: the existing test "collectReviewContext reads an untracked file whose name git would quote" (`naïve café.js`, `tests/git.test.mjs`).
  - In the lightweight context: the new test "... whose name git would quote in lightweight context".
  - Staged and unstaged named the same way and counted once: the new test "... lists a staged and unstaged file whose name git would quote once, by its real name".
  - Safe git options on every call: `safeGitArgs` in `plugins/copilot/scripts/lib/git.mjs` adds `SAFE_GIT_OPTIONS` and the new `-c core.quotePath=false` to every `git` and `gitChecked` call; `tests/git.test.mjs` "starts no fsmonitor hook or textconv program" and "leaves .git/index unchanged" still pass.
  - README rationale: the "Differences from the Codex plugin" bullet ends with "The reason is correctness."

Copilot: approval recommended, 0 findings.

***

**Review (COMMENTED, on commit `7c6d2af8833b5a40ee03ff5c33925f1b7f5544cf`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-11T19:06:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/27#pullrequestreview-5484537715

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The implementation is consistent across Git output paths, thoroughly tested, and version metadata is synchronized.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Ensures review contexts consistently display non-ASCII filenames while preserving safe handling of control characters.

**Changes:**
- Applies `core.quotePath=false` to Git operations and preserves trailing Unicode whitespace.
- Adds coverage for working-tree, branch, lightweight, and control-character paths.
- Updates documentation and releases version 1.0.1.

| File | Description |
| ---- | ----------- |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Normalizes Git path output. |
| `tests/​git.test.mjs` | Tests affected filename scenarios. |
| `README.md` | Documents filename handling. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps plugin version. |
| `package.json` | Bumps package version. |
| `package-lock.json` | Synchronizes lockfile version. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
