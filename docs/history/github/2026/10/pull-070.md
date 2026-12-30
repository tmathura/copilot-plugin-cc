---
kind: "pull"
number: 70
title: "[#68] Move the manual release run to after the merge"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-13T23:00:56Z"
updated_at: "2026-10-13T23:09:22Z"
closed_at: "2026-10-13T23:09:20Z"
merged_at: "2026-10-13T23:09:20Z"
merge_commit: "abd484c1aec81aeb9714c63fda685d2984514964"
head: "feature/68-manual-release-run-after-merge"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/70"
headings: ["Problem","Change","Testing","Review rounds"]
body_text: true
body_lines: [10,71]
version_set: null
release_runs: []
---

# PR #70: [#68] Move the manual release run to after the merge

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T23:00:56Z, https://github.com/tmathura/copilot-plugin-cc/pull/70

## Problem

Principle VI asked for a person's manual run of the plugin "before each release", and
`docs/development.md` "Release" put that run in the PR that raises the version, so before the merge.
Users install from `main`, so a merged version bump is already shipped. The planned `workflow-auto`
skill (#69) must merge plugin PRs while no one is at the computer, and it cannot do that while the
manual run must come first.

## Change

- `.specify/memory/constitution.md`, Principle VI: the manual run comes after the merge, on a
  checkout of the merge commit, and before the GitHub release `vX.Y.Z` is published. What the run
  covers and the CI rule stay. New: the accepted risk (a marketplace update can give a version
  before its manual run, or one that failed it, until the fix ships), and the failure rule (no
  GitHub release, the number is not used again, the fix is a new ticket and patch release with its
  own run).
- Constitution version 1.2.0 -> 2.0.0, Last Amended 2026-10-14. MAJOR, because Principle VI changes
  meaning: users can now get a version before its manual run. Governance asks for a ticket, a PR
  and a new version; the file has no change log, as in #26.
- `docs/development.md` "Release": the manual run leaves the PR steps and comes after the merge,
  before `gh release create`, with the checkout commands and the failure rule. "Ticket workflow"
  step 12 says "plugin version", and publish only if the run passes.

Docs only. Nothing under `plugins/copilot/`, so this is not a release.

Not in scope: the `workflow-start` Step 9 release question and `REFERENCE.md` "Publishing" do not
mention the manual run yet. #69 already requires that change.

## Testing

- `npm run build`: passes.
- `npm test`: 255 pass, 0 fail, 13 skipped.
- `npm run check-version`: all version metadata matches 1.0.12.
- `claude plugin validate .`: passes.
- A search for `plugin-dir`, "manual run" and "Principle VI" finds no other live file that puts the
  run before the merge. The merged spec folders keep their history.

CI runs the tests on Windows, macOS and Linux.

## Review rounds

Plan review (Codex and Copilot): 3 rounds, last result approve (both). Confirmed and applied: MAJOR
version, run on the exact merge commit, the number of a failed version is not used again, the fix
release's `CHANGELOG.md` entry covers the failed version, "plugin version" in step 12. Rejected:
change `workflow-start` Step 9 and `REFERENCE.md` here (#69 owns them).

Codex and Copilot on the branch: 3 rounds, last result approve (both). Rejected findings:
- Copilot: require a revert, a user warning or a hold on other tickets after a failed run. The
  issue sets the failure rule: a new ticket and a new patch release. The accepted risk now names
  the failed-version case.
- Copilot: record a failed version apart from the fix ticket, and make `bump-version` check that
  the next version is higher. The fix ticket is the record. The failed version stays in the
  manifests on `main`, so the next bump starts from it.
- Copilot: `git switch --detach` on a dirty tree. `git switch` refuses to overwrite local changes.

PR review: 1 round, done for the head commit (Copilot and CodeRabbit). CodeRabbit: no findings.
Rejected findings:
- Copilot: gate the `workflow-start` publish step in this PR. The issue is docs only, and #69 owns
  that change.
- Copilot: the amendment date is in the future. The change was made on 2026-10-14.

Closes #68

***

**Comment** by `coderabbitai[bot]`, 2026-10-13T23:01:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#issuecomment-6157019399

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
- **Run ID**: `2a4088e4-889c-47ca-b873-4534f26e5916`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between b24da6c466a78a76b2374f99f592979111ee6a23 and 76cf26ab7d0b15fc3ab98dbefcc379a4725b3729.

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 2</strong></summary>
<dl>
<dd>

* `.specify/memory/constitution.md`
* `docs/development.md`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 9 remain after this review.

</dd>
</dl>
</details>





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

The release guidance now places the manual run after a version-raising PR merges and before publication. A failed run prevents release or reuse of that version and requires a new ticket and patch release. The constitution version and amendment date are updated.

**Changes: Manual release run**

|Layer / File(s)|Summary|
|:---|:---|
|**Release policy** <br> `.specify/memory/constitution.md`|The constitution requires a manual run on the merge commit intended for the tag. If the run fails, the version is not released or reused; a fix requires a new ticket, patch version, and manual run. The constitution version and amendment date are updated.|
|**Development release procedure** <br> `docs/development.md`|The ticket workflow conditions the manual run on whether the PR raised the plugin version. The release instructions place the run after merge and permit publication on the same merge commit only after a passing run.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low



**Estimated code review effort:** 2 (Simple) | ~8 minutes

<!-- change_assessment_commit:"76cf26ab7d0b15fc3ab98dbefcc379a4725b3729" -->
**Change:** Other
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>76cf2</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `76cf2`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"76cf26ab7d0b15fc3ab98dbefcc379a4725b3729","coveredCommitId":"76cf26ab7d0b15fc3ab98dbefcc379a4725b3729","kind":"reviewed"} -->

The release instructions consistently require a passing run before publication and specify what to do if it fails. No concrete merge-blocking issue is established.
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
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#68` coding requirements are met. Principle VI requires the manual run after merge, on the merge commit, and before GitHub release publication. It retains the required run coverage and CI rule. I… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The reviewed change is limited to `.specify/memory/constitution.md` and `docs/development.md`. These changes directly implement issue `#68`. No plugin files, unrelated implementation, or unrelated docum… |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: moving the manual release run to after the merge.                                                                                              |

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


<!-- [left out: 10408 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-13T23:05:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#issuecomment-6157071142

Copilot review summary, "the amendment date is future-dated": rejected. The change was made on 2026-10-14, and that is the `Last Amended` date in the constitution.

***

**Review (COMMENTED, on commit `76cf26ab7d0b15fc3ab98dbefcc379a4725b3729`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-13T23:02:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#pullrequestreview-5511075550

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The automated workflow can still publish without the manual run, and the amendment date is future-dated.

<details open>
<summary><strong>1 open finding</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Gate publishing on a passing manual workflow run](https://github.com/tmathura/copilot-plugin-cc/pull/70#discussion_r4264971484) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Moves the required manual plugin run after merge but before publishing a GitHub release.

**Changes:**
- Updates Principle VI and records the accepted release risk.
- Revises the release checklist and failure procedure.

| File | Description |
| ---- | ----------- |
| `.specify/​memory/​constitution.md` | Updates release policy and constitution version. |
| `docs/​development.md` | Moves manual validation after merge. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>

***

**Review (COMMENTED, on commit `76cf26ab7d0b15fc3ab98dbefcc379a4725b3729`)** by `tmathura`, 2026-10-13T23:05:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#pullrequestreview-5511092005

_(empty)_

***

**Review thread on `docs/development.md` line 328 (resolved)** by `copilot-pull-request-reviewer`, 2026-10-13T23:02:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#discussion_r4264971484

The runnable release workflow still bypasses this prerequisite: `.claude/skills/workflow-start/SKILL.md:235-237` offers **Publish** immediately after merge and invokes `.claude/skills/workflow-common/REFERENCE.md:383-389`, with no manual-run check. Consequently, following `/workflow-start` can publish a version that was never run (or failed), violating the new Principle VI. Update both workflow files in this PR so publishing is gated on a passing manual run; deferring that to #69 leaves the repository's documented workflow unsafe in the interim.

***

**Reply in the thread** by `tmathura`, 2026-10-13T23:05:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/70#discussion_r4264986517

Rejected for this PR. Issue #68 is docs only, and open issue #69 already requires this change: "Step 9, point 7, says the person's manual run (Principle VI, after #68) comes before **Publish**." Until then, the person who answers the Step 9 **Publish** question follows the amended Principle VI and `docs/development.md` "Release". The PR body names the gap under "Not in scope".
