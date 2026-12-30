---
kind: "pull"
number: 405
title: "[#207] Ask the owner about open requirements and changes of the scope"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-28T06:16:03Z"
updated_at: "2026-12-28T06:21:41Z"
closed_at: "2026-12-28T06:21:25Z"
merged_at: "2026-12-28T06:21:25Z"
merge_commit: "de9216fe8d4108d3963e9aa529eca17cd546eadf"
head: "feature/207-ask-owner-on-scope"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/405"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,61]
version_set: null
release_runs: []
---

# PR #405: [#207] Ask the owner about open requirements and changes of the scope

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-28T06:16:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/405

## Problem

`workflow-auto` took the recommended answer for each question that had one (#207). So a run could make up a requirement, leave the agreed plan, or apply a finding that changes the scope, and then merge that.

## Change

No release.

Rule texts only:

- `workflow-manual` asks the owner in three more cases: the issue leaves a requirement open, the work must depart from the plan, or a finding changes the scope. When the owner does not allow a departure, the work keeps to the plan.
- `workflow-auto` has one row for each case. It holds the ticket, and its comment gives the question.
- `REVIEW-LOOP.md` keeps the one definition: a change of the scope is a fix that the issue and the plan do not ask for (a new dependency, a published contract, the constitution, or other work).
- `REFERENCE.md`: when the issue can do without such a change, the finding is rejected and needs its own ticket. When it cannot, the owner is asked, after the other findings of the round are fixed. The questions of `/speckit-clarify` go to the owner. All open questions are asked at once.
- How a ticket is held for such a finding: `workflow-auto` finishes the round for the other findings, with no new review of them. It posts the comment before the commit, because that comment is the only record of the finding. The thread stays open.
- How it goes on: a resume, and the start of a ticket with no branch, reads all these comments and settles each finding first. Only an answer of the owner counts, only for the finding that it answers, and only after the newest comment that lists it. The comment numbers the findings. Then the reviews run again. With no answer, `workflow-manual` asks, and `workflow-auto` does not start the ticket.
- `PR-REVIEW-LOOP.md`, `resume.md` and `EXPORT.md` have the matching points.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1010 tests, 966 pass, 0 fail, 44 skipped.
- No test changed.
- The cases, followed in the texts: an open requirement, a question of `/speckit-clarify`, a departure in Step 4 and a finding with a new dependency each reach their own row, above "Any other choice". In a round with a repair and a change of the scope that the issue needs, the repair is fixed first, and then the owner is asked; `workflow-auto` posts the comment, commits the repair and holds the ticket.

CI runs the tests on Windows and Linux.

Not checked: a real run that meets one of these cases, such as a hold in a round with both kinds of findings, or a resume after an answer to only some of the numbers.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: three cases go to the owner: an open requirement, work that departs from the plan, and a finding that changes the scope. `workflow-auto` holds the ticket. One definition, and the other files point to it.
- Difference: Codex and Copilot move the definition to `REFERENCE.md`. The plan keeps it in `REVIEW-LOOP.md`, where it is today. Copilot adds a test on the words of the rules; the plan does not, because such a test only repeats the text.
- Taken from the plan review: no exception for a wide permission in the chat (both); a repair of the code is not a change of the scope (Codex); the question comes before the issue text is filled in (Codex); what happens in a round with both kinds (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: asking about work that the issue can do without. Such a finding is rejected, because otherwise each side finding would hold a ticket (early review, `code-review`). Also dropped: going on with the loop while a finding waits for the owner, with the finding kept in a `not applied:` line. It needed too many exceptions (review rounds 3 to 7).

## Review rounds

Review round (`code-review`, Codex, Copilot): 17 rounds, last result Codex `needs-attention` (one repeat of a rejected finding), Copilot `needs-attention` (two repeats), `code-review` three findings on wording, all fixed, ended because no finding changed a requirement or a contract. Rejected findings: Codex: step 6 of the PR review loop does not say that a held finding ends its reviews: Step 5 says it for both steps; Copilot: an answer that came before the hold comment is ignored: The comment asks the question, so an answer to it cannot come before it; Codex: the order between the hold comment, the commit and the exit from the worktree is not given: The rule says it, the comment first, then the commit, the push and the replies, and the ticket is held at the end of the round; Copilot: workflow-auto can add a doubtful finding by itself, as the recommended option: The rule for a change of the scope holds the ticket also when the run cannot tell; Copilot: a plan in full can be too long for a comment: No plan came near the limit of GitHub, and a write that fails stops the step; code-review: a decision for the same case can be followed again and again: This is so on main, where a decision holds until the next hold comment; Codex: a push or a reply that fails after the hold comment leaves the round unfinished: Such a failure stops the ticket on main too, and the report names what is left; Copilot: an answer with a number that no comment lists has no rule: It answers no finding, so the finding has no answer and is asked again; Copilot: the reviews of a pushed head are lost when the ticket is held: A resume goes through the PR review loop again, which reads every review and thread; Codex: a collaborator who is logged in counts as the owner in workflow-manual: This is a project of one person, and each rule on the owner's login reads it this way on main; Copilot: a resume does not say what happens to fixes that are not committed: A resume with changes in the worktree stops already; Codex: the owner answers in the moment in which the run posts the comment again: This is a matter of seconds, and the owner removes the label only after the answer; Copilot: more scope is not named in the plan as a departure: The issue leaves each departure from the agreed plan to the owner, and a detail that the plan leaves open is none; Copilot: an answer is too old when a later hold for another reason lists the finding again: That comment lists only the findings that wait for an answer; Copilot: the rule that an export PR rejects a finding on other work is not in the plan and does not ask the owner: The plan has it, and an export PR holds only files that the command wrote; Copilot: the stop list asks about another approach and a plan review does not: The stop list and Step 4 hold after the plan is agreed, and a plan review comes before that; Copilot: the hold comment cannot be posted: A write to GitHub that fails stops the step, and the commit comes after it; Copilot: two rules say which answer counts: The skill points to the one rule in the reference for a change of the scope; Copilot: the text does not say that an open thread blocks the merge: The merge gate and the branch rules refuse an open thread already, in both skills; Copilot: a finding that is rejected because it needs its own ticket leaves no trace: The step after each merge makes tickets from such findings, and the PR body lists each one; Copilot: the end rules of the PR review loop have no state for a ticket that is held: The hold ends the work on the ticket, not the loop, and the reviews run again after the answer; Copilot: put the words 'in doubt, ask' in the definition too: One place says who decides and what to do in doubt, and the definition points to it; Copilot: say what wins when a fix restores a requirement and also changes a contract: Only a fix that does nothing but restore is a repair, so any other one is a change of the scope; Copilot: say that an open line stops the merge: The ticket is held before the merge, and a manual run asks at once; Copilot: a loop could end with a held finding and merge: The ticket is held at that point, before any merge; Copilot: the exception for a change of main does not say that a finding that the issue can do without is rejected first: The sentence points to the text below, which starts with that case; Copilot: nothing shows which hold comment is about a review finding: The comment lists the finding; Copilot: a gap that shows only in the spec has no stop: A requirement that the issue leaves open is a question at any time, and the questions of speckit-clarify go to the owner; Copilot: in a plan review, another approach to the same requirements must be a question when the owner approved the approach: The plan is still under review there, and what the issue asks for is a requirement; Copilot: each new row of workflow-auto must say how a decision comment resumes it: Each ticket in that file says how a decision comment is read, for every row; Copilot: a repair that also changes a contract has no rule: a change of the scope is only a fix that the issue and the plan do not ask for, so a repair is none; Copilot: a finding that needs its own ticket can get lost: the PR body names it under State, and workflow-auto makes the ticket after the merge; Copilot: the text does not say what a held finding does to the end conditions: a not applied line already makes the finding open, and no loop ends with an open finding.
PR review: 1 round (Copilot: no open issues, one request to try a hold and a resume in a real run. CodeRabbit: one minor finding, rejected). Rejected findings: Copilot: try a hold with mixed findings and a resume after a partial answer: cannot be checked here, named under Not checked; CodeRabbit: say that a finding is settled only with an owner's answer and its recorded outcome: the commit, the plan change and the entry are made only after the answer, and the next sentences say what happens with none.

## State

Nothing is left open.

Closes #207

***

**Comment** by `coderabbitai[bot]`, 2026-12-28T06:16:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/405#issuecomment-8141266065

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>16a77</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `16a77`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"16a773b66a376a362a6454364160658afb543a95","coveredCommitId":"16a773b66a376a362a6454364160658afb543a95","kind":"reviewed"} -->

The workflow now pauses for owner decisions on unresolved requirements and scope changes. One settlement instruction could be read inconsistently, although an explicit requirement for an owner answer limits the risk. Mergeability risk is low, with a small wording clarification advisable.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Workflow guidance now defines scope changes and requires owner decisions for open requirements, plan departures, and scope-changing findings. It also specifies how review rounds and automated workflows hold, record, and resolve pending decisions.

**Changes: Workflow owner decisions**

|Layer / File(s)|Summary|
|:---|:---|
|**Define scope changes and classify findings** <br> `.claude/skills/workflow-common/REVIEW-LOOP.md`, `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-common/EXPORT.md`|The review guidance defines scope changes and identifies findings that need owner input. Findings that request other work, or that the owner leaves out, are rejected.|
|**Resolve requirements and plan departures** <br> `.claude/skills/workflow-manual/SKILL.md`, `.claude/skills/workflow-common/REFERENCE.md`|The manual workflow and Spec Kit guidance ask the owner to resolve open requirements and plan departures. Approved scope changes are recorded before changes to the spec and code.|
|**Hold review rounds for scope decisions** <br> `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`, `.claude/skills/workflow-manual/SKILL.md`|The review rules distinguish scope findings that need owner approval from other findings. They specify which review threads remain open and when the round stops.|
|**Record and settle automated scope decisions** <br> `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-manual/resume.md`|The automated workflow adds hold outcomes and numbers pending scope decisions in its wait comment. It proceeds only after a qualifying owner decision follows the newest matching wait comment.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"16a773b66a376a362a6454364160658afb543a95" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#207`] Ask the owner about open requirements and changes of the scope" matches the main change. The PR adds owner decision handling for open requirements, plan departures, and scope-changin… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#207`] Ask the owner about open requirements and changes of the scope" matches the main change. The PR adds owner decision handling for open requirements, plan departures, and scope-changing review findings. workflow-manual asks the owner, and workflow-auto holds the ticket. The linked issue `#207` requests the same behavior. The title is specific and omits only secondary details such as the review-loop and resume updates.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=405)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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



<!-- internal state start -->


<!-- [left out: 13444 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-28T06:20:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/405#issuecomment-8141362933

On the review of `16a773b`:

- CodeRabbit, "Clarify that settlement requires both an owner answer and its recorded outcome": rejected. The commit, the change of the plan and the `rejected:` entry are made only after the owner's answer, and the next sentences say what happens with no answer.
- Copilot, a real run of a hold with mixed findings and of a resume after a partial answer: this cannot be checked here. The PR body names it under "Not checked:".

***

**Review (COMMENTED, on commit `16a773b66a376a362a6454364160658afb543a95`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-28T06:19:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/405#pullrequestreview-6526663305

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The gates governing unattended merges lack real-run validation, requiring owner verification of mixed-finding holds and partial-answer resumes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #207 by requiring owner decisions for open requirements, departures from the agreed plan, and necessary scope-changing findings. Changes are limited to workflow instructions; no plugin runtime changes or release.

**Changes:**
- Adds owner-question gates to manual workflows and explicit hold cases to automatic workflows.
- Clarifies scope-change handling and how mixed review rounds pause.
- Requires finding-specific owner answers before held work resumes.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Adds owner-question gates and plan-departure handling. |
| `.claude/​skills/​workflow-manual/​resume.md` | Requires settling held findings before resuming. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Defines scope changes and rejection handling. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Details clarification, hold, and resumption procedures. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Keeps held threads open and pauses further reviews. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Rejects unrelated work in export PRs. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Adds hold cases and finding-specific decision handling. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `16a773b66a376a362a6454364160658afb543a95`)** by `coderabbitai[bot]`, 2026-12-28T06:20:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/405#pullrequestreview-6526670848

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /><img width="136" height="16" alt="Additional comments" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li><div><strong>Clarify that settlement requires both an owner answer and its recorded outcome.</strong></div>
<div><code>.claude/skills/workflow-common/REFERENCE.md</code>, lines <code>387–390</code> · <strong>Functional Correctness</strong> · <strong>Minor</strong> · <strong>Low value</strong></div>
<div>The settlement sentence names only a commit, plan, or <code>rejected:</code> entry, although the following text explicitly prevents starting without an answer. State both conditions together so the settlement definition cannot be mistaken for an exception to the owner-answer requirement.</div>
<!-- cr-comment:v1:3e1b37769516a79eb0f8fa8d --></li>
</ol>

</dd></dl>

</details>

</dd></dl>

<h6>
<details>
<summary><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="12" height="12" align="absmiddle" alt=""></picture> Review info</summary>
<dl>
<dd>
<br>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</summary>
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
- **Run ID**: `c76592ac-1e8a-4d1d-8b88-8cae74573338`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 226ca569eb66978205713fad4966a3f20f3eee3b and 16a773b66a376a362a6454364160658afb543a95.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 7</summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/EXPORT.md`
* `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/REVIEW-LOOP.md`
* `.claude/skills/workflow-manual/SKILL.md`
* `.claude/skills/workflow-manual/resume.md`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=1b21405e-c677-4ed5-9664-eb8118b27c18 attempt=d1a711d3-e439-4ace-bae6-bff2ec2c5d1a batch=1/1 -->
