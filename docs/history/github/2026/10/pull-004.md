---
kind: "pull"
number: 4
title: "[#3] Ratify the constitution and add lean project docs"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-07T23:57:21Z"
updated_at: "2026-10-08T00:09:10Z"
closed_at: "2026-10-08T00:09:08Z"
merged_at: "2026-10-08T00:09:08Z"
merge_commit: "7c6785542a5e2f80dded3a7ea4e4aed9d651a973"
head: "feature/3-ratify-constitution-lean-docs"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/4"
headings: ["Problem","Change","Testing","Review rounds","Summary by CodeRabbit"]
body_text: true
body_lines: [10,72]
version_set: null
release_runs: []
---

# PR #4: [#3] Ratify the constitution and add lean project docs

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-07T23:57:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/4

## Problem
The repo had only Spec Kit scaffolding. `.specify/memory/constitution.md` was still the placeholder
template, the README was mostly Spec Kit notes, and there was no `CLAUDE.md` or written conventions.
Upstream codex-plugin-cc keeps its conventions only in its code. Without a constitution, plans have
no Constitution Check to measure against.

## Change
- **Constitution v1.0.0** (first ratification, 2026-10-08):
  - six ranked principles: upstream parity with codex-plugin-cc v1.0.6, only reviewed code, Copilot
    CLI through documented interfaces and one adapter, safe by default, cross-platform, tested
    including failure paths;
  - sections on distribution, licensing (Apache-2.0 §4) and versioning, the workflow, and governance.
  Sync report: template → 1.0.0. All principles and both extra sections are new. No TODOs left.
- **README.md**: rewritten for users. It has Status (planned), what you get, requirements, install
  (`copilot@tmathura-copilot`), and "Differences from the Codex plugin". The Spec Kit notes moved out.
- **CLAUDE.md**: a short entry point. It links to the constitution and docs and adds no rules.
- **docs/development.md**: the ticket workflow, the Spec Kit notes from the old README, upstream sync
  and release. The first-install history and the notes about the bundled workflow were dropped.
- **docs/conventions.md**: code, tests, docs and commands. They match the upstream code, and the
  places where this repo is different are listed.
- **Deleted** `.specify/workflows/`, Spec Kit's bundled workflow. Nothing uses it, and no manifest
  tracks it.

Decisions to note:
- Node.js 22 or later, not 18.18, because the Copilot CLI needs Node 22. With Node 22,
  `node --test` also expands its glob on Windows.
- The marketplace name `tmathura-copilot` follows upstream's `openai-codex`.
- The review gate keeps upstream's behaviour. The constitution does not ask for a retry limit.
- Review read-only is enforced by the Copilot CLI's own controls (tool permissions, sandbox). The
  transport spec chooses which to use.

All files use plain writing (ASD-STE100 style).

## Testing
No build, format or test commands exist yet. Checks run:
- `grep -nE '\[[A-Z_]+\]|TODO|<!--' .specify/memory/constitution.md` finds nothing.
- All links between the docs resolve.
- Every upstream file the docs name exists in codex-plugin-cc v1.0.6.
- The Node 22 requirement matches the Copilot CLI install docs.

There is no CI.

## Review rounds
- Pre-commit `code-review`: 10 findings, all confirmed and fixed. They included the rescue `--write`
  default, Node 22, a review-gate retry rule that upstream doesn't have, the tests-optional tasks
  template, and the merge rule without CI.
- Codex: 2 rounds, final result approve. Round 1 found 2 issues, both confirmed and fixed: local
  tests must pass until CI exists, and the Copilot sandbox exists.

Closes #3


<!-- This is an auto-generated comment: release notes by coderabbit.ai -->

## Summary by CodeRabbit

* **Documentation**
  * Updated the README with the planned plugin’s features, requirements, installation guidance, and current implementation status.
  * Added guidance for development, code conventions, testing, upstream synchronization, and releases.
  * Added project rules covering supported features, compatibility, security, and release practices.
  * The bundled full Spec Kit workflow and its registry are no longer included.

<!-- end of auto-generated comment: release notes by coderabbit.ai -->

***

**Comment** by `coderabbitai[bot]`, 2026-10-07T23:57:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/4#issuecomment-6049258863

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_start -->

No actionable comments were generated in the recent review. 🎉

<details>
<summary>ℹ️ Recent review info</summary>

<details>
<summary>⚙️ Run configuration</summary>

- **Configuration used**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `f1767ffd-e694-474d-9ef1-6697e55e4c15`

</details>

<details>
<summary>📥 Commits</summary>

Reviewing files that changed from the base of the PR and between 886afeee8cd3ca36b8481440826f7e6a278ec69e and 578782eafb80bd110e2618fa3a86b71c4a5c98a1.

</details>

<details>
<summary>📒 Files selected for processing (7)</summary>

* `.specify/memory/constitution.md`
* `.specify/workflows/speckit/workflow.yml`
* `.specify/workflows/workflow-registry.json`
* `CLAUDE.md`
* `README.md`
* `docs/conventions.md`
* `docs/development.md`

</details>

<details>
<summary>💤 Files with no reviewable changes (2)</summary>

* .specify/workflows/workflow-registry.json
* .specify/workflows/speckit/workflow.yml

</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 9 remain after this review.

</details>

---



<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary>📝 Walkthrough</summary>

## Walkthrough

This change replaces the project constitution and README, adds project and development guidance, and removes the bundled Spec Kit workflow and registry. The new documents describe the planned Copilot plugin, project conventions, development process, and release steps.

### Changes

**Project Rules and Documentation**

|Layer / File(s)|Summary|
|:---|:---|
|**Project rules and conventions** <br> `.specify/memory/constitution.md`, `docs/conventions.md`|The constitution sets out ranked principles, operational constraints, release requirements, and governance. The conventions document covers code style, comments, tests, documentation, and command files.|
|**Development process and Spec Kit workflow** <br> `docs/development.md`, `.specify/workflows/speckit/workflow.yml`, `.specify/workflows/workflow-registry.json`|The development guide documents ticket handling, Spec Kit usage, upgrades, upstream synchronization, and release steps. The bundled workflow definition and registry are removed.|
|**Project overview** <br> `README.md`, `CLAUDE.md`|The README describes the planned plugin, requirements, installation, and differences from the Codex plugin. `CLAUDE.md` summarizes project guidance, planned layout, and the current test command.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"578782eafb80bd110e2618fa3a86b71c4a5c98a1" -->
**Change:** Other
<!-- change_assessment_end -->

</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `57878`
<!-- final_review_risk_coverage:{"sourceCommitId":"578782eafb80bd110e2618fa3a86b71c4a5c98a1","coveredCommitId":"578782eafb80bd110e2618fa3a86b71c4a5c98a1","kind":"reviewed"} -->

No actionable issue is established that would prevent merging after normal checks.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary>🚥 Pre-merge checks | ✅ 5</summary>

<details>
<summary>✅ Passed checks (5 passed)</summary>

|         Check name         | Status   | Explanation                                                                                                                                                                                               |
| :------------------------ | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ✅ Passed | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ✅ Passed | The title clearly summarizes the main changes: ratifying the constitution and adding concise project documentation.                                                                                       |
|     Linked Issues check    | ✅ Passed | The PR satisfies the coding requirements in issue `#3`. The constitution contains the six ranked principles, licensing, versioning, workflow, governance, and the required version dates. The constitution… |
| Out of Scope Changes check | ✅ Passed | The changes stay within issue `#3`. They add or revise the requested constitution and four project documents, and delete the two unused Spec Kit workflow files. No architecture, design decision, configu… |
|     Docstring Coverage     | ✅ Passed | No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0… |

</details>

</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- finishing_touch_checkbox_start -->

<details>
<summary>✨ Finishing Touches</summary>

<details open>
<summary>🧪 Generate unit tests (beta)</summary>

- [ ] <!-- {"checkboxId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Commit to this branch
- [ ] <!-- {"checkboxId": "f47ac10b-58cc-4372-a567-0e02b2c3d479", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Create a new PR

</details>

</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 14484 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `578782eafb80bd110e2618fa3a86b71c4a5c98a1`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-08T00:02:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/4#pullrequestreview-5449840298

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The documentation and workflow removal match the stated scope, with no unresolved blocking findings.

**0 open findings**

<details>
<summary><strong>What changed in this PR</strong></summary>

Establishes the project rules and documentation for the planned Copilot CLI plugin, addressing issue #3.

**Changes:**
- Ratifies constitution v1.0.0 with six principles and governance rules.
- Adds contributor guidance and rewrites the README for users.
- Removes the unused bundled Spec Kit workflow.

| File | Description |
| ---- | ----------- |
| README.md | Describes planned features, installation and upstream differences. |
| docs/​development.md | Documents ticket, Spec Kit, sync and release workflows. |
| docs/​conventions.md | Defines code, test, documentation and command conventions. |
| CLAUDE.md | Provides a short entry point to project guidance. |
| .specify/​workflows/​workflow-registry.json | Removes the unused workflow registration. |
| .specify/​workflows/​speckit/​workflow.yml | Removes the unused bundled workflow. |
| .specify/​memory/​constitution.md | Replaces the placeholder with ratified project rules. |
</details>

🧠 **Review effort:** Balanced

---

Give feedback about Copilot approvals in [this survey](https://survey.alchemer.com/s3/9011660/CCR-Public-Preview-Autoapprove-feedback-survey) to enter a drawing for a $150 gift card.
