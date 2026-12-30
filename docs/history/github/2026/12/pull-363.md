---
kind: "pull"
number: 363
title: "[#119] Remove the files of a background launch that fails"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T03:19:40Z"
updated_at: "2026-12-27T03:44:22Z"
closed_at: "2026-12-27T03:38:23Z"
merged_at: "2026-12-27T03:38:23Z"
merge_commit: "383d63b14f277bcbb8eb14fe6f00ff397d1102ea"
head: "bugfix/119-remove-files-of-failed-launch"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/363"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: "1.0.58"
release_runs: ["v1.0.58"]
---

# PR #363: [#119] Remove the files of a background launch that fails

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T03:19:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/363

## Problem

A background task writes its job file and its log before it is in the job list (#119). When the launch failed in between, for example because the Claude session had closed, both files stayed for good. The job file holds the text of the request.

## Change

- `enqueueBackgroundTask` in `plugins/copilot/scripts/copilot-companion.mjs`: when a step before the save of the job list fails, the plugin removes the job file and the log that it made, each on its own. A file that cannot be deleted stays. The user still sees the launch error.
- A worker that cannot start is handled as before: its job is in the list by then, so its files stay.
- The README names the difference from the Codex plugin, which leaves the files.

Release 1.0.58, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 898 tests, 854 pass, 0 fail, 44 skipped.
- Two tests are new, with nine cases, and no test of `main` changed. The cases are a closed session, a held lock, a broken state file, four failed writes, and a file that cannot be removed (the job file and the log).
- A script that starts a task for a closed session: the old code leaves two files, the new code leaves none, with the same error.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); a disk that is really full.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: when the job cannot be put into the list, the plugin removes the log and the job file of that start, each on its own, and gives the first error. A later failure keeps the files, because that job is in the list then.
- The other option, to make the files inside the state update, holds the lock longer and still needs the cleanup.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention` (one finding, rejected), Copilot `approve`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: the cleanup sets up the state folder again before it deletes, so it can skip both files when that set-up fails: the set-up must then work for the log and fail a few milliseconds later, and `main` leaves the files in that case too.
- Codex (on the fixes of the PR review): the summary of `fix.md` and the notice in the companion do not say that a delete can fail: the same `fix.md` says it under Deviations, and so do the README and the changelog.

PR review: 2 rounds, Copilot no open issues. CodeRabbit: two text findings in round 1, both fixed; not available for 33942d1 (review limit reached).

## State

Known limits: a process that is killed between the files and the save of the list still leaves the files. A foreground job that is refused can still leave its log.

Closes #119

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T03:19:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#issuecomment-8110695503

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>3feb6</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `3feb6`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"3feb69175ed333d7615f0423b7631739fa220193","coveredCommitId":"3feb69175ed333d7615f0423b7631739fa220193","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Background launch setup now attempts to remove its job file and log when an error occurs before the job is saved to the job list. Tests cover launch and cleanup failures. Documentation describes the behavior, and release metadata changes to version 1.0.58.

**Changes: Background launch cleanup**

|Layer / File(s)|Summary|
|:---|:---|
|**Clean up failed background launches** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-jobs.test.mjs`|When setup fails before the queued job is saved, the plugin attempts to remove the job file and log, then rethrows the launch error. Tests cover several launch failures and failures to remove either file.|
|**Document and version the release** <br> `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The README and changelog describe cleanup for failed launches. Package, plugin, and marketplace versions change to 1.0.58.|
|**Add issue assessment and verification records** <br> `.specify/bugs/119-remove-files-of-failed-launch/*`|The issue documents record the assessment, described fix, and verification results. The generated review page presents those records with source filtering and citation navigation.|

<!-- change_assessment_start -->






**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"3feb69175ed333d7615f0423b7631739fa220193" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Low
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#119`] Remove the files of a background launch that fails" matches the main change. The PR removes the job file and log when a background launch fails before its job is added to the job lis… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#119`] Remove the files of a background launch that fails" matches the main change. The PR removes the job file and log when a background launch fails before its job is added to the job list. The title names the issue number and the specific behavior. It is concise and does not use vague terms. The title does not mention the narrower condition (failure before the job is saved to the list), but it still describes the primary change accurately.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=363)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 13664 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-27T03:32:10Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#issuecomment-8110904091

On the CodeRabbit comment in the review body (describe the point where the job is saved, not the start of the worker): fixed. `fix.md`, the notice at the top of `copilot-companion.mjs` and the name of the first new test now say "before its job is in the list". The review page is built again from these files.

***

**Comment** by `tmathura`, 2026-12-27T03:44:22Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#issuecomment-8111109061

Release run v1.0.58

On Windows, on the merge commit 383d63b, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52051745305](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52051745305) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `3feb69175ed333d7615f0423b7631739fa220193`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T03:22:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#pullrequestreview-6518928774

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the change that cleans up files after failed, unregistered launches.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/119-remove-files-of-failed-launch/review.html</code></strong>: Generated file</li>
</ul>
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #119 by removing files left behind when a background task fails before entering the job list, while preserving the original launch error.

**Changes:**
- Removes the job file and log independently on pre-registration failures.
- Adds regression coverage for launch and cleanup failures.
- Documents the upstream difference and updates release metadata to 1.0.58.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-jobs.test.mjs` | Covers launch and cleanup failures. |
| `README.md` | Documents the upstream behavior difference. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Cleans up failed, unregistered launches. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​bugs/​119-remove-files-of-failed-launch/​test.md` | Records verification and remaining limits. |
| `.specify/​bugs/​119-remove-files-of-failed-launch/​fix.md` | Records implementation and checks. |
| `.specify/​bugs/​119-remove-files-of-failed-launch/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `3feb69175ed333d7615f0423b7631739fa220193`)** by `coderabbitai[bot]`, 2026-12-27T03:23:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#pullrequestreview-6518935326

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /><img width="37" height="16" alt="Minor" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li>Qualify cleanup as best effort in the README and changelog.<!-- actionable-inline:a384a5ed09b5fb973c09bdf939a6f4f04c5f8c60a526588170c4aa673e2bed38 --></li>
</ol>

</dd></dl>

</details>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /><img width="136" height="16" alt="Additional comments" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li><div><strong>Describe the persistence boundary, not the worker-start boundary.</strong></div>
<div><code>.specify/bugs/119-remove-files-of-failed-launch/fix.md</code>, lines <code>10</code> · <strong>Functional Correctness</strong> · <strong>Minor</strong> · <strong>Low value</strong></div>
<div>Cleanup covers failures before the job is saved to the list. If worker startup fails after that save, the listed job is marked failed and keeps both files.</div>
<div>Use “before the job is saved to the job list” in this summary and the header comment in <code>plugins/copilot/scripts/copilot-companion.mjs:18</code>. Correct the repeated descriptions in fix.md:17 and :27 and review.html:139 and :148, then regenerate the embedded fix.md source.</div>
<div>Also at: <code>plugins/copilot/scripts/copilot-companion.mjs</code> 18-18</div>
<!-- cr-comment:v1:18d144daedad4e5db5a974d9 --></li>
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
- **Run ID**: `b3ad91fb-589d-47b0-9621-07fa82b8f350`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between f95cdac8b1722c9446b11cbb272d9f1e9ea198ef and 3feb69175ed333d7615f0423b7631739fa220193.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/119-remove-files-of-failed-launch/assessment.md`
* `.specify/bugs/119-remove-files-of-failed-launch/fix.md`
* `.specify/bugs/119-remove-files-of-failed-launch/review.html`
* `.specify/bugs/119-remove-files-of-failed-launch/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `tests/runtime-jobs.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=964626fe-f9d8-4a2b-971c-11d2f74a7d51 attempt=ab33def5-508e-4f85-be97-6426cf1d76b1 batch=1/1 -->

***

**Review (COMMENTED, on commit `33942d118fb2db4fa88954927ded7a8e00240efd`)** by `tmathura`, 2026-12-27T03:32:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#pullrequestreview-6518965763

_(empty)_

***

**Review (COMMENTED, on commit `33942d118fb2db4fa88954927ded7a8e00240efd`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T03:34:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#pullrequestreview-6518973242

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the failed-launch cleanup change.

**No open issues** 🎉

<details>
<summary><strong>1 file not reviewed</strong></summary>

<ul>
<li><strong><code>.specify/bugs/119-remove-files-of-failed-launch/review.html</code></strong>: Generated file</li>
</ul>
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `README.md` (resolved, outdated)** by `coderabbitai`, 2026-12-27T03:23:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#discussion_r5064255269

<!-- coderabbit-ai-generated:v1 -->

**<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/amber-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minor** · **Functional Correctness** · **Quick win**

**Qualify cleanup as best effort in the README and changelog.**

The cleanup ignores each file-removal error independently. Either file can therefore remain after a pre-list launch failure, including the job file containing the request text, while the user receives only the original launch error.

Both this README entry and the 1.0.58 changelog currently promise removal without that limitation. State that cleanup is best effort and files can remain when removal fails, so readers do not rely on a stronger data-retention guarantee than the implementation provides.

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/folders-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/folders.svg" width="16" height="16" align="absmiddle" alt=""></picture> Affects 2 files</summary>
<dl>
<dd>
<br>

- `README.md#L528-L530` (this comment)
- `plugins/copilot/CHANGELOG.md#L7-L9`

</dd>
</dl>
</details>

<!-- consolidated_sites_start -->
<!--
<consolidated_sites>
<site>
<role>anchor</role>
<file>README.md</file>
<line_range>528-530</line_range>
</site>
<site>
<role>sibling</role>
<file>plugins/copilot/CHANGELOG.md</file>
<line_range>7-9</line_range>
</site>
</consolidated_sites>
-->
<!-- consolidated_sites_end -->

<!-- fingerprinting:phantom:poseidon:mongoose55 -->

<!-- cr-indicator-types:potential_issue -->

<!-- cr-comment:v1:a738fd121532f15985d16437 -->

<!-- This is an auto-generated comment by CodeRabbit -->

✅ Confirmed as addressed by @tmathura

***

**Reply in the thread** by `tmathura`, 2026-12-27T03:32:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/363#discussion_r5064281869

Fixed. The README and the changelog now say that a file that cannot be deleted stays.
