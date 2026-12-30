---
kind: "pull"
number: 303
title: "[#224] Free a state lock that another program holds for a moment"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T00:33:23Z"
updated_at: "2026-12-26T00:43:24Z"
closed_at: "2026-12-26T00:38:42Z"
merged_at: "2026-12-26T00:38:42Z"
merge_commit: "ea0600218eab78168f9a8d9540add5ec7637dfa7"
head: "bugfix/224-free-busy-state-lock"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/303"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,63]
version_set: "1.0.39"
release_runs: ["v1.0.39"]
---

# PR #303: [#224] Free a state lock that another program holds for a moment

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T00:33:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/303

## Problem

The plugin saves its job state under a lock file (#224). At the end it read and deleted that file once. On Windows, another program, such as a virus scanner, can hold the file for a moment. The delete then failed, and the lock stayed with the id of a process that still runs. Every later update waited for it and ended with `Timed out after 5000 ms waiting for the state lock`. The same could happen with the lock of a process that has ended. This was found by reading the code; nobody has seen it in a run.

## Change

All in the lock code of `plugins/copilot/scripts/lib/state.mjs`:

- The release tries a busy file again for up to 250 ms, but not longer than the time limit of its caller. It never throws, so a saved update no longer ends with an error.
- A lock that could not be freed stays in memory with its token. The next update of the same process tries it once more in each turn of its wait.
- A dead lock that is busy goes back to the wait loop, until the normal time limit of the lock. At that limit, the update tries one last time to take the lock before it gives the timeout error.

The README names the difference from the Codex plugin. Release 1.0.39, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 769 tests, 726 pass, 0 fail, 43 skipped. Twelve tests are new, and no test of `main` changed. Nine of them run on Windows only, because only Windows gives this error.
- A script that makes the read or the delete fail once, or for longer: each update is saved with no error, and a lock that stays is freed by the next update.

CI runs the tests on Windows and Linux.

A first full run on the merged branch had one failure on a 10-second wait limit while three reviews used the same computer. That file passed alone, and the next full run passed.

Not checked: a real virus scanner that holds the file, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the release tries again for up to 250 ms and reads the token before each try; a failed release does not hide a saved update; the lock file and its token stay in memory and are tried at the next update; a busy delete of a dead lock goes back to the wait loop until its time limit.
- Taken from Codex: the reclaim locks are kept in memory too. One map holds both kinds.
- Taken from the plan review: a read error is not the same as a lock with no owner (Codex); the retries stop at the time limit of the caller, and the locks in memory get one try in each turn, not 250 ms each (Codex, Copilot); tests for a dead lock that stays busy and for another error (Codex).
- Not taken: only the present retry of 2 seconds (a lock that is held for longer would still block); a timer that frees the lock later.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied but one: Codex asks for a more exact text on the history of the code; the assessment does not hold that sentence.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning. The code review added the last try at the time limit.

## Review rounds

Review round (`code-review`, Codex, Copilot): 3 rounds, last result `code-review` no findings, Codex `needs-attention` with one rejected finding, Copilot `approve`, ended because no finding changed a requirement or a contract. Round 1 added the last try at the time limit. Rejected findings:

- Codex: a retry can pass the caller's deadline by up to 5 ms, and the update still saves: `main` does the same with its fixed waits.
- Codex: when the delete of a dead lock is busy once and the reclaim lock then stays busy for the whole wait, the update ends with the timeout error: this needs another program that holds a second file for the whole 5 seconds. A lock that stays busy that long is a stated limit, and the update fails on `main` too.

PR review: 1 round, Copilot no open issues, CodeRabbit no actionable comments. Rejected findings: none.

## State

Nothing is left open. Known limit: when a process cannot free its lock and makes no further update, other processes wait until that process ends.

Closes #224

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T00:33:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/303#issuecomment-8080237893

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>e1617</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `e1617`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"e1617086a63f6d02c5815894b0cb11e98f0718fd","coveredCommitId":"e1617086a63f6d02c5815894b0cb11e98f0718fd","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The state-lock code now retries transient Windows read and deletion failures, tracks unreleased locks for later updates, and passes deadlines through release and dead-lock reclamation. Tests cover retry, timeout, token-change, and error cases. Documentation and package metadata record patch version 1.0.39.

**Changes: Windows state-lock fix**

|Layer / File(s)|Summary|
|:---|:---|
|**Document the reported lock failure** <br> `.specify/bugs/224-free-busy-state-lock/assessment.md`|Records the reported Windows lock-file failure, reproduction results, proposed remediation, and stated risks.|
|**Retry release and reclamation** <br> `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`|Retries transient busy-file operations within release and caller deadlines. Tracks locks that remain unreleased for later acquisition attempts. Tests cover transient and persistent contention, dead-lock reclamation, timeouts, changed tokens, and non-busy errors.|
|**Record the fix and patch release** <br> `.specify/bugs/224-free-busy-state-lock/*`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `.claude-plugin/marketplace.json`, `plugins/copilot/.claude-plugin/plugin.json`|Adds bug-fix, review, and verification documents. Updates the README and changelog. Changes package, marketplace, and plugin versions to 1.0.39.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"e1617086a63f6d02c5815894b0cb11e98f0718fd" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the issue number and the main behavior change: a state lock that another program holds briefly gets freed. The raw summary confirms the changes to state.mjs release and reclaim retries… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the issue number and the main behavior change: a state lock that another program holds briefly gets freed. The raw summary confirms the changes to state.mjs release and reclaim retries, the tests, and the CHANGELOG entry that address this. The title does not mention the retained lock for the next update or the final acquisition attempt, but it does not need to cover every detail.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=303)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `7c7cb879-234c-4932-81b7-d730e98ed545`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 3847d27d0a39843f2619f9e48569005afe66f064 and e1617086a63f6d02c5815894b0cb11e98f0718fd.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/224-free-busy-state-lock/assessment.md`
* `.specify/bugs/224-free-busy-state-lock/fix.md`
* `.specify/bugs/224-free-busy-state-lock/review.html`
* `.specify/bugs/224-free-busy-state-lock/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/state.mjs`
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


<!-- [left out: 15032 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-26T00:43:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/303#issuecomment-8080430833

Release run v1.0.39

On Windows, on the merge commit ea06002, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51872055228](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51872055228) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `e1617086a63f6d02c5815894b0cb11e98f0718fd`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T00:36:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/303#pullrequestreview-6511275217

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the state-lock cleanup changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #224 by making state-lock cleanup tolerate temporary Windows file contention without turning a saved update into an error.

**Changes:**
- Adds bounded release retries, remembers unreleased locks, and retries busy dead-lock reclamation.
- Adds regression tests and records verification results and known limits.
- Documents the behavior and updates release metadata to 1.0.39.

| File | Description |
| ---- | ----------- |
| `tests/​state.test.mjs` | Adds lock failure-path regression tests. |
| `README.md` | Documents lock retry behavior. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Adds resilient lock cleanup and reclamation. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​bugs/​224-free-busy-state-lock/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​224-free-busy-state-lock/​review.html` | Provides the review companion. |
| `.specify/​bugs/​224-free-busy-state-lock/​fix.md` | Records implementation and review adjustments. |
| `.specify/​bugs/​224-free-busy-state-lock/​assessment.md` | Documents diagnosis and remediation requirements. |
| `.claude-plugin/​marketplace.json` | Updates marketplace version metadata. |
</details>

<sub>Review effort: Balanced</sub>
