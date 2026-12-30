---
kind: "pull"
number: 456
title: "[#121] Skip two symlink tests when the system refuses the link"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T08:08:05Z"
updated_at: "2026-12-30T08:29:31Z"
closed_at: "2026-12-30T08:29:25Z"
merged_at: "2026-12-30T08:29:25Z"
merge_commit: "7a3898a4be58042b4bdfbf923a983928ff152266"
head: "feature/121-skip-refused-symlinks"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/456"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,60]
version_set: null
release_runs: []
---

# PR #456: [#121] Skip two symlink tests when the system refuses the link

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T08:08:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/456

## Problem

Two tests in `tests/git.test.mjs` make a symlink to a file. On Windows, a user without Developer Mode or admin rights is not allowed to do that, so both tests failed there, although the code is right (#121).

## Change

No release.

A small function in the test file makes the link. When the system answers `EPERM`, the test is skipped and says why. Any other error still fails it. Both tests check the same things as before when the link can be made. `docs/development.md` says why the count of skipped tests can differ between machines.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- With the link refused by a stand-in (`EPERM`), both tests failed before the change and are skipped now. With another error (`EIO`) both still fail.
- With the link allowed, both tests run and pass.

CI runs the tests on Windows and Linux. The logs of both jobs show that the two symlink tests ran there and passed, with no skip.

The first CI run on Windows failed in a SessionEnd test that this PR does not touch. The cause is a slow git in that test, and #457 covers it.

Not checked: macOS; a real Windows account without the right to make symlinks.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: only the two tests that the issue names get the guard: `EPERM` skips the test with a reason, and each other error still fails it. A skip for all of Windows would be wrong, because CI on Windows can make links.
- Taken from the plan review: only these two calls change; the log of both CI jobs is read, so that the tests really run there.
- macOS is not tested: its CI job is paused.
- Plan review: 1 round, `needs-attention`.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `approve`, Copilot CLI `approve`, `code-review` `approve`. Rejected findings: none.

PR review: 2 rounds. Copilot (GitHub): one finding on a comment in round 1, fixed, then no open issues; its last summary says that it left out a finding, but gives no text of it. CodeRabbit: not available for f5cf9a44 (review limit reached), then no actionable comments. Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 4b8e5ce): Copilot (GitHub) no open issues (review 6557385836)

### CodeRabbit closing review (2026-12-30, head 4b8e5ce): CodeRabbit no actionable comments (no review id)

## State

Nothing is left open.

Closes #121

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T08:08:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#issuecomment-8214518576

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v1/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `4b8e5ceab07c4f66604a28655904b81893724df4`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"4b8e5ceab07c4f66604a28655904b81893724df4","coveredCommitId":"4b8e5ceab07c4f66604a28655904b81893724df4","kind":"reviewed"} -->

This is a test-only change plus a documentation note, with no production behavior change, so it is ready to merge.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The two symlink tests now skip when symlink creation fails with `EPERM`. Other errors still fail the tests. The development guide explains why skipped-test counts can vary between machines.

**Changes: Symlink test handling**

|Layer / File(s)|Summary|
|:---|:---|
|**Guard symlink creation in the tests** <br> `tests/git.test.mjs`, `docs/development.md`|A shared helper skips the broken- and untracked-symlink tests when symlink creation returns `EPERM`, and rethrows other errors. The development guide notes that skipped-test counts can vary between machines.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~8 minutes

<!-- change_assessment_commit:"4b8e5ceab07c4f66604a28655904b81893724df4" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Other · **Severity of issue fixed:** Low
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 2 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-inconclusive-14-v2.svg" width="14" height="14" align="middle" alt="Inconclusive" title="Inconclusive"></picture></sup> 2</strong></summary>
<dl>
<dd>
<br>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks: 2 inconclusive</strong>

| Check | Details |
| :- | :- |
| ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 2 passed</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the main change: two symlink tests in tests/git.test.mjs now skip when link creation fails with EPERM. The raw summary confirms this via the makeFileLink helper, which skips on EPERM a… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the main change: two symlink tests in tests/git.test.mjs now skip when link creation fails with EPERM. The raw summary confirms this via the makeFileLink helper, which skips on EPERM and rethrows other errors. The title is specific and matches the linked issue `#121` and the PR objectives. It does not mention the documentation note, which is a minor secondary change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=456)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `9a83b9aa-3c84-467b-85aa-4c7b74814a88`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between cf737444e1b53f85730992b29b40c9e643f3bcea and 4b8e5ceab07c4f66604a28655904b81893724df4.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `docs/development.md`
* `tests/git.test.mjs`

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


<!-- [left out: 6120 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `f5cf9a442386ca6ecddce2b54599cc22edab0985`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T08:09:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#pullrequestreview-6557265154

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The Windows skip comment in `tests/git.test.mjs` should explain the permission issue without restating the code.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Remove redundant test comment](https://github.com/tmathura/copilot-plugin-cc/pull/456#discussion_r5095736627) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR fixes false failures in the plugin’s Git review tests on Windows when the system denies permission to create file symlinks. It does not change plugin behavior.

**Changes:**
- Skip the two affected tests with a reason only when symlink creation returns `EPERM`. Other errors still fail the tests, and the existing assertions run when the links can be created.
- Document why test skip counts can vary between machines.

| File | Description |
| ---- | ----------- |
| `tests/​git.test.mjs` | Adds a shared symlink helper for the two tests. |
| `docs/​development.md` | Explains how Windows symlink permissions affect skip counts. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `4b8e5ceab07c4f66604a28655904b81893724df4`)** by `tmathura`, 2026-12-30T08:20:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#pullrequestreview-6557365944

_(empty)_

***

**Review (COMMENTED, on commit `4b8e5ceab07c4f66604a28655904b81893724df4`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T08:22:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#pullrequestreview-6557385836

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

A reviewer needs to assess whether a finding omitted from the published review affects approval.

**No open issues** 🎉

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Remove redundant test comment](https://github.com/tmathura/copilot-plugin-cc/pull/456#discussion_r5095736627)
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `tests/git.test.mjs` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-30T08:09:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#discussion_r5095736627

The second sentence repeats the visible `t.skip()` and `return false` calls. Keep the Windows permission rationale and drop the rest, per `docs/conventions.md:34–35`, which asks comments to explain why rather than restate what the code does.

***

**Reply in the thread** by `tmathura`, 2026-12-30T08:20:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/456#discussion_r5095819003

Fixed: the comment now gives only the reason, that Windows can refuse a file link without extra rights.
