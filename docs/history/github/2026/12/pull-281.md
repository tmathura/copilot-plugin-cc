---
kind: "pull"
number: 281
title: "[#277] Stop a state lock test from failing on a slow computer"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T13:33:19Z"
updated_at: "2026-12-25T14:23:39Z"
closed_at: "2026-12-25T14:23:30Z"
merged_at: "2026-12-25T14:23:30Z"
merge_commit: "7069be2583ec03575f7573584f79482804e0c210"
head: "bugfix/277-stop-flaky-state-lock-test"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/281"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: null
release_runs: []
---

# PR #281: [#277] Stop a state lock test from failing on a slow computer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T13:33:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/281

## Problem

A test in `tests/state.test.mjs` failed now and then in full test runs (#277): "a reclaimer whose read of a passed level is stale backs off when the level was released". The error was `Timed out after 200 ms waiting for the state lock`. The case must succeed, but it had only 200 ms of real time, and on a slow computer the second try came too late. It failed twice on Windows in December 2026.

## Change

The "released" case now has 20 seconds instead of 200 ms. It still ends as soon as the lock is free. The "taken by a live reclaimer" case keeps 200 ms, because the timeout ends it. Only the test file changes, so this is not a release.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- `npm test`: 686 tests, 643 pass, 0 fail, 43 skipped.
- With a temporary wait of 300 ms in the first try, the case failed with the old limit and passed with the new one.
- With a temporary mock that lets no reclaimer take the freed level, the case failed with the timeout error after 20 seconds. So it still finds that defect.

CI runs the tests on Windows and Linux.

Not checked: a full run on a computer under heavy load. If the defect comes back, the case now needs 20 seconds to fail.

## Plan comparison

Codex, Copilot and Claude each made a plan before they saw another one.

- **Same in all:** the two cases of the test share a timeout of 200 ms of real time. The "released" case expects success, and on a slow computer the 200 ms are over before the second try. Only that case changes; the "taken by a live reclaimer" case keeps its 200 ms. Nothing under `plugins/copilot/` changes.
- **Different:** Codex replaces the clock and the wait with mocks, so that the case uses no real time. Copilot and Claude give the case a longer limit, 20 seconds, in one line.
- **Taken:** the longer limit. It is one line, another test in the file uses the same value for the same reason, and the case still ends as soon as the lock is free. The mocks would tie the test to how the lock code waits.

Plan review: 1 round, last result Codex `needs-attention`, Copilot `needs-attention`. Both found that the planned check, that the test still fails when no reclaimer takes the freed level, was wrong. The check now makes each later link to that level fail. No finding was rejected.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` no findings. Rejected findings: none.
PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

## State

Ready to merge. Nothing is left open.

Closes #277

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T13:33:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/281#issuecomment-8067596888

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>3bc6e</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `3bc6e`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"3bc6e5eed99a327438f865acfa88d010d16758a0","coveredCommitId":"3bc6e5eed99a327438f865acfa88d010d16758a0","kind":"reviewed"} -->

The change gives the released-lock test more time on busy machines without changing production behavior or the live-reclaimer timeout. No actionable merge-blocking risk is established.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The released-level test case now uses a 20-second lock timeout. The live-reclaimer case retains its 200 ms timeout.

**Changes: State lock test**

|Layer / File(s)|Summary|
|:---|:---|
|**Set the released-case timeout** <br> `tests/state.test.mjs`|The released-level case now uses 20 seconds, while the live-reclaimer case keeps its 200 ms timeout.|

<!-- change_assessment_start -->


**Estimated code review effort:** 1 (Trivial) | ~5 minutes

<!-- change_assessment_commit:"3bc6e5eed99a327438f865acfa88d010d16758a0" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Other · **Severity of issue fixed:** Low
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names a test-only change: a state lock test that fails on a slow computer. The PR changes the 'released' reclaim case in tests/state.test.mjs to use a 20-second lock timeout instead of 200 m… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names a test-only change: a state lock test that fails on a slow computer. The PR changes the 'released' reclaim case in tests/state.test.mjs to use a 20-second lock timeout instead of 200 ms. It keeps the 200 ms timeout for the 'taken by a live reclaimer' case. The title matches the main change and the linked issue `#277`, and it names the purpose of the change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=281)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `f12899d7-6cc6-4597-ae7e-a71bb6af1ceb`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 4daf89dcf7638f1071a531684903ceb4cdfd6e4b and 3bc6e5eed99a327438f865acfa88d010d16758a0.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</strong></summary>
<dl>
<dd>
<br>

* `tests/state.test.mjs`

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


<!-- [left out: 5968 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T14:21:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/281#issuecomment-8068562173

@coderabbitai review

***

**Review (COMMENTED, on commit `3bc6e5eed99a327438f865acfa88d010d16758a0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T13:35:00Z, https://github.com/tmathura/copilot-plugin-cc/pull/281#pullrequestreview-6508121320

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the targeted test-timeout adjustment.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Reduces a state-lock test’s sensitivity to slow computers without changing plugin runtime behavior.

**Changes:**
- Raises the “released” case’s timeout from 200 ms to 20 seconds.
- Keeps the “taken by a live reclaimer” case at 200 ms.

| File | Description |
| ---- | ----------- |
| `tests/​state.test.mjs` | Extends the timeout only for the case expected to succeed. |
</details>

<sub>Review effort: Balanced</sub>
