---
kind: "pull"
number: 67
title: "[#66] Rename the cpcc-workflow skills to workflow-*"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-13T21:50:06Z"
updated_at: "2026-10-13T21:59:04Z"
closed_at: "2026-10-13T21:59:01Z"
merged_at: "2026-10-13T21:59:01Z"
merge_commit: "b24da6c466a78a76b2374f99f592979111ee6a23"
head: "feature/66-rename-workflow-skills"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/67"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,34]
version_set: null
release_runs: []
---

# PR #67: [#66] Rename the cpcc-workflow skills to workflow-*

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T21:50:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/67

## Problem
The ticket workflow skills moved into this repo in #57, but kept the `cpcc-workflow-` prefix. The prefix was only needed while the skills were global. Now it only makes each command longer, for example `/cpcc-workflow-start`.

## Change
- Renamed the 6 folders `.claude/skills/cpcc-workflow-*` to `.claude/skills/workflow-*` with `git mv`. `poll-reviews.mjs` is a pure rename.
- Changed every reference: the 5 `name:` fields, the calls between skills, the paths and globs in the skills and `REFERENCE.md`, `CLAUDE.md`, `docs/development.md`, and the script path in `tests/poll-reviews.test.mjs`.
- Scope widened by the owner (dated line in #66): the 6 headings `# cpcc workflow: ...` are now `# workflow: ...`. The `.gitignore` comment now says "the ticket workflow".
- `workflow-start` Resume step 4: the note in brackets now also covers worktrees made before the rename.

The branch, commit and PR formats and the skill behaviour do not change. Not a release: nothing under `plugins/copilot/` or `.claude-plugin/` changes.

## Testing
- `grep -rn "cpcc-workflow\|cpcc workflow" --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=worktrees .` prints nothing.
- Each `name:` field equals its folder name. Every `workflow-<x>` name in the repo text is one of the 6 folders.
- `npm test`: 255 pass, 13 skipped, 0 fail (the 6 poll-reviews tests load the script from its new path).
- `npm run check-version`: all versions match 1.0.12. `npm run build`: passes. `claude plugin validate .`: passes.
- CI runs the tests on Windows, macOS and Linux.

## Review rounds
Codex and Copilot, plan: 2 rounds, last result approve (both). Round 1 corrected the counts (5 `SKILL.md`, 6 headings), added the checks above, and changed the wording at `workflow-start` step 4. Rejected: Copilot: name `.gitignore` in the scope line: already in the plan. Copilot: keep the `CLAUDE.md` column aligned: already in the plan.
Codex and Copilot, code: 1 round, last result approve (both).
code-review: rejected 4. Memory files outside the repo still use the old names: not in this repo, updated after the merge (2 findings). Old branches get a rename/modify conflict: git follows the rename when it merges, and no other ticket branch exists. The Step 9 pull removes the old skill files during this run: a one-time switch-over, and no later step in this non-release run reads them.
PR review: 1 round, clean. Copilot: 0 findings, approval recommended. CodeRabbit: no actionable comments.

Closes #66

***

**Comment** by `coderabbitai[bot]`, 2026-10-13T21:50:22Z, https://github.com/tmathura/copilot-plugin-cc/pull/67#issuecomment-6155940078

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
- **Run ID**: `84a4d960-cdff-4742-b090-a1817000a85b`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between d5c9d86c93b1045cf1642b86e92873e31ac6dbac and e7cef4ab7274aa299abc0538b52aab006b821e51.

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 11</strong></summary>
<dl>
<dd>

* `.claude/skills/workflow-branch/SKILL.md`
* `.claude/skills/workflow-commit/SKILL.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/poll-reviews.mjs`
* `.claude/skills/workflow-pr/SKILL.md`
* `.claude/skills/workflow-start/SKILL.md`
* `.claude/skills/workflow-ticket/SKILL.md`
* `.gitignore`
* `CLAUDE.md`
* `docs/development.md`
* `tests/poll-reviews.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 8 remain after this review.

</dd>
</dl>
</details>





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

The workflow skills and their cross-references now use the `workflow-*` names instead of `cpcc-workflow-*`. Documentation, the `.gitignore` comment, and the review-polling test path use the updated names.

**Changes: Workflow Skill Rename**

|Layer / File(s)|Summary|
|:---|:---|
|**Rename skills and update references** <br> `.claude/skills/workflow-*/SKILL.md`, `.claude/skills/workflow-common/REFERENCE.md`, `.gitignore`, `CLAUDE.md`, `docs/development.md`, `tests/poll-reviews.test.mjs`|Skill names, headings, shared reference paths, and cross-skill references use the `workflow-*` naming. Repository documentation, the `.gitignore` comment, and the test script path use the updated names.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low



**Estimated code review effort:** 2 (Simple) | ~8 minutes

<!-- change_assessment_commit:"e7cef4ab7274aa299abc0538b52aab006b821e51" -->
**Change:** Refactor · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>e7cef</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `e7cef`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"e7cef4ab7274aa299abc0538b52aab006b821e51","coveredCommitId":"e7cef4ab7274aa299abc0538b52aab006b821e51","kind":"reviewed"} -->

The renamed workflow references are consistent in the supplied summaries, and the changed test targets an existing script. No actionable merge-blocking issue is established.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 5 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#66` requires six folder renames, matching `name:` fields, updated references, new skill resolution, unchanged workflow behavior and formats, the scoped heading and `.gitignore` updates, the spec… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The reported changes stay within issue `#66`. They rename the six skill folders, update skill names and references, update the scoped headings and `.gitignore` comment, and update the test script path. … |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 1… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the primary change: renaming the cpcc-workflow skills to workflow-* names.                                                                                      |

</dd>
</dl>
</details>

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


<!-- [left out: 14092 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `e7cef4ab7274aa299abc0538b52aab006b821e51`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-13T21:51:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/67#pullrequestreview-5510443711

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The rename is complete, internally consistent, and preserves existing behavior.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Renames repository-local ticket workflow skills from `cpcc-workflow-*` to shorter `workflow-*` commands.

**Changes:**
- Renames all six workflow skill directories and references.
- Updates documentation, headings, and invocation paths.
- Moves the unchanged review polling script and updates its test path.

| File | Description |
| ---- | ----------- |
| `.gitignore` | Updates workflow terminology. |
| `CLAUDE.md` | Updates skill directory documentation. |
| `docs/​development.md` | Documents renamed commands and paths. |
| `tests/​poll-reviews.test.mjs` | Uses the renamed script path. |
| `.claude/​skills/​workflow-branch/​SKILL.md` | Renames branch skill references. |
| `.claude/​skills/​workflow-commit/​SKILL.md` | Renames commit skill references. |
| `.claude/​skills/​workflow-pr/​SKILL.md` | Renames PR skill references. |
| `.claude/​skills/​workflow-start/​SKILL.md` | Renames workflow orchestration references. |
| `.claude/​skills/​workflow-ticket/​SKILL.md` | Renames ticket skill references. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates shared paths and command names. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Moves the polling script unchanged. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>
