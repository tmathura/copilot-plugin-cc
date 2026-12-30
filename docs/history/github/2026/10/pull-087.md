---
kind: "pull"
number: 87
title: "[#86] Judge review findings against the old behaviour"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-19T19:54:17Z"
updated_at: "2026-10-19T19:58:31Z"
closed_at: "2026-10-19T19:58:29Z"
merged_at: "2026-10-19T19:58:29Z"
merge_commit: "01197a528d7a3f6019131227e4ff983e55636cbc"
head: "feature/86-judge-review-findings-old-behaviour"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/87"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,101]
version_set: null
release_runs: []
---

# PR #87: [#86] Judge review findings against the old behaviour

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-19T19:54:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/87

## Problem
On PR #85 (ticket #82), `code-review` raised new points in 9 of 10 review rounds. Two of them were
reversals, and both came from accepting a finding that changed how the workflow behaved before the
ticket. `.claude/skills/workflow-common/REFERENCE.md` "Checking review findings" said only "Do not
check a rejected finding again in a later round". It did not say what counts as the same finding,
and it did not say to compare a finding with the old behaviour. The lesson lived only in a Claude
Code memory on one PC. See #86.

## Change
Only `.claude/skills/workflow-common/REFERENCE.md`, section "Checking review findings":

- A new rule, before the marks: check each finding against the behaviour before the ticket (what
  `main` does without this branch). Reject a finding that would change that behaviour, unless the
  issue asks for the change. If that behaviour is a real problem, the reason says so, so it can get
  its own ticket. A finding on what the issue asks for, or one that says the branch broke that
  behaviour, is checked as usual.
- The **confirmed** and **rejected** marks point to that rule.
- "Do not check a rejected finding again" becomes a repeat rule: a rejected finding that comes back
  with the same point (by meaning) and the same evidence is rejected again with the earlier reason.
  One with new evidence (the text it points at changed, a new case, or the issue now asks for the
  change) is checked again. If you cannot tell, check it again.

No other step changes: no round cap, and `code-review` still gets only a commit range. Not a
release: the change is outside `plugins/copilot/`.

## Testing
- `npm test`: 271 passed, 14 skipped, 0 failed.
- `npm run build`: clean (after `npm ci` in the new worktree).
- `npm run check-version`: all version metadata matches 1.0.14.
- `claude plugin validate .`: passed.
- `git diff --check`: clean.
- Read the section against six cases: a change the issue did not ask for (rejected), a change the
  issue asked for (checked), a repeat with the same evidence (rejected with the earlier reason), a
  repeat with new evidence (checked), a finding that the branch broke the old behaviour (checked),
  and a finding rejected as out of scope that comes back after the issue asks for it (checked).

CI runs the tests on Ubuntu, macOS and Windows.

## Plan comparison
- Claude, Codex and Copilot agree: change only REFERENCE.md "Checking review findings"; add the
  rule about the behaviour before the ticket; replace "Do not check a rejected finding again" with a
  same-evidence / new-evidence rule; no round cap, no change to what `code-review` gets, no other
  step. Not a release.
- Codex added `git diff --check` and trying the rules on example cases. Claude took both.
- Copilot suggested running `npm test` only if tests read REFERENCE.md. Claude keeps the full
  commands from REFERENCE.md "Commands".
- Claude added that the **rejected** mark covers a true finding that changes the old behaviour, so
  the marks do not contradict the new rule.
- The plan review (4 rounds, both approve) added: the repeat rule covers only rejected findings; a
  finding on what the issue asks for, or one that says the branch broke the old behaviour, is
  checked as usual; a real problem in the old behaviour is named in the reason, so it can get its
  own ticket; "same point" is judged by meaning; the issue now asking for the change counts as new
  evidence; when it is not clear whether the evidence is new, check again.

## Review rounds
Review round (`code-review`, Codex, Copilot): 3 rounds, last result approve per reviewer (Codex
approve in every round; Copilot approve in round 3; `code-review` with every finding left
rejected). Fixed: the rejected mark restated the rule without its exception; **confirmed** also fit
a true finding that the rule rejects; two names for one idea; the rule now comes before the marks;
the "cannot tell" fallback now covers the point too. Rejected findings:
- code-review: every repeat points at changed text: the issue asks for "the text changed" to count
  as new evidence; a round cap is out of scope.
- code-review: a root-cause fix on a bug ticket is rejected: a fix for the defect the issue names is
  a finding on what the issue asks for.
- code-review, Copilot: a real old defect is dropped: the PR body and Step 9 list rejected findings
  with reasons, and `workflow-auto` makes tickets from real problems outside the scope.
- code-review: an owner's comment is rejected: the section covers reviewer findings; an owner's
  request changes the scope.
- code-review: the baseline moves after a merge of `main`: a change on `main` to the cited text is
  new evidence.
- code-review: no mark for "cannot tell if the issue covers it": the **unclear** mark covers it.
- code-review: `docs/development.md` not updated (rounds 1 and 3): its summary stays true.
- Copilot: new code that builds on an old flaw: the new code is part of what the issue asks for.
- code-review: no place to find earlier reasons after a resume: the old rule needed the same; the
  review round commit bodies and PR replies keep the reasons.
- code-review: the loop end "rejected in an earlier round" adds a round: it changes the loop end
  rule, and the issue keeps the loops.
- Copilot: an exception for changed code or security findings: the issue asks for the rule as
  written; a changed-lines exception would remove the rule.
- code-review (round 3): "If you cannot tell" is vague: in the repeat paragraph it means "whether it
  is a repeat"; checking again leads to the normal marks.
- code-review (round 3): the issue exception is said twice: the two clauses cover different cases.
- code-review (round 3): both marks name the rule: without it, **confirmed** also fits a rejected
  true finding.
- code-review (round 3): "the rule above" is ambiguous: in this section it is the paragraph just
  above.
- code-review (round 3): "its own ticket" against fewer tickets: `workflow-auto` already adds work to
  a related open ticket first.

PR review: 1 round, done (Copilot: no findings; CodeRabbit: no findings).

Closes #86

***

**Comment** by `coderabbitai[bot]`, 2026-10-19T19:54:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/87#issuecomment-6275974900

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
- **Run ID**: `384ce959-25d9-4bc9-8fed-f3f53264d060`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between e4c72eaf4f07c4369b849180c08802ead775f392 and 6d7e16067b2872c4731e6a18dd9d7c964830b490.

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 1</strong></summary>
<dl>
<dd>

* `.claude/skills/workflow-common/REFERENCE.md`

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

The workflow reference now directs reviewers to compare findings with behavior before the ticket. It also defines when to reject a repeated finding and when new evidence requires another check.

**Changes: Review finding assessment**

|Layer / File(s)|Summary|
|:---|:---|
|**Finding assessment rules** <br> `.claude/skills/workflow-common/REFERENCE.md`|Reviewers now check findings against pre-ticket behavior on `main`. Findings that would change that behavior are rejected unless the issue requests the change. Repeated rejected findings are skipped only when their meaning and evidence are unchanged; new evidence triggers another check.|

<!-- change_assessment_start -->
**Priority:** ⬇️ Low

**Estimated code review effort:** 2 (Simple) | ~5 minutes

<!-- change_assessment_commit:"6d7e16067b2872c4731e6a18dd9d7c964830b490" -->
**Change:** Feature
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>6d7e1</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `6d7e1`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"6d7e16067b2872c4731e6a18dd9d7c964830b490","coveredCommitId":"6d7e16067b2872c4731e6a18dd9d7c964830b490","kind":"reviewed"} -->

The guidance distinguishes pre-existing behavior from requested changes and rechecks rejected findings when their evidence changes. Review-loop steps are unchanged, and no actionable merge-blocking risk remains.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly describes the main change: evaluating review findings against behavior that existed before the ticket.                                                                                  |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#86` requires rules in REFERENCE.md for pre-ticket behavior and for repeated findings. The change adds both rules. It rejects a finding that changes behavior before the ticket unless the issue re… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The whole-PR diff contains only the requested section in `.claude/skills/workflow-common/REFERENCE.md`. It adds no `code-review` round cap, no rejected-finding input to `code-review`, and no release o… |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0… |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#86` requires rules in REFERENCE.md for pre-ticket behavior and for repeated findings. The change adds both rules. It rejects a finding that changes behavior before the ticket unless the issue requests the change. It identifies real pre-ticket problems for a separate ticket. It rechecks findings with new evidence and rejects repeated findings with the same meaning and evidence by using the earlier reason. The change also preserves normal checking for requested behavior and branch regressions. The whole-PR diff changes only the specified section, so the review-loop steps remain unchanged.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The whole-PR diff contains only the requested section in `.claude/skills/workflow-common/REFERENCE.md`. It adds no `code-review` round cap, no rejected-finding input to `code-review`, and no release or unrelated workflow change. The edited repeat rule and its explanatory exceptions directly support issue `#86`.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0 files. (1 skipped: 1 unsupported.)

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


<!-- [left out: 8352 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `6d7e16067b2872c4731e6a18dd9d7c964830b490`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-19T19:55:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/87#pullrequestreview-5576961720

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused guidance changes satisfy #86’s requirements with no unresolved findings.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates shared review guidance for #86 to preserve pre-ticket behaviour and clarify when rejected findings should be reconsidered.

**Changes:**
- Checks findings against existing behaviour and the issue’s scope.
- Aligns confirmed and rejected marks with that rule.
- Distinguishes unchanged repeats from findings with new evidence, without changing other workflow steps.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Clarifies baseline checks and repeat-finding handling. |
</details>

<sub>Review effort: Balanced</sub>
