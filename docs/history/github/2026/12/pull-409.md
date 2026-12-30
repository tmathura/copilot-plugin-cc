---
kind: "pull"
number: 409
title: "[#208] Add three rules to bug triage"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-28T11:38:37Z"
updated_at: "2026-12-28T11:46:04Z"
closed_at: "2026-12-28T11:45:59Z"
merged_at: "2026-12-28T11:45:59Z"
merge_commit: "926186951c5822fc0fd67add031329e71120c5d1"
head: "feature/208-bug-triage-rules"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/409"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,61]
version_set: null
release_runs: []
---

# PR #409: [#208] Add three rules to bug triage

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-28T11:38:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/409

## Problem

Bug triage missed three rules (#208). A fix did not have to start with a test that shows the bug. A fix that needs a design decision had no way out of bug triage. After a later fix, the old `test.md` could still say `verified`.

## Change

No release.

Rule texts only:

- The fix of a bug that a test can show starts with that test. It must fail before the code changes, and `fix.md` says how it failed. When it does not show the bug, the fix does not start.
- The Constitution Check ends with `Mode: bug triage` or `Mode: spec flow`. With the second one, the ticket is planned again in the spec flow. The spec takes over the cause and the approaches, and the bug folder is deleted. The issue keeps its `bug` label. `workflow-auto` holds such a ticket. A fix that only gives an output its documented shape back is no contract change, so it stays in bug triage, as the plan decided. This move exists only while no file of the fix but the first test has changed. When the need shows later, the ticket stays in bug triage and the owner decides.
- Each later change of the fix deletes `test.md` first. So a `test.md` that exists always tests the fix next to it.
- The constitution did not change: it asks for tests, and this is how the workflow makes them.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1010 tests, 966 pass, 0 fail, 44 skipped.
- No test changed.

CI runs the tests on Windows and Linux.

Not checked: a real ticket that moves from bug triage to the spec flow.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a test that shows the defect fails before the code changes, the Constitution Check ends with a `Mode:` line, and `test.md` goes away before a later fix.
- Difference: Copilot adds a test on the words of the rules. The plan does not, because such a test only repeats the text.
- Taken from the plan review: the owner decides too when the question comes up after the fix has started (both); a change of a documented output is a contract change, also when it repairs something (Codex); the test comes before the skill that writes the fix (Codex); the bug notes move along when the ticket goes to the spec flow (Codex); the rule holds in the PR review too (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: a third option, another fix that needs no such change. The issue does not ask for it, and the review rounds found new gaps in its resume. An owner who picks another fix gets a new plan for that fix in the spec flow.

Dropped after planning: a move to the spec flow after the code of the fix has changed. The issue asks only that the owner decides then, and the review rounds found new gaps in each version of such a move.

Dropped after planning: keeping the bug notes next to the spec after a move. Two planning folders needed rules for the number, the folder line, the bug skills and a resume (early review, `code-review`).

## Review rounds

Review round (`code-review`, Codex, Copilot): 24 rounds, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings: Codex: a session that stops between the change in assessment.md and its Mode line can skip the question: a resume runs a new plan review, which checks the Constitution Check with this line against the fix; Codex: the prompt of the implementation does not name the stop for a contract change that shows during the fix: the rules for each subagent stop it on a question of the scope, and after a code change the owner decides too; Codex: a plan review that was cut off can still give the finding for the move: a resume has no findings of such a round, and it runs a new one, as on main; Copilot: say where the answer of the owner is kept when the need shows after the fix has changed: the two rules that the text points to ask for the dated scope line in the issue; Codex: a resume cannot tell that the review of the spec ended with a clean approve: then the review runs once more, as for each plan review on main, and the bug folder goes only after it; Copilot: an old test.md can stand next to a first fix that was cut off before fix.md: the test runs only after fix.md is written, so there is no test.md then; Codex: a resume between the Mode line and the other findings of the round loses them: the line is now the last step of the round; Copilot: the row in workflow-auto does not say what the hold comment must name: the row points to the section that says it; Copilot: define a file of the fix: each file that the fix in assessment.md changes, and a test helper belongs to the test; Copilot: say how a resume sees that only the first test changed, and what happens to that test on the move: the diff against main shows it, and the test stays in the branch for the tasks of the spec; Copilot: say which folder wins while the bug folder and the spec are both there: while the bug folder is there, a resume first finishes the move; Copilot: say that a permission of the owner must also be written in the issue as Plan again: the rule asks for the answer in the issue in each case; Codex: a session that ends in Step 1 after Plan again, before the issue exists, has no resume: no plan of Step 1 has one on main, with or without this move; Copilot: an old assessment.md with no Mode: line is not covered: only the line Mode: spec flow changes anything, so such a ticket stays in bug triage; Copilot: say that the first test does not count toward the 3-file limit: a test counts as before; Copilot: say what happens to a committed fix when the need for the spec flow shows late: such a move does not exist any more, and the fix stays; Codex: a session that stops before the entry in fix.md loses what the change was: the diff shows the change, and the entry is written from it; Copilot: the stop on a first test that does not show the bug is not in the plan: the issue asks that the test is seen to fail before the code changes, so a test that does not fail must stop the fix; Codex: a session that stops right after test.md is deleted can lose the confirmed finding: a round that was cut off has no commit, so a resume starts a new round, and the reviewers see the fault again; Copilot: the question comes before the plan review, but step 2 takes away its end line: that line is there only when the need shows later; Copilot: say where the answer to a first test that does not show the bug is kept: as for each question of the workflow, and a new cause goes in assessment.md by hand before the fix; code-review: an open PR, a branch and a worktree stay when the owner closes the ticket: so it is for each ticket that the owner closes, also on main, and the owner decides what happens to them; code-review: lines such as Depends on and Release fix do not move to the new ticket: they look at the state of the old issue for each ticket that the owner closes, also on main; Copilot: name the spec flow in Checking review findings: a bug ticket reads the bug triage rules before Step 7 and before each round of the PR review loop; Codex: a resume in another checkout does not see a mode line that is not committed: so it is for each step whose files are not committed, also on main, and the issue names the spec folder that is missing there; Copilot: no rule for a missing test.md with the fix status partial or not-applied: Results stops on such a status and asks, and no test runs; Codex: the answer to add a finding to the ticket lets its fix start before the question on the spec flow: the text says to ask this question before the fix of the finding is made, and that no fix goes on while the line says spec flow; Copilot: define how to see that code other than the test has changed: the rule holds only for a retry or a resume of a call that was cut off, and git status and the diff show what that call changed; Codex: the after-compaction hook can write test.md again before a later fix is done: the session goes on with that fix, and its last step runs the test again; Copilot: Step 4 has no case for a fix.md with no test.md: it points to Edits, which has that case; Copilot: say which answer a decision of the owner covers in workflow-auto: the run follows what the decision says, and the only answer that goes on is Plan again; Copilot: name a sign for each step of the move to the spec flow: the spec folder, the folder line, the end line of the plan review and the bug folder show them, and the folder goes only after that review; Copilot: prove the bug on the old code when the check of the first test is left out: fix.md says that nobody saw the test fail, and the reviewers read it; Copilot: say what happens to test.md and to the limit of files after the move: test.md goes with the bug folder, and from then on the rules of the spec flow hold, also on its files and tests; Copilot: limit who may say that no test can show the bug: fix.md gives the reason, and each code review round reads it; Copilot: a resume cannot tell why test.md is missing: In each case it finishes what is left of the change and its entry, which can be nothing, and then runs test; Copilot: check the mode again for the answer Another fix: The answer is a fix that needs no such change, and the Mode line has one rule for each fix; Copilot: say in Step 4 who runs the first test and what stops the fix: Step 4 reads BUG-TRIAGE.md first, which says it, and a second copy could differ.
PR review: 1 round (Copilot: one finding, rejected. CodeRabbit: no actionable comments). Rejected findings: Copilot: a fix that gives a documented output its shape back must also go to the spec flow: the agreed plan has this exception in its own words, because such a fix changes no contract.

## State

Nothing is left open.

Closes #208

***

**Comment** by `coderabbitai[bot]`, 2026-12-28T11:38:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/409#issuecomment-8148994835

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>a3ae4</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `a3ae4`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"a3ae40dbbb997115cf928f8bc53dee49296451e5","coveredCommitId":"a3ae40dbbb997115cf928f8bc53dee49296451e5","kind":"reviewed"} -->

The guidance adds test-first bug fixes, explicit spec-flow routing, and rules for keeping test records current. No concrete merge-blocking issue is established; the remaining validation limitation is that a real ticket transition has not been exercised.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Bug-triage guidance now requires a failing reproducing test before code changes when a test can show the bug. It defines when tickets use spec flow and how later fixes update test records. Automated, manual, and reference guidance now points to these rules.

**Changes: Bug triage workflow**

|Layer / File(s)|Summary|
|:---|:---|
|**Reproducing tests and fix order** <br> `.claude/skills/workflow-common/BUG-TRIAGE.md`, `.claude/skills/workflow-manual/SKILL.md`|Bug triage now requires a reproducing test to fail before code changes when a test can show the bug. Later fixes delete `test.md` before changing the fix and update `fix.md` according to the prescribed order.|
|**Spec-flow routing** <br> `.claude/skills/workflow-common/BUG-TRIAGE.md`, `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-manual/SKILL.md`|The guidance defines when to use spec flow, how to replan and move a ticket, and when automated or manual workflows stop or direct work to spec-flow instructions.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~12 minutes

<!-- change_assessment_commit:"a3ae40dbbb997115cf928f8bc53dee49296451e5" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#208`] Add three rules to bug triage" names the main change: the pull request adds three bug-triage rules, which the linked issue `#208` requests. The summaries show edits to BUG-TRIAGE.md, R… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#208`] Add three rules to bug triage" names the main change: the pull request adds three bug-triage rules, which the linked issue `#208` requests. The summaries show edits to BUG-TRIAGE.md, REFERENCE.md, workflow-manual SKILL.md, and workflow-auto SKILL.md that implement failing-test-first handling, the Mode: spec flow route, and the test.md deletion step. The title gives no detail on the rules, but it is specific enough for a teammate scanning history to identify the primary change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=409)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `659aea4f-8afc-415b-96e1-0b0c620e7e1d`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 11a8cbeb029d989d26d50caeb75aedd1469bc373 and a3ae40dbbb997115cf928f8bc53dee49296451e5.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 4</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/BUG-TRIAGE.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-manual/SKILL.md`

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


<!-- [left out: 11308 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `a3ae40dbbb997115cf928f8bc53dee49296451e5`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-28T11:41:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/409#pullrequestreview-6529863800

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The bug-triage exception bypasses the planned spec-flow gate for documented output changes, conflicting with the accepted rule and issue #208.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Treat documented output shape changes as contract changes](https://github.com/tmathura/copilot-plugin-cc/pull/409#discussion_r5073479585) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Adds workflow rules for safer bug fixes without changing plugin runtime code or releasing a version.

**Changes:**
- Requires a reproducing test to fail before eligible fixes begin.
- Adds owner decisions and a transition to spec flow for qualifying design changes.
- Deletes stale verification reports before later fixes and defines resume handling.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Applies the rules during implementation and review fixes. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Connects planning and resume handling to transition rules. |
| `.claude/​skills/​workflow-common/​BUG-TRIAGE.md` | Defines reproduction, planning transitions, and verification ordering. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Holds tickets needing reproduction or planning decisions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `a3ae40dbbb997115cf928f8bc53dee49296451e5`)** by `tmathura`, 2026-12-28T11:45:25Z, https://github.com/tmathura/copilot-plugin-cc/pull/409#pullrequestreview-6529905866

_(empty)_

***

**Review thread on `.claude/skills/workflow-common/BUG-TRIAGE.md` line 48 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-28T11:41:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/409#discussion_r5073479585

The PR's Plan comparison and issue #208 explicitly retain the rule that changing a documented output is a contract change even when it repairs a defect. This exception instead keeps a fix that restores a documented output shape in bug triage, bypassing the planned spec-flow gate. Please reconcile this exception with the accepted rule, or update the recorded plan and issue if the exemption is intentional.

***

**Reply in the thread** by `tmathura`, 2026-12-28T11:45:25Z, https://github.com/tmathura/copilot-plugin-cc/pull/409#discussion_r5073512837

Not changed: both rules are part of the agreed plan, and they cover different cases. A fix that changes the shape that the docs describe is a contract change, also when it repairs something. A fix that brings a wrong output back to the shape that the docs describe changes no contract, so it stays in bug triage. The PR body now names this exception.
