---
kind: "pull"
number: 39
title: "[#28] Keep the leading status column in the review context"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T18:13:48Z"
updated_at: "2026-10-12T18:21:43Z"
closed_at: "2026-10-12T18:21:40Z"
merged_at: "2026-10-12T18:21:40Z"
merge_commit: "9bd07f0f16c67ed169dc43b029acebc746424633"
head: "bugfix/28-keep-status-leading-column"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/39"
headings: ["Problem","Change","Testing","Review rounds","Summary by CodeRabbit"]
body_text: true
body_lines: [10,59]
version_set: "1.0.4"
release_runs: []
---

# PR #39: [#28] Keep the leading status column in the review context

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T18:13:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/39

## Problem

`collectWorkingTreeContext` in `plugins/copilot/scripts/lib/git.mjs` trimmed the `git status --short` output, and `formatSection` trimmed it again. When the first line was an unstaged change (` M a.js`), its leading space went away, so Copilot read `M a.js` as staged. This happened in the inline and the lightweight context. The same trim also cut a no-break space at the end of the last file name. The code comes from upstream codex-plugin-cc. See #28.

#29 asked the owner to choose how file names with hidden Unicode characters reach the review prompt. The owner chose option 1: keep `core.quotePath=false` and record the risk.

## Change

- The Git Status body goes into `formatSection` as git prints it.
- `formatSection` removes only trailing new lines, and still prints `(none)` for an empty or blank body. The other bodies are built as before (the stat and log bodies are still trimmed where they are made), so only white space at the end of a section's last line now stays. One place still cuts it: in a large branch review, `withReviewPatches` trims the content, so the last changed file name loses it (#40, named in the README).
- README "Differences from the Codex plugin": a new entry for this change (correctness), and the #29 note on the existing non-ASCII entry. That note says hidden Unicode characters in a file name (for example U+202E) reach the review as they are, and that this risk is accepted.
- Patch release 1.0.4 (a fix in the review prompt; no command, flag or output shape changes), with its `CHANGELOG.md` entry.

## Testing

- New tests in `tests/git.test.mjs`:
  - an unstaged first line keeps ` M a.js` in Git Status, in the inline and the lightweight context, and an empty section still shows `(none)`;
  - an untracked name ending in U+00A0 keeps it in Git Status and Changed Files.
- `npm test` (227 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 7 findings. Confirmed and fixed: keep trailing white space (no-break space in a name, a patch line); pass the status in untrimmed; add a test. Rejected:

- The diff stat's first line also loses its leading space: the issue says not to change the other sections.
- The #29 note is unrelated: the owner asked for it in this PR.

Codex and Copilot: 2 rounds. Round 1: Codex approved. Copilot gave 2 findings, both rejected:

- The test file name fails on Windows: the name ends in U+00A0, not an ASCII space, and the test passes on Windows.
- Other sections now keep a leading space: their bodies are still trimmed at their call sites.

Round 2: Copilot approves.
PR review round 1: Copilot found that `withReviewPatches` (`copilot-companion.mjs`) still calls `trimEnd()` on the content, so the last file name of a large branch review loses a trailing no-break space. Confirmed. The fix is outside this ticket's files, so it is left for #40, and the README names the exception. CodeRabbit's "Docstring Coverage" warning was rejected, because the repo asks for comments that say why. Codex and Copilot approved the doc fix.

Closes #28
Closes #29


<!-- This is an auto-generated comment: release notes by coderabbit.ai -->

## Summary by CodeRabbit

* **Bug Fixes**
  * Review status preserves Git’s leading status column, so unstaged changes are not displayed as staged.
  * Trailing whitespace in filenames and review output is preserved in most cases, including non-breaking spaces. A trailing space on the final changed filename in a large branch review may still be lost.
* **Documentation**
  * Clarified how reviews display untracked filenames containing non-ASCII characters, tabs, or newlines, and noted that hidden Unicode characters may be misleading.

<!-- end of auto-generated comment: release notes by coderabbit.ai -->

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T18:14:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#issuecomment-6129968224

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
- **Run ID**: `07607be0-4b5d-43b9-a4f6-ea6719f0c3f7`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 4bfaec7bdcce6f8b64dbbbbcc65b87c2d574befe and a6e67a0dac5c381c07218e9c78002ba43ad3b442.

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing (2)</strong></summary>
<dl>
<dd>

* `README.md`
* `plugins/copilot/CHANGELOG.md`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>🚧 Files skipped from review as they are similar to previous changes (2)</strong></summary>
<dl>
<dd>

* plugins/copilot/CHANGELOG.md
* README.md

<hr>

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 5 remain after this review.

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

Review context formatting now preserves leading and trailing whitespace. Tests cover Git status columns and filenames ending in a non-breaking space. Documentation describes untracked filenames and hidden Unicode characters. Package and plugin metadata now use version 1.0.4.

### Changes

**Copilot review context formatting**

|Layer / File(s)|Summary|
|:---|:---|
|**Preserve whitespace in review context** <br> `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|`formatSection` removes trailing newlines without trimming other whitespace, and status output is no longer trimmed. Tests cover status-column spacing and a filename ending in a non-breaking space. The README describes handling of untracked filenames and hidden Unicode characters, and documents whitespace preservation. The changelog and package and plugin metadata record version 1.0.4.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal



**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"a6e67a0dac5c381c07218e9c78002ba43ad3b442" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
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
**Merge Risk:** **⚪ Minimal** · up to `a6e67`
<!-- final_review_risk_coverage:{"sourceCommitId":"a6e67a0dac5c381c07218e9c78002ba43ad3b442","coveredCommitId":"a6e67a0dac5c381c07218e9c78002ba43ad3b442","kind":"reviewed"} -->

The change keeps the leading status column in the review context, so unstaged changes no longer look staged. It also documents how filenames are shown and bumps the release to 1.0.4. No actionable merge-blocking risk is visible.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v1.svg" width="14" height="17" align="middle" alt="Passed" title="Passed"></picture></sup> 4 | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v1.svg" width="14" height="17" align="middle" alt="Failed" title="Failed"></picture></sup> 1</strong></summary>
<dl>
<dd>

### ❌ Failed checks (1 warning)

|     Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                         |
| :---------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 25.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (2 skipped: 2… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong>✅ Passed checks (4 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The PR meets the coding requirements in [`#28`] and [`#29`]. Git Status now reaches `formatSection` without trimming. `formatSection` removes only trailing newlines and preserves `(none)` for empty or bla… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within [`#28`] and [`#29`]. The implementation fixes Git Status whitespace handling. The tests verify the required behavior. The README, changelog, and version updates document the fix an… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: preserving the leading status column in the review context.                                                                                    |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 25.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 2 files. (2 skipped: 2 unsupported.)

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
<summary><strong>✨ Finishing Touches</strong></summary>
<dl>
<dd>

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


<!-- [left out: 14780 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-12T18:18:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#issuecomment-6130041016

About the CodeRabbit pre-merge check "Docstring Coverage" (25%): rejected. The repo's code rules (`docs/conventions.md`, "Comments") ask for a comment only where it says why the code is the way it is, as upstream codex-plugin-cc does. `formatSection` has such a comment.

***

**Review (COMMENTED, on commit `4bfaec7bdcce6f8b64dbbbbcc65b87c2d574befe`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T18:16:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#pullrequestreview-5494496669

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

Lightweight branch review assembly still strips a trailing no-break space from the final filename.

<details open>
<summary><strong>1 open finding</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Avoid trimEnd truncating filenames ending with non-breaking spaces](https://github.com/tmathura/copilot-plugin-cc/pull/39#discussion_r4251062176) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes review-context whitespace handling so Git status columns and trailing filename whitespace remain accurate.

**Changes:**
- Preserves status/diff whitespace and adds regression tests.
- Documents Unicode filename risk.
- Releases version 1.0.4.

| File | Description |
| ---- | ----------- |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Preserves section whitespace. |
| `tests/​git.test.mjs` | Adds whitespace regressions. |
| `README.md` | Documents behavior and risk. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps plugin version. |
| `package.json` | Bumps package version. |
| `package-lock.json` | Synchronizes lockfile version. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>

***

**Review (COMMENTED, on commit `a6e67a0dac5c381c07218e9c78002ba43ad3b442`)** by `tmathura`, 2026-10-12T18:18:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#pullrequestreview-5494518524

_(empty)_

***

**Review (COMMENTED, on commit `a6e67a0dac5c381c07218e9c78002ba43ad3b442`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T18:19:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#pullrequestreview-5494529882

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The implementation satisfies the stated requirements with targeted coverage, synchronized versions, and the remaining large-branch exception clearly scoped to #40.

**0 open findings**

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Avoid trimEnd truncating filenames ending with non-breaking spaces](https://github.com/tmathura/copilot-plugin-cc/pull/39#discussion_r4251062176)
</details>

🧠 **Review effort:** Balanced

***

**Review thread on `plugins/copilot/scripts/lib/git.mjs` line 225 (resolved)** by `copilot-pull-request-reviewer`, 2026-10-12T18:16:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#discussion_r4251062176

This preservation is undone in lightweight branch reviews. `collectBranchContext` puts `Changed Files` last, then `withReviewPatches` calls `context.content.trimEnd()` (`copilot-companion.mjs:318`) before appending the patch list; `trimEnd()` removes U+00A0, so a final filename ending in a no-break space still reaches Copilot truncated. Strip only trailing newlines at that handoff and cover the final `reviewInput`, not only `collectReviewContext` output.

***

**Reply in the thread** by `tmathura`, 2026-10-12T18:18:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/39#discussion_r4251082403

Confirmed, thanks. The `trimEnd()` is in `withReviewPatches` (`copilot-companion.mjs`), outside this ticket's files, so the fix and its end-to-end test are left for #40. In a6e67a0 the README entry names this exception with #40, and the CHANGELOG no longer claims that every section keeps the white space.
