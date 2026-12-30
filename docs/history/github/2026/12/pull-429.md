---
kind: "pull"
number: 429
title: "[#193] Give the resume a table of where each state goes on"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-29T17:08:49Z"
updated_at: "2026-12-29T17:16:17Z"
closed_at: "2026-12-29T17:16:08Z"
merged_at: "2026-12-29T17:16:08Z"
merge_commit: "b63e5f456082aa7cfc35b326b9a8bde22c992046"
head: "feature/193-resume-from-state-table"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/429"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,83]
version_set: null
release_runs: []
---

# PR #429: [#193] Give the resume a table of where each state goes on

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-29T17:08:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/429

## Problem

A resume looked at `git status`, `git log` and the PR, and each session guessed the step from that (#193).

## Change

No release.

- `resume.md` has a table of states. The first row that fits wins, and the run says which row it took. A state with no row stops and asks.
- A second table holds the states of each planning mode. It points to the rules in the other files.
- A review page that was built and not committed is committed with no new build: `review-rounds.mjs current <folder> --disk` says if it is current.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1086 tests, 1042 pass, 0 fail, 44 skipped.
- New tests in `tests/review-rounds.test.mjs` for `--disk`: a page that is not committed, a missing page, a link, a page with no marker, an invalid verdict, a file that cannot be read. They fail without the change.

CI runs the tests on Windows and Linux.

Not checked: a real resume of a ticket in each state. The rows were walked through by reading only, one state for each row:

| State | Row |
| --- | --- |
| a change in a file of another ticket, also next to an open merge of `main` | 1 |
| changed plugin files, no planning folder | 2 |
| a merge of `main` that is not committed | 3 |
| two round entries that are not committed | 4 |
| only the review page is not committed | 5, then the table again |
| one entry `PR review round 1` after three code rounds | 6 |
| a new branch with no folder and no comparison | 7, the start of Step 4 |
| a bug ticket with `assessment.md` and no `fix.md` | 7, Step 4 |
| a plan-mode ticket with one of three files changed | 8, Step 4 |
| commits, the review has not ended, also after a merge of `main` | 9 |
| the review ended, no PR, or only a closed one | 10 |
| round commits that are not pushed, open PR | 11, then the table again |
| everything pushed, open PR | 12 |

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: a table in `resume.md`, the first row that fits, one line that names it, and a stop when none fits. A review page that is current already is committed with no new build.
- Difference: Copilot CLI tests the words of the table. The plan walks through one state for each row and writes the result in the PR.
- Taken from the plan review: the stops come before each row that acts (Codex); an entry must be the only one and have the next number (both); a bug ticket with `Mode: spec flow` never starts the fix (both); a `fix.md` that is partial stops (Codex); a plan that is ready goes to Step 4 (both); the head of the PR is compared (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: rows that repeat the rules of bug triage and of the plan review (they left out some of the cases). From an early review (`code-review`).

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 4 rounds, 26 findings that are not repeats, 20 fixed. The loop ended because no finding of round 4 changed a requirement or a contract.

Rejected findings:

- Codex: an upstream port that is marked as skipped goes on to the bug test: wrong, Step 5 reads `BUG-TRIAGE.md` first, which says to run no fix and no test for such a port. Raised in each round.
- Copilot CLI: a push also when the PR head has commits that `HEAD` lacks: wrong, the resume runs `workflow-branch` first, which takes these commits over, or stops when both sides have new ones. Raised in rounds 1 and 3.
- Copilot CLI: the stop for several round entries must count plan and analyze entries too: by design, a folder with no commit yet holds each round of the plan review and each analyze run as normal.
- Codex: a resume at the pushed head skips the draft check: wrong, Step 8 in `pr-and-merge.md` says that such a resume does this check at once.
- Codex: a lost plan is not written again when the ticket has a commit already: by design, the first commit comes after the work of the plan is done.
- Copilot CLI: a plan review that has not ended is skipped when the ticket has a commit already: by design, the first commit holds the rounds of the finished plan review.
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-29, head 446b2a5): Copilot (GitHub) no open issues (review 6548516614)

### CodeRabbit closing review (2026-12-29, head 446b2a5): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #193

***

**Comment** by `coderabbitai[bot]`, 2026-12-29T17:09:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/429#issuecomment-8193407100

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>446b2</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `446b2`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"446b2a5bb1d6498ba3e12d4c6f5f65a17d24d6c3","coveredCommitId":"446b2a5bb1d6498ba3e12d4c6f5f65a17d24d6c3","kind":"reviewed"} -->

The resume-routing and disk-page validation changes are mergeable after normal checks, with no concrete blocking risk established.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The resume workflow now uses decision tables to select a continuation point from repository state and ticket mode. The `review-rounds.mjs current` command adds a `--disk` option to check an uncommitted review page.

**Changes: Resume workflow**

|Layer / File(s)|Summary|
|:---|:---|
|**Route resumes by state** <br> `.claude/skills/workflow-manual/resume.md`, `.claude/skills/workflow-common/REFERENCE.md`|The resume instructions add tables that select the first matching continuation row and ask the user to report it. The reference instructions update the stop rule for plugin work without a planning folder.|
|**Check an uncommitted review page** <br> `.claude/skills/workflow-common/review-rounds.mjs`, `.claude/skills/workflow-common/REFERENCE.md`, `tests/review-rounds.test.mjs`|`current --disk` reads and validates the review page on disk. The reference instructions use its result to decide whether to commit the page, stop, or check the skill marker. Tests cover page validity and option parsing.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"446b2a5bb1d6498ba3e12d4c6f5f65a17d24d6c3" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#193`] Give the resume a table of where each state goes on" matches the main change. The PR adds a decision table to resume.md that selects the resume point by repository state and ticket m… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#193`] Give the resume a table of where each state goes on" matches the main change. The PR adds a decision table to resume.md that selects the resume point by repository state and ticket mode, and the linked issue `#193` requests this deterministic resume behavior. The title is slightly awkward and ends in a dangling preposition, but it names the primary change specifically. The changes to the review-page commit step and the new `current --disk` mode are secondary and not in the title, which is acceptable.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=429)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `f1dde682-e69d-480d-b564-19496b066075`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 1ca1c5fe8d8bb027b8e9a5f334482d31e604fd92 and 446b2a5bb1d6498ba3e12d4c6f5f65a17d24d6c3.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 4</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/review-rounds.mjs`
* `.claude/skills/workflow-manual/resume.md`
* `tests/review-rounds.test.mjs`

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


<!-- [left out: 11800 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `446b2a5bb1d6498ba3e12d4c6f5f65a17d24d6c3`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-29T17:12:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/429#pullrequestreview-6548516614

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the resume-routing and on-disk review-page validation changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Makes ticket resumes deterministic with ordered state tables and safe recovery of interrupted review-page commits. No plugin runtime changes or release.

**Changes:**
- Defines first-match resume routing, planning states, and stop conditions.
- Adds `--disk` validation to reuse current, uncommitted review pages.
- Tests on-disk freshness and invalid or unreadable page handling.

| File | Description |
| ---- | ----------- |
| `tests/​review-rounds.test.mjs` | Tests `--disk` validation and failure cases. |
| `.claude/​skills/​workflow-manual/​resume.md` | Defines resume tables and stop conditions. |
| `.claude/​skills/​workflow-common/​review-rounds.mjs` | Adds on-disk review-page validation. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Documents committing current pages without rebuilding. |
</details>

<sub>Review effort: Balanced</sub>
