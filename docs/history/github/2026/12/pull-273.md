---
kind: "pull"
number: 273
title: "[#271] Make the fix in release run step 7 visible to the Stop hook"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T02:04:46Z"
updated_at: "2026-12-25T02:36:58Z"
closed_at: "2026-12-25T02:36:51Z"
merged_at: "2026-12-25T02:36:51Z"
merge_commit: "1622cc83609b07769e97d3b69bae5a85a409ef6a"
head: "feature/271-make-step-7-fix-visible"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/273"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,47]
version_set: null
release_runs: []
---

# PR #273: [#271] Make the fix in release run step 7 visible to the Stop hook

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T02:04:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/273

## Problem
Step 7 of the release run checks that the Stop hook does not block after the planted bug of step 6 is fixed. Step 6 leaves the bug uncommitted, so the natural fix puts back the committed text. `git diff` then shows no fix, while the message to the hook says that there is one. In the release run of v1.0.31 (#270) the hook blocked for that reason, and the release had to wait for the owner.

## Change
Only row 7 of the "Steps" table in `.claude/skills/workflow-common/RELEASE.md`:
- Commit the planted bug first, and check that `git status --porcelain` is empty.
- Fix the bug, leave the fix uncommitted, and check that `git diff` shows it. The hook input describes that diff.
- A repeat of the step runs only the hook again, because a second commit would hold the fix.

A block in step 7 is still `unsure`. No plugin file changes, so this is no release.

## Testing
On Windows, by Claude:
- `npm ci --include=dev`, `npm run build`, `npm test` (664 tests: 621 passed, 0 failed, 43 skipped), `npm run check-version` and `claude plugin validate .` all ended with exit 0.
- Three runs of steps 6 and 7 with the real Copilot CLI 1.0.129, each in its own throwaway repo. Step 6 blocked each time and named the planted bug. In step 7, `git diff` showed the fix each time, a new review job completed, and the hook did not block.
- The second run of step 7 for v1.0.31 used the same setup and passed too.

Not checked: a repeat of step 7 after a real timing failure. The three runs were made before the sentence on a repeat was added; it does not change the first try.

## Plan comparison

- **All three plans agree** (Claude, Codex, Copilot): change only step 7 in `RELEASE.md`. After step 6 has blocked, commit the planted bug in the throwaway repo. Then fix it and leave the fix uncommitted, so that `git diff` shows it. The hook message describes that diff. A block stays `unsure`.
- **Dropped by all three:** keep the bug uncommitted and write the fix with text that differs from the committed text. It needs an artificial edit, and the diff does not show the bug that the message names.
- **Taken from Codex and Copilot:** check with `git diff` that the fix shows before the hook runs.
- **Plan review, round 1:** Copilot approved. Codex had two findings, both applied: `git status --porcelain` must be empty after the commit of the bug, and a test run counts only when the hook exits with 0 and its review job completed.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds
Review round (`code-review`, Codex, Copilot): 1 round, last result code-review no findings, Codex needs-attention (1 finding, fixed), Copilot approve, ended because no finding changed a requirement or a contract. Rejected findings: none.
PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

## State
Nothing is left open.

Closes #271

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T02:04:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/273#issuecomment-8052931239

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `f9fac`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"f9facad72d6d226acdca3a55580330ef9dd94dbc","coveredCommitId":"f9facad72d6d226acdca3a55580330ef9dd94dbc","kind":"reviewed"} -->

The release instructions now ensure the hook reviews the intended uncommitted fix and preserve that setup on retries. No actionable merge-blocking risk is established.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Release run step 7 now commits the planted bug, checks that the repository is clean, and then applies an uncommitted fix. It verifies that `git diff` shows the fix before the Stop hook runs, and describes that diff in the hook input.

**Changes: Release run step 7**

|Layer / File(s)|Summary|
|:---|:---|
|**Prepare and verify the fix** <br> `.claude/skills/workflow-common/RELEASE.md`|Step 7 commits the planted bug and checks that the repository is clean. It then leaves the fix uncommitted, verifies the fix appears in `git diff`, and describes that diff in the Stop hook input. A block in step 7 remains `unsure`.|

<!-- change_assessment_start -->
**Estimated code review effort:** 2 (Simple) | ~8 minutes

<!-- change_assessment_commit:"f9facad72d6d226acdca3a55580330ef9dd94dbc" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Other · **Severity of issue fixed:** Medium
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#271`] Make the fix in release run step 7 visible to the Stop hook" matches the main change. The diff changes only row 7 of .claude/skills/workflow-common/RELEASE.md so step 7 commits the p… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | [`#271`] The only coding-relevant requirement is the step 7 setup in `.claude/skills/workflow-common/RELEASE.md`. The diff changes row 7 only. The new row commits the planted bug first and requires `git… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | The whole-PR diff against the merge base changes one line: row 7 of the Steps table in `.claude/skills/workflow-common/RELEASE.md`. The added text covers the commit-first setup, the `git status --porc… |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#271`] Make the fix in release run step 7 visible to the Stop hook" matches the main change. The diff changes only row 7 of .claude/skills/workflow-common/RELEASE.md so step 7 commits the planted bug first and then shows the fix in git diff, which the hook input describes. The linked issue `#271` asks for the same outcome. The title names the issue number and the specific step, so it is clear and specific. It is slightly narrow in that it describes the outcome rather than the commit-first mechanism, but it still covers the primary change.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

[`#271`] The only coding-relevant requirement is the step 7 setup in `.claude/skills/workflow-common/RELEASE.md`. The diff changes row 7 only. The new row commits the planted bug first and requires `git status --porcelain` to be empty. It then fixes the bug, leaves the fix uncommitted, requires `git diff` to show the fix, and writes the hook input from that diff. This matches the issue's first solution option. The row keeps the rule that a block in step 7 is `unsure`. The diff does not touch plugin files, which meets the no-plugin-change requirement. Step 6 text is unchanged, so its blocking criterion is preserved. The three real Copilot CLI runs in the acceptance criteria are reported validation evidence in the PR description. They are not code, and the repository diff cannot reproduce them. The repeat rule (run only the hook again) is present in the row. Those runs are not verified from the repository and are not a basis for this verdict.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The whole-PR diff against the merge base changes one line: row 7 of the Steps table in `.claude/skills/workflow-common/RELEASE.md`. The added text covers the commit-first setup, the `git status --porcelain` check, the `git diff` check, and the repeat rule. Each part serves the objective of `#271`. No plugin, test, or other documentation file changes. No unrelated change was found.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=273)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `658405b3-0754-4cc0-93cf-5c51aa7c96f3`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 4b79f423ac1498c5c635d794ccd1295b6baa16ed and f9facad72d6d226acdca3a55580330ef9dd94dbc.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-common/RELEASE.md`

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


<!-- [left out: 7272 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T02:34:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/273#issuecomment-8053560741

@coderabbitai review

***

**Review (COMMENTED, on commit `f9facad72d6d226acdca3a55580330ef9dd94dbc`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T02:06:42Z, https://github.com/tmathura/copilot-plugin-cc/pull/273#pullrequestreview-6503128129

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The release-run instruction update has no active review issues.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates the release-run instructions for #271 so the Stop hook can see the bug fix in step 7. No plugin behavior changes.

**Changes:**
- Commit the planted bug and verify a clean working tree before fixing it.
- Leave the fix uncommitted, verify its diff, and describe that diff in the hook input.
- Retry only the hook; a block still counts as `unsure`.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Corrects step 7’s setup, verification, and retry instructions. |
</details>

<sub>Review effort: Balanced</sub>
