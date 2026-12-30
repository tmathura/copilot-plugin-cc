---
kind: "pull"
number: 331
title: "[#118] Leave a queued job alone when its session has closed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T13:47:03Z"
updated_at: "2026-12-26T13:57:11Z"
closed_at: "2026-12-26T13:53:15Z"
merged_at: "2026-12-26T13:53:15Z"
merge_commit: "9519e4660d3766df2c31942529b7d174c3fd584d"
head: "bugfix/118-leave-closed-job-queued"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/331"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,63]
version_set: "1.0.48"
release_runs: ["v1.0.48"]
---

# PR #331: [#118] Leave a queued job alone when its session has closed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T13:47:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/331

## Problem

The worker of a background task took its queued job without a look at the Claude session (#118). When the session had closed in the meantime, Copilot could still start, or the job was marked `failed`. `docs/architecture.md` says that such a job is never claimed and never started.

## Change

- The worker checks the session in the same locked step in which it takes the job (`runClaimedTask` in `plugins/copilot/scripts/copilot-companion.mjs`).
- When the session closed after the job was made, the job stays `queued`, its log says why, and `/copilot:cancel` removes it.
- The README names the difference from the Codex plugin.

Release 1.0.48, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 831 tests, 787 pass, 0 fail, 44 skipped. Three tests are new. No test of `main` changed.
- A script of the bug, with the old and the new code.

CI runs the tests on Windows and Linux.

Not checked: a real session that closes at that moment, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `assertSessionOpen` goes into the locked claim, before the status changes. That alone is not enough: the worker then marks each job that is still `queued` as `failed`, so it must end there without that step.
- Taken from Codex: the check uses the time at which the job was made, not the start of the worker.
- Taken from the plan review: the assessment now says how rare the case is, because the end of a session saves the close and cancels its queued jobs in one update (Codex); an error of the log write does not fail the job (Codex); the queued job in the test holds the pid of its worker (Codex).
- Not taken: the session check before the request of the job is read (Codex): a job with no request can never run, and it ends as `failed` as today. No state write for a refused claim (Codex): a cancelled job takes the same path today.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` two findings, ended because no finding changed a requirement or a contract. Fixed: one wrong sentence in the bug notes. Rejected findings:

- Codex: a refused claim still writes the state, and when that write fails and the next one works, the job is marked failed: a cancelled job takes the same path on main, two things must go wrong at once, and Copilot does not start.
- Copilot: a job with no usable createdAt passes the new check: the plugin writes createdAt in every place where it makes a job.
- code-review: after claude --resume, a refused job counts as active, so --resume of a task refuses until the job is cancelled: the issue asks that the job stays queued until a cancel, and the end of a session cancels its queued jobs in the same step that saves the close, so the case is very rare.
- code-review: another session does not list the refused job and pruning never removes it: same reason, and a cancel with the job id works from any session.

PR review: 1 round. Copilot: one finding, rejected. CodeRabbit: no actionable comments. Rejected findings:

- Copilot: a job made in the same millisecond as the close is still claimed: the end of a session saves the close and cancels its queued jobs in one locked step, and a job that is saved later is refused there.

## State

Known limit: a refused job stays `queued`. It shows only in the Claude session that made it, and there it counts as an active job until it is cancelled. Nothing else is left open.

Closes #118

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T13:47:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#issuecomment-8094537732

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>26f27</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `26f27`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"26f271e8af8021ac2a73b1e094cb0dd78b27c4e6","coveredCommitId":"26f271e8af8021ac2a73b1e094cb0dd78b27c4e6","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The worker now checks a job’s session during the locked claim. If the session closed after the job was created, the job stays queued and the worker logs the refusal. Tests cover this behavior and related cases. Documentation and version metadata are updated for release 1.0.48.

**Changes: Closed-session queued job**

|Layer / File(s)|Summary|
|:---|:---|
|**Session check and claim behavior** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-jobs.test.mjs`|`runClaimedTask` checks the session using the job’s `sessionId` and `createdAt` before claiming. A refused job stays queued. A log-write error does not fail the job. Tests cover refusal, cancellation, logging errors, and jobs created after session closure.|
|**Release notes and versions** <br> `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The README and changelog describe the queued-job behavior. Package, plugin, and marketplace versions change to `1.0.48`.|
|**Bug assessment and verification records** <br> `.specify/bugs/118-leave-closed-job-queued/*`|The assessment, fix note, test report, and generated review page describe the issue, implementation, and reported verification results.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"26f271e8af8021ac2a73b1e094cb0dd78b27c4e6" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  participant TaskWorker
  participant runClaimedTask
  participant assertSessionOpen
  participant runTrackedJob
  TaskWorker->>runClaimedTask: Start queued job
  runClaimedTask->>assertSessionOpen: Check sessionId and createdAt during locked claim
  alt Session closed after job creation
    assertSessionOpen-->>runClaimedTask: Refuse claim
    runClaimedTask-->>TaskWorker: Keep job queued and log refusal
  else Session check passes
    assertSessionOpen-->>runClaimedTask: Session is open for this job
    runClaimedTask->>runTrackedJob: Run claimed job
    runTrackedJob-->>runClaimedTask: Return execution result
  end
```

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 3 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-inconclusive-14-v2.svg" width="14" height="14" align="middle" alt="Inconclusive" title="Inconclusive"></picture></sup> 1</strong></summary>
<dl>
<dd>
<br>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks: 1 inconclusive</strong>

| Check | Details |
| :- | :- |
| ![Inconclusive](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-inconclusive.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 3 passed</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#118`] Leave a queued job alone when its session has closed" matches the main change in the changeset. The raw summary shows the worker now checks session validity inside the locked claim o… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#118`] Leave a queued job alone when its session has closed" matches the main change in the changeset. The raw summary shows the worker now checks session validity inside the locked claim of a queued job and leaves the job queued when its Claude session closed after creation. The title names the issue number and the core behavior. The changelog, README, tests, and bug docs all support this same change.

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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=331)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `2c38bf56-a0c8-465c-8f32-82e739079e57`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 2d6eb532e57078ccb5bb703a01177fbba1005089 and 26f271e8af8021ac2a73b1e094cb0dd78b27c4e6.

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
* `.specify/bugs/118-leave-closed-job-queued/assessment.md`
* `.specify/bugs/118-leave-closed-job-queued/fix.md`
* `.specify/bugs/118-leave-closed-job-queued/review.html`
* `.specify/bugs/118-leave-closed-job-queued/test.md`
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

<!-- recent_review_end -->


<!-- internal state start -->


<!-- [left out: 13684 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-26T13:57:11Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#issuecomment-8094725234

Release run v1.0.48

On Windows, on the merge commit 9519e46, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51957207701](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51957207701) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `26f271e8af8021ac2a73b1e094cb0dd78b27c4e6`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T13:50:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#pullrequestreview-6514837721

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The strict timestamp comparison allows a queued job to be claimed after its session closes when creation and closure share the same millisecond timestamp.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Reject jobs with createdAt equal to session closedAt](https://github.com/tmathura/copilot-plugin-cc/pull/331#discussion_r5060841842) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #118 by checking session closure before a background worker claims a queued job, aligning task handling with the documented lifecycle.

**Changes:**
- Checks session state under the claim lock and leaves refused jobs queued.
- Adds regression coverage for refusal, logging failures, and resumed sessions.
- Documents the behavior and updates release metadata to 1.0.48.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-jobs.test.mjs` | Tests refusal, logging failures, and resumed sessions. |
| `README.md` | Documents queued-job behavior and upstream differences. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Guards claims and preserves refused jobs. |
| `plugins/​copilot/​CHANGELOG.md` | Records the patch release. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​bugs/​118-leave-closed-job-queued/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​118-leave-closed-job-queued/​review.html` | Provides the review companion. |
| `.specify/​bugs/​118-leave-closed-job-queued/​fix.md` | Records implementation details. |
| `.specify/​bugs/​118-leave-closed-job-queued/​assessment.md` | Documents diagnosis and remediation. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `26f271e8af8021ac2a73b1e094cb0dd78b27c4e6`)** by `tmathura`, 2026-12-26T13:52:54Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#pullrequestreview-6514849710

_(empty)_

***

**Review thread on `plugins/copilot/scripts/copilot-companion.mjs` line 1083 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-26T13:50:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#discussion_r5060841842

A queued job is still claimed when its `createdAt` equals the session's `closedAt`: both timestamps have millisecond resolution, but `assertSessionOpen` uses strict `>`. A close occurring later in that same millisecond therefore bypasses this guard. Reject equal timestamps conservatively when claiming, or record enough ordering information to distinguish a resumed session, and add a regression test for equality.

***

**Reply in the thread** by `tmathura`, 2026-12-26T13:52:54Z, https://github.com/tmathura/copilot-plugin-cc/pull/331#discussion_r5060852525

Rejected. Equal times cannot let a job through. The SessionEnd hook saves the close and cancels the queued jobs of the session in one locked update. A job that was saved before that update is cancelled by it, and is then no longer `queued`. A job that would be saved after it is refused at that point, because its companion started before the close. The check in the claim is only for a job whose cancel was lost. The comparison with `>` is also the rule that `main` uses for each other start, and it keeps a job of a resumed session.
