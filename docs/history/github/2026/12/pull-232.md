---
kind: "pull"
number: 232
title: "[#205] Split workflow-manual into step files"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-22T23:39:53Z"
updated_at: "2026-12-22T23:51:01Z"
closed_at: "2026-12-22T23:50:56Z"
merged_at: "2026-12-22T23:50:56Z"
merge_commit: "9eb870ce445e95d3eff8ad84f01194211f605f52"
head: "feature/205-split-workflow-manual-step-files"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/232"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: null
release_runs: []
---

# PR #232: [#205] Split workflow-manual into step files

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T23:39:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/232

## Problem
`.claude/skills/workflow-manual/SKILL.md` was one file of 25,450 bytes with every step, from "Resume" to Step 9. A session read all of it at the start of each run, and again after each summary of the conversation, also the parts that it did not need at that point.

## Change
- Three long parts move to files next to `SKILL.md`: `resume.md` ("Resume"), `plan.md` (the Spec Kit and bug triage parts of Step 1) and `pr-and-merge.md` (Steps 8, 8b and 9). `SKILL.md` keeps a short stub for each, which says what the part holds and when to read it.
- The moved text is unchanged but for one pointer ("Input" is now "Input" in `SKILL.md`). No workflow rule changes.
- Size of `SKILL.md`: 25,450 bytes before, 13,345 bytes after. The four files together are 27,183 bytes.
- `REFERENCE.md` "Reading these files" has a row for each new file. `workflow-auto`, the headers of `EXPORT.md` and `RELEASE.md`, and `docs/development.md` name them.
- The after-compaction hook in `.claude/settings.json` names the moved file of the step that the session is on.
- A worktree from before the split has none of the new files. `SKILL.md` and the hook say to read the part in the `SKILL.md` of that worktree.

Not a release: no file under `plugins/copilot/` changes.

## Testing
- Run locally on Windows, all passed: `npm ci --include=dev`, `npm run build`, `npm run test:short`, `npm run check-version`, `claude plugin validate .`.
- A script compared the old `SKILL.md` with the four files, line by line. Only four old lines are gone, and each of them holds a changed pointer.
- The hook command was run with bash, and it printed the new text.
- `tests/shared-settings.test.mjs` checks the new hook text, and that each skill file that the hook names exists.
- CI passed on Windows, macOS and Linux for the head 499e03f.

Not checked: a real run of the workflow from the split files (a fresh start, a resume, a summary in the middle of Step 9).

## Plan comparison

Three plans were made: Claude, Codex and Copilot. Copilot's first two runs were stopped because it started the search tool `rg`, which the plugin does not allow in a read-only run (#215). A third run, told not to use that tool, gave a plan after the first review round of the merged plan had started.

- **Same in all three plans:** three new files next to `SKILL.md` (`resume.md`, `plan.md`, `pr-and-merge.md`); text moved verbatim with only broken pointers changed; rows in the `REFERENCE.md` table under the existing read-once rule; pointers in `workflow-auto`; one mapping from step to file in the after-compaction hook, with its test; `docs/development.md`.
- **Taken from Codex:** `EXPORT.md` also gets a pointer, because its step 11 uses the merge points of Step 9. The size "before" is measured on the file as it is now (25,450 bytes), not the older number in this issue.
- **From Copilot:** nothing new. Its simpler option (one file for all long parts) was dropped by its own plan, because a run would then load parts it does not need.
- **Dropped in the plan review:** a check in Resume point 4 that merges `origin/main` into a worktree with no `pr-and-merge.md`. It would be a new rule. A worktree from before the split still has the whole text in its own `SKILL.md`, so a pointer to that is enough.
- **Differences that need the owner's decision:** none.
- **Plan review:** 2 rounds. Round 2: Copilot approves. From Codex, applied: the pointer to `plan.md` in "Input" for an existing issue; a resume that starts after Step 8 reads `pr-and-merge.md` for the draft check; the hook also names the part of the step that sent the session to another step. Rejected: Codex: say in each stub that a file is read again after a pull or a change of checkout: rule 1 of "Reading these files" says that already.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds
Review round (`code-review`, Codex, Copilot): 1 round, last result code-review and docs check: no findings; Codex: needs-attention, 1 finding, fixed; Copilot: needs-attention, 1 finding, fixed; ended because no finding changed a requirement or a contract. Rejected findings: Copilot: add a test that `plan.md` is named before the Step 1 question and the other moved files before their first use: such a test only freezes the order of the wording, and no other skill text has one.
PR review: 1 round, ended with no findings (Copilot: approval recommended, no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

## State
Nothing is left open. #193 can now put its resume table into `resume.md`, and #199 can measure the split files.

Closes #205

***

**Comment** by `coderabbitai[bot]`, 2026-12-22T23:40:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/232#issuecomment-7972113043

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>499e0</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `499e0`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"499e03f145dec1c4d016af8689838debb74c99af","coveredCommitId":"499e03f145dec1c4d016af8689838debb74c99af","kind":"reviewed"} -->

The change splits the workflow manual into step-specific files and updates readers and compaction reminders to find them, including older-checkout guidance. No concrete merge-blocking issue remains; the main verification limitation is that a complete workflow run has not been demonstrated.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The workflow manual’s resume, planning, and PR/merge procedures move into three step-specific files. The main skill and related references direct readers to those files when needed. The compaction hook names the applicable file and retains a fallback for older checkouts; tests verify its paths.

**Changes: Workflow manual split**

|Layer / File(s)|Summary|
|:---|:---|
|**Move step-specific procedures** <br> `.claude/skills/workflow-manual/plan.md`, `resume.md`, `pr-and-merge.md`|The planning, resume, and Steps 8–9 procedures are documented in separate files.|
|**Route readers to the step files** <br> `.claude/skills/workflow-manual/SKILL.md`, `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-common/REFERENCE.md`, `EXPORT.md`, `RELEASE.md`, `docs/development.md`|The skill and related workflow references point to the new files and describe when to read them. The main skill retains a fallback for older checkouts.|
|**Update compaction hook and checks** <br> `.claude/settings.json`, `tests/shared-settings.test.mjs`|The hook names the applicable workflow-manual file. Tests check the hook instructions and confirm that the referenced paths exist.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"499e03f145dec1c4d016af8689838debb74c99af" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Refactor
<!-- change_assessment_end -->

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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#205`] Split workflow-manual into step files" names the main change: the workflow-manual SKILL.md is split into resume.md, plan.md, and pr-and-merge.md. It matches the linked issue `#205` and… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Issue `#205` requires that workflow-manual/SKILL.md keep the input, the ask rules, the short steps and a stub for each moved part, with the long parts moved to their own files. The head SKILL.md keeps "… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | The changes stay within `#205`. They move workflow-manual text into new files, add pointers in SKILL.md, REFERENCE.md, workflow-auto, EXPORT.md, RELEASE.md and docs/development.md, and update the compac… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#205`] Split workflow-manual into step files" names the main change: the workflow-manual SKILL.md is split into resume.md, plan.md, and pr-and-merge.md. It matches the linked issue `#205` and the raw summary. The issue reference is a minor addition but does not make the title misleading.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

Issue `#205` requires that workflow-manual/SKILL.md keep the input, the ask rules, the short steps and a stub for each moved part, with the long parts moved to their own files. The head SKILL.md keeps "When to ask the user", "Input" and Steps 0 to 7. It has stubs for "Resume", for the planning parts of Step 1 (pointer to plan.md), and for "Steps 8, 8b and 9" (pointer to pr-and-merge.md). The new files resume.md, plan.md and pr-and-merge.md exist. pr-and-merge.md contains the text of Steps 8, 8b and 9 from the base. The stubs state the read points, and the fallback for checkouts that predate the split is stated in SKILL.md. The stated byte counts (25,450 before, 13,345 after) could not be checked by this review. REFERENCE.md, workflow-auto, EXPORT.md, RELEASE.md, docs/development.md, the hook in .claude/settings.json and tests/shared-settings.test.mjs are reported as updated. The hook and test changes were not inspected in this review. The author reports that npm run test:short was run rather than npm test. That is a verification gap, not a missing coding requirement. [`#205`] No plugins/copilot/ change is reported. Coding requirements are implemented at the reviewed head as far as the inspected evidence shows.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The changes stay within `#205`. They move workflow-manual text into new files, add pointers in SKILL.md, REFERENCE.md, workflow-auto, EXPORT.md, RELEASE.md and docs/development.md, and update the compaction hook and its test. Each of these serves the split required by `#205`. The inspected moved text in pr-and-merge.md matches the base text, apart from pointer changes. No plugin code under plugins/copilot/ is reported as changed. The unexamined hook and test changes are reported as limited to the split, and no unrelated change was found in the inspected files.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=232)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `110b061f-246d-4af1-a0cd-6a838e4c52e7`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 5069f588c18ca6e0d77cef145a8f537f0fdc206c and 499e03f145dec1c4d016af8689838debb74c99af.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>
<br>

* `.claude/settings.json`
* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/EXPORT.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/RELEASE.md`
* `.claude/skills/workflow-manual/SKILL.md`
* `.claude/skills/workflow-manual/plan.md`
* `.claude/skills/workflow-manual/pr-and-merge.md`
* `.claude/skills/workflow-manual/resume.md`
* `docs/development.md`
* `tests/shared-settings.test.mjs`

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


<!-- [left out: 15584 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `499e03f145dec1c4d016af8689838debb74c99af`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-22T23:42:11Z, https://github.com/tmathura/copilot-plugin-cc/pull/232#pullrequestreview-6470555998

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The workflow-documentation refactor has no active review issues.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Splits the repository’s ticket workflow into on-demand step files, reducing context loaded while preserving workflow rules. No plugin runtime code changes.

**Changes:**
- Extracts resume, planning, and PR/merge procedures.
- Updates references and post-compaction guidance, including older-worktree fallback.
- Extends tests for hook wording and referenced-file existence.

| File | Description |
| ---- | ----------- |
| `tests/​shared-settings.test.mjs` | Checks hook guidance and referenced files. |
| `docs/​development.md` | Documents the split workflow layout. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Replaces long procedures with reading stubs. |
| `.claude/​skills/​workflow-manual/​resume.md` | Holds the resume procedure. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Holds PR, review-loop, and merge steps. |
| `.claude/​skills/​workflow-manual/​plan.md` | Holds Spec Kit and bug-triage planning. |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Points to relocated Step 9. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Indexes new files and reading conditions. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Points to the relocated merge procedure. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Adds on-demand reading pointers. |
| `.claude/​settings.json` | Updates post-compaction reading guidance. |
</details>

<sub>Review effort: Balanced</sub>
