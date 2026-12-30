---
kind: "pull"
number: 472
title: "[#133] Add a whole-repo audit to the workflow at a fixed interval"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T13:59:37Z"
updated_at: "2026-12-30T14:07:28Z"
closed_at: "2026-12-30T14:07:22Z"
merged_at: "2026-12-30T14:07:22Z"
merge_commit: "0ee770641eaa2ce9a1eabb86741ca9aae4a35246"
head: "feature/133-audit-whole-repo"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/472"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,67]
version_set: null
release_runs: []
---

# PR #472: [#133] Add a whole-repo audit to the workflow at a fixed interval

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T13:59:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/472

## Problem

Every ticket gets several reviews, but each one looks at one diff (#133). Three defects that lay between modules passed about 48 reviewed PRs.

## Change

No release.

- A new skill `/workflow-audit`: three code reads at the same time, by area, one check of the docs against the code, and one check of the process. All on one commit of `main`, and no code changes.
- The owner approves the findings. Then each new one gets its own issue, and a new fact on an open issue becomes a comment. A closed issue is the record of the audit.
- `/workflow-auto` lists "an audit is due" when ten releases were published since the last audit. It never starts one.
- `docs/development.md` has a new section "Audit". One test of `main` counts the workflow skills: it now expects eight, not seven.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- The count command ran on the real repo for three dates, with 0, 9 and 10 releases after them. The command for the last audit prints nothing, as there is none yet.

CI runs the tests on Windows and Linux.

Not checked: a whole audit; macOS (the owner paused that CI job earlier).

## Plan comparison

Decision (2026-12-25): an audit is started by hand. When ten releases were published since the last one, `workflow-auto` lists "an audit is due" for the owner. It never starts one by itself, because an audit costs a lot and its tickets need the owner.

- Codex, Copilot CLI (blind plans) and Claude agree: a skill `workflow-audit`, a section in `docs/development.md`, no step for each ticket, and a search for duplicates before a new ticket.
- Difference: Copilot CLI prefers once a month, and Codex a calendar reminder. The plan counts releases, because an audit is of use after changes, not after time.
- Taken from the plan review: the record of an audit is a closed issue, not a file in `docs/decisions/` (both); the count starts at the close of this issue when there is no audit yet, and counts published releases (both); the three code reads run at the same time (both); each file of the plugin gets one reader, all on one commit (both); closed duplicates are followed (Codex); the checks for private text run on each read (Codex); the test that counts the workflow skills goes from seven to eight (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `needs-attention`, `code-review` with findings, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: workflow-auto must leave out an open audit record: rare case: the state file now names the record and its close, so the same audit closes it, and the record stays open only when the whole session is lost in the seconds between the two commands
- Copilot CLI: the search for the newest audit can miss it above 100 issues, and @me is not always the owner: wrong: workflow-auto stops at its start when the login is not the owner, and 100 audits are about 1,000 releases
- Copilot CLI: the filter of the release count has no parentheses around the or, and its result for none, nine and ten releases is not recorded: wrong: the pipe binds weaker than the or, as the finding says itself, and a trial with three dates gave 0, 9 and 10 releases
- Copilot CLI: make the record also for a part of an audit: by design: the count starts again at the record, so a record for a part would hide that the audit is still due
- code-review: the hook after a summary does not name workflow-audit: out of scope: the plan changes no shared setting, and the skill has its own rule to read the files again, which Claude Code shows again after a summary
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 23bd86c): Copilot (GitHub) no open issues (review 6561311139)

### CodeRabbit closing review (2026-12-30, head 23bd86c): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #133

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T13:59:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/472#issuecomment-8223232462

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `23bd86c2163789f42641f3d5a7fb80e4bb32fff3`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"23bd86c2163789f42641f3d5a7fb80e4bb32fff3","coveredCommitId":"23bd86c2163789f42641f3d5a7fb80e4bb32fff3","kind":"reviewed"} -->

This adds an owner-started audit skill and docs with no runtime behavior change, so it is ready to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The change adds a whole-repository audit skill and documents its scope and finding process. The owner starts the audit. `workflow-auto` reports when ten releases have appeared since the last audit record. Subagent rules and a skill-count test are also updated.

**Changes: Whole-repository audit**

|Layer / File(s)|Summary|
|:---|:---|
|**Define the audit procedure** <br> `docs/development.md`, `.claude/skills/workflow-audit/SKILL.md`|Documents an owner-started audit of plugin files, documentation, and process on one `main` commit. The skill defines read-only checks, owner verification and approval, issue and comment handling, and a closed issue as the audit record.|
|**Connect audit to workflow reporting** <br> `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-auto/SKILL.md`, `tests/shared-settings.test.mjs`|Assigns `opus` to audit reads and allows those read-only calls to run alongside another subagent. Adds an audit-due item to the report when the audit skill says one is due. Updates the expected workflow skill count to eight.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"23bd86c2163789f42641f3d5a7fb80e4bb32fff3" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Other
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#133`] Add a whole-repo audit to the workflow at a fixed interval" matches the main change. The PR adds a /workflow-audit skill that runs a full-repository audit, and workflow-auto flags wh… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#133`] Add a whole-repo audit to the workflow at a fixed interval" matches the main change. The PR adds a /workflow-audit skill that runs a full-repository audit, and workflow-auto flags when an audit is due after ten releases. The title names the core feature and the issue number. It does not mention the manual trigger or the release-count notification, but it describes the primary change accurately.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=472)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `48a2fb7b-cf37-409a-839d-95b26baebcdf`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 541cf89bab2804be5c3cfb71a98b4e10d16f2724 and 23bd86c2163789f42641f3d5a7fb80e4bb32fff3.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 5</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-audit/SKILL.md`
* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/REFERENCE.md`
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


<!-- [left out: 10040 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `23bd86c2163789f42641f3d5a7fb80e4bb32fff3`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T14:02:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/472#pullrequestreview-6561311139

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the repository-audit workflow change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Adds a manually started whole-repository audit to catch issues beyond individual ticket diffs. This is a workflow-only change; no release is required.

**Changes:**
- Defines parallel code reviews plus documentation and process checks, with owner-approved findings recorded in issues.
- Makes `workflow-auto` report when ten published releases have elapsed since the audit baseline, without starting an audit.
- Documents the workflow and updates the expected skill count.

| File | Description |
| ---- | ----------- |
| `tests/​shared-settings.test.mjs` | Updates the expected workflow skill count to eight. |
| `docs/​development.md` | Documents audit scope, cadence, and finding records. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Allows parallel audit subagents using Opus. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Adds audit-due reporting. |
| `.claude/​skills/​workflow-audit/​SKILL.md` | Defines audit execution, findings handling, and release counting. |
</details>

<sub>Review effort: Balanced</sub>
