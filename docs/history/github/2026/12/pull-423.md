---
kind: "pull"
number: 423
title: "[#209] Read the planning folder of a ticket at session start"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-29T13:24:05Z"
updated_at: "2026-12-29T13:30:25Z"
closed_at: "2026-12-29T13:30:18Z"
merged_at: "2026-12-29T13:30:18Z"
merge_commit: "197199c2f1c5283ce6fd24d44976d42f67a8c738"
head: "feature/209-read-planning-folder"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/423"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: null
release_runs: []
---

# PR #423: [#209] Read the planning folder of a ticket at session start

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-29T13:24:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/423

## Problem

A session on a ticket branch did not read the spec or the bug notes of its ticket unless a step said so (#209). After a summary of the conversation, it went on with only what the summary held.

## Change

No release.

- `CLAUDE.md` has the new section "Session start": on a ticket branch, also when the session enters it later, read the planning folder and say in one line what was read. The rule is for the main session: a reviewer, a subagent and a run with a fixed answer form skip it. The section also says that a spec describes the change, and that the code is the source of truth.
- The after-compaction hook in `.claude/settings.json` names this section, before the sentence that sends other sessions away. It also holds for a session that runs no workflow.
- The test of the shared settings checks both, and it now also checks the pointers to and in `CLAUDE.md`.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1023 tests, 979 pass, 0 fail, 44 skipped.
- The new checks failed before the hook text changed and pass now.

CI runs the tests on Windows and Linux.

Not checked: a real session start on a ticket branch, and a real summary.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: a short instruction in `CLAUDE.md` and in the after-compaction hook, one line that says what was read, and no script.
- Taken from the plan review: the rule stands before the sentence that ends the hook for other sessions (Codex); the folder is looked for in both places, because a `bugfix` branch can have a spec (Codex); the folder line of the issue is used when the number does not match (Copilot CLI); the one line also comes after a summary (both).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex `needs-attention` (one repeat), Copilot CLI `approve`, `code-review` one finding (wording, fixed), docs check `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a linked folder or file can lead out of the checkout: the folder belongs to the ticket's own branch, and a session opens each other file of that branch in the same way; Copilot CLI: the hook text does not name a session that enters a ticket worktree later: the hook runs only after a summary, and the section in `CLAUDE.md` covers a later entry.
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-29, head cc00ac4): Copilot (GitHub) no open issues (review 6545500630)

### CodeRabbit closing review (2026-12-29, head cc00ac4): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #209

***

**Comment** by `coderabbitai[bot]`, 2026-12-29T13:24:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/423#issuecomment-8186968317

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>cc00a</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `cc00a`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"cc00ac40f853b51fdea5b28e02cced3df8263055","coveredCommitId":"cc00ac40f853b51fdea5b28e02cced3df8263055","kind":"reviewed"} -->

The planning-file guidance is ready to merge after normal checks, with no established blocking issue.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Ticket-branch startup guidance now directs the main session to read the ticket’s planning files and report what it read. The after-compaction hook points to this guidance, and tests check the hook text and section references.

**Changes: Ticket planning guidance**

|Layer / File(s)|Summary|
|:---|:---|
|**Startup guidance and hook** <br> `CLAUDE.md`, `.claude/settings.json`, `tests/shared-settings.test.mjs`|`CLAUDE.md` adds guidance for the main session on ticket branches or worktrees, with exclusions for reviewers, subagents, and fixed-form runs. The hook points to that section before its instruction for sessions that do not run a workflow. Tests check the guidance, instruction ordering, and section references.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"cc00ac40f853b51fdea5b28e02cced3df8263055" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Feature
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#209`] Read the planning folder of a ticket at session start" matches the main change. The linked issue `#209` asks for the session to read the ticket's planning folder at session start on fe… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#209`] Read the planning folder of a ticket at session start" matches the main change. The linked issue `#209` asks for the session to read the ticket's planning folder at session start on feature/bugfix branches. The raw summary shows edits to .claude/settings.json, CLAUDE.md, and tests/shared-settings.test.mjs that implement this rule. The title names the ticket number and the primary behavior, so a teammate scanning history can identify the change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=423)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `2dba0069-9849-4439-b485-e80cb1885504`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between ec17ee435bd45dc0cfb91b2abb458a9ff8cbaa27 and cc00ac40f853b51fdea5b28e02cced3df8263055.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 3</strong></summary>
<dl>
<dd>
<br>

* `.claude/settings.json`
* `CLAUDE.md`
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


<!-- [left out: 8944 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `cc00ac40f853b51fdea5b28e02cced3df8263055`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-29T13:25:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/423#pullrequestreview-6545500630

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain in the planning-context guidance, compaction reminder, or related test updates.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #209 by directing ticket-branch sessions to reload planning context at session start and after compaction. No plugin runtime changes or release are included.

**Changes:**
- Adds planning-folder discovery and reading instructions.
- Adds an after-compaction reminder before the workflow-only instructions.
- Extends tests for reminder ordering and documentation references.

| File | Description |
| ---- | ----------- |
| `tests/​shared-settings.test.mjs` | Checks the reminder, ordering, and documentation references. |
| `CLAUDE.md` | Adds session-start directions and clarifies that code defines current behavior. |
| `.claude/​settings.json` | Adds the after-compaction planning-folder reminder. |
</details>

<sub>Review effort: Balanced</sub>
