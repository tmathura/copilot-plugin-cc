---
kind: "pull"
number: 214
title: "[#183] End a review loop when no finding changes a contract"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-22T07:21:48Z"
updated_at: "2026-12-22T08:39:29Z"
closed_at: "2026-12-22T08:39:24Z"
merged_at: "2026-12-22T08:39:24Z"
merge_commit: "5563c0106032d90cbbe352abf14ce55f0d4158b9"
head: "feature/183-end-review-loop-early"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/214"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,92]
version_set: null
release_runs: []
---

# PR #214: [#183] End a review loop when no finding changes a contract

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T07:21:48Z, https://github.com/tmathura/copilot-plugin-cc/pull/214

## Problem

The Codex and Copilot loop ended only when every reviewer approved, or when every finding left was rejected before. Late rounds keep finding points in text that the round before added, so a loop could run for very many rounds, and `workflow-auto` has no cap. The rule "wording only, from round 3 on" limited only `code-review` and the docs check. See #183.

## Change

Workflow text and one test. No file under `plugins/copilot/` changes, so this is not a release.

- **New end rule** in `REVIEW-LOOP.md`: a loop also ends when no finding of the round changes a requirement, an acceptance criterion, a decision, the scope, a published contract or an output shape. The fixes are applied and the checks run first. The three end conditions are tested in a fixed order.
- **When it does not hold:** a reviewer that was ready gave no report, the round leaves a `not applied:` line, or `HEAD` moved while the commits were reviewed.
- **Who decides:** `workflow-manual` asks **End the loop here (Recommended)** / **Run one more round**. `workflow-auto` ends the loop and lists the findings under "To verify".
- **Existing tests:** in the reviews that the rule covers, a fix that changes a test on `origin/main` needs the owner's answer first. Under `workflow-auto` the ticket is Not done.
- **The record** of the round ends with `loop ended: no finding changed a requirement or a contract`. A resume does not open that loop again. For a round commit, the line counts only when the commit sits on the reviewed head and holds only changes that its findings explain.
- **Scope of the rule:** the plan review, the code review round, and the Codex and Copilot round of the PR review loop (step 4). Not the bot PR review loop.
- The rule "Later rounds take substance only (from round 3 on)" is removed.
- `docs/development.md` steps 1, 7 and 9 say the same in short.

**Where the new rule would have ended the longest past loops.** Judged by reading the round records:

| Ticket and PR | Rounds that ran | The new rule ends it at | Why there |
| --- | --- | --- | --- |
| #105, PR #106 | 25 | round 3 | The round changed only a test, one that the branch itself had added. Rounds 8 on reviewed new requests of the owner, so they would have been a new loop. |
| #99, PR #100 | 14 | round 2 | The round changed only wording. |
| #162, PR #212 | 102 round commits (its PR body says 103 rounds) | round 70 | The round changed one docs sentence to match the code. |

The records of the first two are in their squash commits on `main` (960d3c1 and 60f6f3f). The round commits of #212 are not on `main`, only on the head of that PR, so it is an addition to what the issue asks. The next longest loops (#85, #88 and #174) ran 9 rounds and were not judged.

## Testing

Ran locally on Windows, on the content of the last commit:

- `npm test`: 622 tests, 580 passed, 0 failed, 42 skipped. One test is new: `collect-rejected.mjs` prints only the `rejected:` entries, and leaves out the other lines of the round record.
- `npm run build`: passed.
- `npm run check-version`: "All version metadata matches 1.0.26."
- `claude plugin validate .`: passed.

The code review loop of this ticket ended by the new rule in round 6. That is the one real use of it so far.

CI ran the build and the tests on Ubuntu, macOS and Windows, and passed on 0c711c7. The macOS job got a runner only on its third try, after GitHub cancelled it twice before it started.

Not checked:

- No test covers the end rule itself. It is a judgement that Claude makes from the text, not code.
- The question of `workflow-manual`, a resume after the end line, and the refused change of an existing test were read, not run.

## Plan comparison

- **Plans:** Claude and Codex. Copilot's blind plan is missing: its call failed twice, because Copilot CLI 1.0.122 started a search tool named `rg`, which the plugin does not allow in a read-only run. The plan reviews by Copilot worked, with a prompt that names the tools to use.
- **Agree:** both change only the workflow text. The end conditions become an ordered list in `REVIEW-LOOP.md`, the wording-only rule goes, `workflow-manual` gets the question, `workflow-auto` gets the answer, and the end line goes in the record that the round already has. Neither adds a script for the rule, because it is a judgement.
- **Differ:** Codex takes past loops only from the squash bodies on `main`. Claude also shows #212, the longest one, apart and with its source, because its round commits are only on its PR head. Claude adds one test that the collector leaves the new lines out.
- **Taken from Codex:** an empty round commit when only the end line is new, and the end rule for the Codex and Copilot part of PR review loop step 4 with the later steps unchanged.
- **Plan review (Codex, Copilot):** 14 rounds, last result: both approve.
- **Options dropped:** a script that tests the rule (it is a judgement), a cap on rounds (not asked for), and rules on what a later round does with a `not applied:` line (#180 owns them).

Dropped after planning: a comparison of `git diff HEAD` before the record (round 4). It stopped the early end after each update of `fix.md`, missed new files and earlier edits, and left a gap before the commit. A check of the round commit replaced it in round 5.

## Review rounds

Review round (`code-review`, Codex, Copilot): 6 rounds, last result Codex needs-attention (1 finding, fixed), Copilot needs-attention (1 finding, rejected before), `code-review` 3 findings (fixed), ended because no finding changed a requirement or a contract. No reviewer read the fixes of round 6 before this PR was opened. Rejected findings:

- code-review: a fix for a bug that no requirement names can skip a second local review: the issue defines the end rule this way, and the bot reviewers still review the pushed fix.
- code-review: without the wording-only rule, PR review loop step 5 can repeat on wording points: the issue asks to remove that rule, and it applies the new end rule to step 4 only.
- code-review, and Copilot again in round 6: a `not applied:` line is not carried to later rounds or to the PR body: #180 owns that, on `main` a skipped finding leaves no record at all, and the merge still needs each finding fixed or rejected.
- Codex: a resume can post a PR reply twice when the run stopped before the thread was resolved: `main` behaves so today, and this ticket does not change step 7 of the PR review loop.
- Copilot: a bot finding can change an existing test without the question: the issue leaves the bot PR review loop out of this rule, and `main` does not ask there today.
- Codex: a test that this branch added is not protected by the existing-test question: the agreed plan defines an existing test as one that `origin/main` has, and a test of the branch is part of the change under review.
- code-review: a refused fix can keep PR review loop step 4 repeating: the issue says that a `not applied:` line blocks the new end condition, and #180 owns what a later round does with it.
- code-review: a reviewer that fails in each round blocks end condition 3 for good: on `main` a failed call blocks the end in the same way, because it never counts as approve.
- Codex: a resume can run PR review loop step 4 again when the run stopped before the commit of step 5: no record says then that step 4 ended, running it again is the safe side, and the issue protects only a loop whose record has the end line.
- Codex: a PR review loop round whose fixes are undone in step 4 has nothing to commit, so its end line is lost: `main` stops at the same commit today, and without the line a resume only runs the review again.
- Copilot: PR review loop step 4 can end after `HEAD` or the working tree changed: the issue asks for the head check only in a round that reviews commits, and step 5 and the bot reviewers still review the final change.

PR review: 2 rounds, ended on 0c711c7 with no open finding. Copilot: no findings in both rounds, approval recommended. CodeRabbit: round 1, 1 finding, fixed (a resume skipped the loop without the tests that say if the end line counts). Codex, Copilot and `code-review` found nothing in that fix. Round 2, no actionable comments. Rejected findings: none.

## State

The work is complete. Left open:

- **A known risk of the rule:** the last fixes of a loop that ends this way get the checks and the bot reviewers, but no second local review. That holds also for a fix of a bug that no requirement names.
- Step 5 of the PR review loop (`code-review` on the fixes) still has no early end.
- #180 owns the full form of the round record, and what a later round does with a `not applied:` line.

Closes #183

***

**Comment** by `coderabbitai[bot]`, 2026-12-22T07:22:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#issuecomment-7941186851

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>0c711</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `0c711`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"0c711c7faf36e08f4f3da9d6b76e676133acdced","coveredCommitId":"0c711c7faf36e08f4f3da9d6b76e676133acdced","kind":"reviewed"} -->

The change lets eligible review loops end after fixes and checks while retaining safeguards for incomplete reviews, unapplied findings, moved commits, and existing-test changes. No concrete merge-blocking defect is established, although the stopping and resume flows lack executed behavioral coverage.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The review workflow adds an ordered stopping condition for rounds with no requirement or contract changes. It updates round records, resume rules, manual and automatic workflow guidance, development documentation, and a test for collecting rejected findings.

**Changes: Review loop**

|Layer / File(s)|Summary|
|:---|:---|
|**Stopping conditions and applicability** <br> `.claude/skills/workflow-common/REVIEW-LOOP.md`|The review loop defines three ordered stopping conditions and documents where the new condition applies, its exceptions, and how completed loops affect resumes. The wording-only rule is removed.|
|**Round records and range selection** <br> `.claude/skills/workflow-common/REVIEW-LOOP.md`|Round records include `not applied:`, `head moved:`, `reviewed head:`, and `loop ended:` entries. Code-review range selection and empty-commit behavior account for those entries.|
|**Workflow guidance and validation** <br> `.claude/skills/workflow-manual/SKILL.md`, `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`, `.claude/skills/workflow-common/REFERENCE.md`, `docs/development.md`, `tests/collect-rejected.test.mjs`|Manual and automatic workflows apply the updated stopping rules. Shared review guidance and development documentation describe the changes. The test checks that rejected-finding collection excludes other round-record lines.|

<!-- change_assessment_start -->




**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"0c711c7faf36e08f4f3da9d6b76e676133acdced" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#183`] End a review loop when no finding changes a contract" matches the main change. The PR adds a new ordered end condition to the review-loop docs and workflow skills. That condition end… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Issue `#183` is the only directly linked issue, and its requirements are workflow text plus one test. Checked in head `REVIEW-LOOP.md`: (1) an ordered list of end conditions, with the rejected-earlier t… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | The changed files named in the change summary are the workflow files that the issue names: `REVIEW-LOOP.md`, `workflow-manual/SKILL.md`, `workflow-auto/SKILL.md`, `docs/development.md` (steps 1, 7, 9)… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#183`] End a review loop when no finding changes a contract" matches the main change. The PR adds a new ordered end condition to the review-loop docs and workflow skills. That condition ends a round when no confirmed finding changes a requirement, acceptance criterion, decision, scope, published contract, or output shape. The title is specific and concise. It names the issue number, the action, and the trigger. It omits the other change types (requirement, scope, output shape), but the contract case is a real and central part of the change, so the title is not misleading or overly vague.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

Issue `#183` is the only directly linked issue, and its requirements are workflow text plus one test. Checked in head `REVIEW-LOOP.md`: (1) an ordered list of end conditions, with the rejected-earlier test first, the approval test second, and the new no-requirement/contract test third, run after fixes and checks and before the record; (2) a 'No requirement or contract change' section that covers plan review, the code review round, and PR review loop step 4, and excludes the bot PR review loop; (3) the definition covers requirements, acceptance criteria, decisions, scope, published contracts and output shapes, counts an unclear finding, counts a code finding that breaks one of these, and excludes test-only and wording-only fixes; (4) the not-true conditions: a ready reviewer with no report, a `not applied:` line, and a `HEAD` that moved in a commit review; (5) the end line `loop ended: no finding changed a requirement or a contract` in the round record, and a resume rule that does not reopen a loop with a counting end line; (6) the existing-test rule. `.claude/skills/workflow-manual/SKILL.md` asks the question in its list of user questions. The `workflow-auto` answer row (per the change summary) ends the loop and lists findings under 'To verify'. The wording-only rule ('Later rounds take substance only') is absent from head `REVIEW-LOOP.md`. The PR body contains the past-loop table for `#105/`#106, `#99/`#100 and `#162/`#212, as the issue asks. The new test `tests/collect-rejected.test.mjs` covers the collector behaviour. Not independently verified: the reported test, build, check-version and `claude plugin validate` results, and the round-number claims in the table, because I did not run commands or read the round records. Those are author-reported. No coding requirement is unmet on the evidence read.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The changed files named in the change summary are the workflow files that the issue names: `REVIEW-LOOP.md`, `workflow-manual/SKILL.md`, `workflow-auto/SKILL.md`, `docs/development.md` (steps 1, 7, 9), and the new collector test. The changes to `PR-REVIEW-LOOP.md` (step 5 repeats on new evidence; 'no finding open at merge' wording) and to `REFERENCE.md` (wording-only findings are no longer rejected by that label; optional end-line note in the PR body template) are not listed in the PR body. They relate to removing the wording-only rule, which the issue requires, and I did not read their diffs. No change was shown to be unrelated to `#183`. The step 5 repeat change does not add an early end, which the PR body states is unchanged. The PR body should list the `PR-REVIEW-LOOP.md` and `REFERENCE.md` edits so reviewers can see them.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=214)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `705ccf69-f5bc-43a3-9147-a20b9a35fe6a`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between b75434dbfbcbca28808f0b8752732a10d937cc47 and 0c711c7faf36e08f4f3da9d6b76e676133acdced.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-common/REVIEW-LOOP.md`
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


<!-- [left out: 16092 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-22T08:24:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#issuecomment-7943157929

@coderabbitai review

***

**Comment** by `tmathura`, 2026-12-22T08:29:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#issuecomment-7943341028

workflow-auto: made draft

***

**Comment** by `tmathura`, 2026-12-22T08:29:10Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#issuecomment-7943341807

workflow-auto: waits for the owner

**Reason:** the required check `CI (macos-latest)` did not run on 0c711c7. GitHub had no free macOS runner, so it cancelled the job after 15 minutes, twice (the first run and the one rerun that the workflow allows). Its message: "The job was not acquired by Runner of type hosted even after multiple attempts". No step of the job started, so no test failed.

Everything else is ready: both review loops ended with no open finding, the Ubuntu and Windows jobs and CodeQL passed, and no review thread is open.

**Decision needed:** may the macOS job run again?

- **Run it again (recommended):** `gh run rerun --job 157473673761`, best when GitHub has macOS runners again. When it passes, the PR can merge.
- **Wait,** and decide later.

Please answer with a comment that starts `decision:`, then remove the `question` label from #183. Only a comment by the owner counts. `/workflow-auto 183` then goes on from here.

***

**Comment** by `tmathura`, 2026-12-22T08:35:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#issuecomment-7943583201

workflow-auto: resumed

***

**Review (COMMENTED, on commit `b75434dbfbcbca28808f0b8752732a10d937cc47`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-22T07:24:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#pullrequestreview-6454958472

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the early-stopping workflow changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Adds an early stopping rule for local review loops when no finding changes a requirement or contract, addressing #183 without changing plugin runtime code.

**Changes:**
- Defines ordered end conditions, safeguards, and resume behavior.
- Adds manual confirmation and automatic stopping with “To verify” reporting.
- Removes the wording-only rule and tests round-record filtering.

| File | Description |
| ---- | ----------- |
| `tests/​collect-rejected.test.mjs` | Checks that unrelated round-record lines are excluded. |
| `docs/​development.md` | Aligns the workflow summary with the new rule. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Adds confirmation, head tracking, and resume guidance. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Defines stopping conditions and removes the wording-only rule. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates finding handling and PR reporting. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Applies the rule to the inner Codex and Copilot loop. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Adds automatic stopping and findings reporting. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `b75434dbfbcbca28808f0b8752732a10d937cc47`)** by `coderabbitai[bot]`, 2026-12-22T07:30:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#pullrequestreview-6455031921

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /><img width="37" height="16" alt="Minor" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li>Apply the end-line validity tests before skipping a resumed code review.<!-- actionable-inline:5a4af0d8aa6c1cdc7594678789cb1770f84c96c45136f850fbf3985196c45d3d --></li>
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
- **Run ID**: `104f5afe-4e83-4c83-9c18-94247ad79fb6`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between b247c8a0260830c4d3d3db3fc8fa4c9809a6d67f and b75434dbfbcbca28808f0b8752732a10d937cc47.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 7</summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/REVIEW-LOOP.md`
* `.claude/skills/workflow-manual/SKILL.md`
* `docs/development.md`
* `tests/collect-rejected.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=9e34edc6-5429-4aa4-b5dd-381f7b746c12 attempt=5aefb8e6-04ee-4a96-8bef-4360dfb89c5c batch=1/1 -->

***

**Review (COMMENTED, on commit `0c711c7faf36e08f4f3da9d6b76e676133acdced`)** by `tmathura`, 2026-12-22T07:34:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#pullrequestreview-6455085159

_(empty)_

***

**Review (COMMENTED, on commit `0c711c7faf36e08f4f3da9d6b76e676133acdced`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-22T07:37:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#pullrequestreview-6455127489

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Human validation is needed because changes to unattended review stopping behavior were inspected but not exercised across the manual end-loop prompt, resume/head checks, and existing-test refusal paths.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>

***

**Review thread on `.claude/skills/workflow-common/REVIEW-LOOP.md` line 111 (resolved)** by `coderabbitai`, 2026-12-22T07:30:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#discussion_r5013226848

<!-- coderabbit-ai-generated:v1 -->

**<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/amber-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minor** · **Functional Correctness** · **Quick win**

**Apply the end-line validity tests before skipping a resumed code review.**

The Resume section and `workflow-manual/SKILL.md:91-93` skip a loop whenever its record has the end line. Neither applies the two tests required at REVIEW-LOOP.md:106-111: the reviewed SHA must be the round commit's parent, and every change in that commit must be explained by its findings. Consequently, “the same tests as a resume” points to tests the resume instructions do not state.

If `workflow-commit` stops on a question and HEAD moves before the round commit, a resumed run can skip Step 7 despite the parent mismatch. An unexplained owner edit inside the round commit can likewise bypass the required next round. Those changes reach Step 8 without local round review, although bot review and Step 9 checks still run.

Add both validity tests to the code-round Resume bullet, and make the manual shortcut conditional on an end line that counts. On a parent mismatch, review the whole branch; on an unexplained change, run the checks and then another round. Keep these conditions scoped to code rounds rather than requiring a reviewed SHA for plan-review records.

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/folders-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/folders.svg" width="16" height="16" align="absmiddle" alt=""></picture> Affects 2 files</summary>
<dl>
<dd>
<br>

- `.claude/skills/workflow-common/REVIEW-LOOP.md#L104-L111` (this comment)
- `.claude/skills/workflow-manual/SKILL.md#L91-L93`

</dd>
</dl>
</details>

<!-- consolidated_sites_start -->
<!--
<consolidated_sites>
<site>
<role>anchor</role>
<file>.claude/skills/workflow-common/REVIEW-LOOP.md</file>
<line_range>104-111</line_range>
</site>
<site>
<role>sibling</role>
<file>.claude/skills/workflow-manual/SKILL.md</file>
<line_range>91-93</line_range>
</site>
</consolidated_sites>
-->
<!-- consolidated_sites_end -->

<!-- fingerprinting:phantom:triton:mongoose55 -->

<!-- cr-indicator-types:potential_issue -->

<!-- cr-comment:v1:799e23e72c5f265bc2500783 -->

<!-- This is an auto-generated comment by CodeRabbit -->

✅ Addressed in commit 0c711c7

***

**Reply in the thread** by `tmathura`, 2026-12-22T07:34:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/214#discussion_r5013268227

Fixed. The Resume section now says that the end line must count, and that a resume of a code review round first makes the two tests: the parent of the round commit, and what the commit holds. `workflow-manual/SKILL.md` says "an end line that counts" too. The tests stay with code review rounds only.
