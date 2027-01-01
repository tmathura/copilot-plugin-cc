---
kind: "pull"
number: 533
title: "[#508] Stop a review with no changes before Copilot starts"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T14:38:13Z"
updated_at: "2027-01-01T14:51:58Z"
closed_at: "2027-01-01T14:43:52Z"
merged_at: "2027-01-01T14:43:52Z"
merge_commit: "dbe1445a8949f419532806260c0e82a1eea3a109"
head: "bugfix/508-stop-review-without-changes"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/533"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,66]
version_set: "1.0.73"
release_runs: ["v1.0.73"]
---

# PR #533: [#508] Stop a review with no changes before Copilot starts

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T14:38:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/533

## Problem

A review with no changes still started Copilot and made a job. That used Copilot's quota and time, and the answer was about nothing. `/copilot:review` even ended with exit code 0, as if there was a review.

## Change

- Both review commands look for a change after they know what to review, and before they make the job. This holds for each scope and for `--base`.
- With no change they end with an error: exit code 1, the text `Nothing to review: the working tree diff is empty.` (or the branch diff) on stderr, and no JSON. Copilot does not start, and no job is saved.
- A new file that the review skips, such as a binary file, still counts as a change. A new folder that is a git repo of its own does not.
- The git setting `diff.relative` has no effect on a review any more. With it on, a review from a subfolder did not see a changed file elsewhere in the repo when it looked for changes.
- The two command files tell Claude to pass on the error text.
- The review gate has no such check, because it also reviews Claude's last message.
- `docs/companion-cli.md` says what a script gets. The README has a row on the difference from the Codex plugin.
- Patch release 1.0.73, because it only fixes a defect.

Bug notes: [`.specify/bugs/508-stop-review-without-changes/`](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/508-stop-review-without-changes). Constitution Check: each principle is met or not relevant. Deviations in `fix.md`: two: the exact words of the new line in the command files, and the git option for `diff.relative`.

Upstream starts a review with no changes too. No code was taken from there.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- The tests of `npm test` passed, with 4 test files at a time (`node --test --test-concurrency=4 tests/*.test.mjs`), because this computer is slow: 1319 tests, 1276 passed, 0 failed, 43 skipped.
- 20 new tests. Ten run an empty review: both commands, each with a clean working tree, an unchanged branch (also with `--base`), the scope `auto`, and only a new nested git repo. One reads the command files. These 11 failed before the fix. Seven guard what must stay: a new text file, a new binary file and a tag with the name of the default branch are still reviewed, and the gate still runs in a repo with no changes. Two came from the code review (`diff.relative`); they failed before that fix.

CI runs `npm test` on Linux and Windows for the head of this PR. Both passed.

Not checked: how Claude passes on the message in a real session. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the place of the fix: `handleReviewCommand` makes the job before anything looks at the changes, so the check goes there, before the job. All three leave the review gate as it is, because it also reviews Claude's last message.
- Different: Codex and Copilot CLI end an empty review with exit code 0 and a new JSON object. Claude ends it with an error: exit code 1, the message on stderr and nothing on stdout. Taken: the error. The docs tell a script to look at the exit code, and exit code 0 means today that there is a review. With exit code 0, a script could take an empty review for an approval. The error also needs no new JSON form, and it is how a wrong scope ends today.
- Different: Codex and Copilot CLI collect the full review text before the job, and look at the number of files. Claude only asks git whether there is a change. Taken: Claude's, because an untracked folder that is a git repo of its own counts as a file there, but not as a change for the scope `auto`. The job also still shows the time that the collection takes.
- Taken from both: a test with only a skipped binary file, and a test that the review gate still runs in a clean repo.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex needs-attention, Copilot CLI approve, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex: with the git setting `diff.ignoreSubmodules=all`, a change of only a submodule pointer counts as no change: by design; the user tells git to hide such changes, and the review itself then reads 0 files and 0 bytes.
PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. Rejected findings: none.

### Copilot (GitHub) closing review (2027-01-01, head 73cb2bae): Copilot (GitHub) no open issues (review 6584000395)

### CodeRabbit closing review (2027-01-01, head 73cb2bae): CodeRabbit no actionable comments (no review id)

## State

A script that runs `review` on a branch with no change now gets exit code 1. Before, it got exit code 0.

Closes #508

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T14:38:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/533#issuecomment-8283373661

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `73cb2bae52b2169c0585a58bb4872f788a33fce4`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"73cb2bae52b2169c0585a58bb4872f788a33fce4","coveredCommitId":"73cb2bae52b2169c0585a58bb4872f788a33fce4","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Both review commands now check the selected target before creating a job. Empty targets return an error without starting Copilot. Git checks ignore `diff.relative`, and command guidance, tests, documentation, and release metadata are updated.

**Changes: Empty review handling**

|Layer / File(s)|Summary|
|:---|:---|
|**Check the review target before job creation** <br> `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-review.test.mjs`, `tests/runtime-hooks.test.mjs`|The Git helper checks working-tree state or branch differences, with `diff.relative` disabled. The companion rejects empty targets before creating a job or starting Copilot. Tests cover empty targets, reviewable inputs, and the unchanged review-gate behavior.|
|**Pass command errors through** <br> `plugins/copilot/commands/review.md`, `plugins/copilot/commands/adversarial-review.md`, `tests/commands.test.mjs`|Both command instructions now pass stderr through when a failed command produces no stdout. Tests cover foreground and background flows.|
|**Document and version the change** <br> `.specify/bugs/508-stop-review-without-changes/*`, `docs/*`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `.claude-plugin/marketplace.json`, `plugins/copilot/.claude-plugin/plugin.json`|Bug records and documentation describe empty-review behavior and validation. Package and plugin versions change to 1.0.73.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"73cb2bae52b2169c0585a58bb4872f788a33fce4" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  handleReviewCommand->>hasReviewChanges: Check selected target
  hasReviewChanges-->>handleReviewCommand: Return whether changes exist
  alt Target is empty
    handleReviewCommand-->>handleReviewCommand: Return an error
  else Target has changes
    handleReviewCommand->>Job store: Create review job
    handleReviewCommand->>Copilot: Start review
  end
```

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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#508`] Stop a review with no changes before Copilot starts" matches the main change. The raw summary and objectives show the PR stops review and adversarial-review before job creation and C… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#508`] Stop a review with no changes before Copilot starts" matches the main change. The raw summary and objectives show the PR stops review and adversarial-review before job creation and Copilot start when the selected target has no changes. The issue reference (`#508`) is accurate, and the title is specific and concise. The PR objectives refer to PR `#533`, but the title cites issue `#508`, which is the linked issue the change addresses.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=533) reviews open-source projects for free.</sub>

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
- **Run ID**: `d013b08e-5bdf-490d-b109-495f775b75a7`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 97a3765fe7f080eee58b73510b3d7fabd32fec77 and 73cb2bae52b2169c0585a58bb4872f788a33fce4.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 19</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/508-stop-review-without-changes/assessment.md`
* `.specify/bugs/508-stop-review-without-changes/fix.md`
* `.specify/bugs/508-stop-review-without-changes/review-rounds.md`
* `.specify/bugs/508-stop-review-without-changes/review.md`
* `.specify/bugs/508-stop-review-without-changes/test.md`
* `README.md`
* `docs/architecture.md`
* `docs/companion-cli.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/commands/adversarial-review.md`
* `plugins/copilot/commands/review.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/commands.test.mjs`
* `tests/runtime-hooks.test.mjs`
* `tests/runtime-review.test.mjs`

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


<!-- [left out: 17976 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2027-01-01T14:51:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/533#issuecomment-8283619364

Release run v1.0.73

On Windows, on the merge commit dbe1445, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 53153639016](https://github.com/tmathura/copilot-plugin-cc/actions/runs/53153639016) ended with success |

Steps 1 to 3 ran one after the other, because the computer is low on memory.

***

**Review (COMMENTED, on commit `73cb2bae52b2169c0585a58bb4872f788a33fce4`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T14:40:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/533#pullrequestreview-6584000395

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the change that prevents empty reviews from creating jobs or starting Copilot.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/508-stop-review-without-changes/review.md</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #508 by stopping empty reviews before the plugin creates a job or starts Copilot, avoiding unnecessary quota use.

**Changes:**
- Rejects empty targets for both review commands with exit code 1, a stderr message, and no JSON.
- Makes change detection independent of `diff.relative`, while preserving skipped-file handling and review-gate behavior.
- Adds regression coverage, documents the contract, and updates versions to 1.0.73.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review.test.mjs` | Tests empty targets and preserved review behavior. |
| `tests/​runtime-hooks.test.mjs` | Confirms the gate runs in clean repositories. |
| `tests/​commands.test.mjs` | Checks error-reporting instructions. |
| `README.md` | Documents the upstream behavior difference. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Checks changes without relative-path filtering. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Rejects empty reviews before job creation. |
| `plugins/​copilot/​commands/​review.md` | Instructs Claude to relay errors. |
| `plugins/​copilot/​commands/​adversarial-review.md` | Instructs Claude to relay errors. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch changes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​companion-cli.md` | Documents exit codes and output behavior. |
| `docs/​architecture.md` | Explains detection and gate behavior. |
| `.specify/​bugs/​508-stop-review-without-changes/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​508-stop-review-without-changes/​review-rounds.md` | Records review outcomes. |
| `.specify/​bugs/​508-stop-review-without-changes/​fix.md` | Records implementation and deviations. |
| `.specify/​bugs/​508-stop-review-without-changes/​assessment.md` | Records diagnosis and remediation planning. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
