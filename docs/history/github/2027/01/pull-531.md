---
kind: "pull"
number: 531
title: "[#524] Name the error in the summary of a job that ended with an error"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2027-01-01T12:48:29Z"
updated_at: "2027-01-01T13:03:28Z"
closed_at: "2027-01-01T12:55:17Z"
merged_at: "2027-01-01T12:55:17Z"
merge_commit: "9f1992dd131f0fa646899482198ed60cf56f9334"
head: "bugfix/524-name-error-in-job-summary"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/531"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,64]
version_set: "1.0.72"
release_runs: ["v1.0.72"]
---

# PR #531: [#524] Name the error in the summary of a job that ended with an error

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T12:48:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/531

## Problem

When the run of a job ended with an error, the job was `failed`, but its summary stayed the text of the request. So `/copilot:status` gave no reason, and it did not say when a Copilot could still run. Example: with a Copilot CLI that is too old, a failed task had the summary "look at it".

## Change

- The `catch` in `runTrackedJob` now also saves a summary, in the job list and in the job file. Tasks and reviews share this code.
- The summary is `Task failed: ` or `Review failed: ` and the first line of the error.
- When Copilot could not be stopped, the summary is that error. A later `/copilot:cancel` that works puts the earlier summary back, with the code that was there.
- `errorMessage`, what the task and review commands print, and their exit codes did not change.
- The docs and the row in the README on the difference from the Codex plugin name it.
- Patch release 1.0.72, because it only fixes a defect.

Bug notes: [`.specify/bugs/524-name-error-in-job-summary/`](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/524-name-error-in-job-summary). Constitution Check: each principle is met or not relevant. Deviations in `fix.md`: none.

Upstream keeps the old summary too. No code was taken from there.

## Testing

On Windows 11, by the workflow session:

- `npm ci`, `npm run build`, `npm run check-version` and `claude plugin validate .` passed.
- The tests of `npm test` passed, with 4 test files at a time (`node --test --test-concurrency=4 tests/*.test.mjs`), because this computer is slow: 1299 tests, 1256 passed, 0 failed, 43 skipped.
- Five new tests: a task and a review that end with an error of two lines; a task and a review with a Copilot CLI that is too old; a failed task whose Copilot cannot be stopped, also after a cancel. All five failed before the fix.

CI runs `npm test` on Linux and Windows for the head of this PR. Both passed.

Not checked: a real Copilot that cannot be stopped; the tests use a fake one. Not run on macOS.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: the `catch` in `runTrackedJob` also saves a summary, in the job list and in the job file. When Copilot still runs, it is the error of the stop, and `runSummary` keeps the earlier summary. For any other error it is `Task failed: ` or `Review failed: ` and the first line.
- All three use the code of `/copilot:cancel` that is there: it puts the earlier summary back after a stop that worked.
- Taken from Codex: a test with an error of two lines. Taken from Copilot CLI: the change in `docs/operations.md` and in the README row.
- Added by Claude: a test with a Copilot CLI that is too old, which shows the fault in both commands, and the limits of the change in the bug notes.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI needs-attention, `code-review` approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex: when the job file cannot be written during a cancel that works, it keeps the stop error as its summary: rare case; the commands show the summary of the job list, which is right, and `main` leaves the old pid and error in the job file in the same case. Copilot CLI: a run that succeeded and whose Copilot cannot be stopped has the stop error only in the job list: out of scope; `main` does this, and the issue is about runs that end with an error.
PR review: 1 round, Copilot (GitHub) no open issues. Rejected findings: none.

CodeRabbit: not available for d178f972 (review limit reached).

### Copilot (GitHub) closing review (2027-01-01, head d178f972): Copilot (GitHub) no open issues (review 6583412896)

## State

Known limits, named in the bug notes: a background worker that could not start, or that stopped before its run began, keeps the text of the request as its summary. After a cancel that stopped the left Copilot, the summary is the text of the request again, because the reason of the failed run is not known there.

Closes #524

***

**Comment** by `coderabbitai[bot]`, 2027-01-01T12:48:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/531#issuecomment-8281345305

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

### Review limit reached

**Next included review available in 16 minutes.**

<sub>[Rate limits](https://docs.coderabbit.ai/management/rate-limits#how-the-allowance-refills)</sub>

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



<sub>[CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=531) reviews open-source projects for free.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2027-01-01T13:03:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/531#issuecomment-8281599275

Release run v1.0.72

On Windows, on the merge commit 9f1992d, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 53141425913](https://github.com/tmathura/copilot-plugin-cc/actions/runs/53141425913) ended with success |

Steps 1 to 3 ran one after the other, because the computer is low on memory.

***

**Review (COMMENTED, on commit `d178f972e723b9fd57e0cd9de95da418d48312d9`)** by `copilot-pull-request-reviewer[bot]`, 2027-01-01T12:50:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/531#pullrequestreview-6583412896

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the failure-summary update.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Makes failed task and review summaries explain the error in `/copilot:status`, using the shared job-tracking code.

**Changes:**
- Saves error summaries in both the job list and job file.
- Adds regression coverage for multiline errors, unsupported CLI versions, failed stops, and later cancellation.
- Documents the behavior and bumps the patch version to 1.0.72.

| File | Description |
| ---- | ----------- |
| `tests/​tracked-jobs.test.mjs` | Tests multiline task and review errors. |
| `tests/​runtime-task.test.mjs` | Tests unsupported CLI error summaries. |
| `tests/​runtime-jobs.test.mjs` | Tests failed stops and cancellation recovery. |
| `README.md` | Documents failure-summary behavior. |
| `plugins/​copilot/​scripts/​lib/​tracked-jobs.mjs` | Saves summaries when a run throws. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​operations.md` | Explains error-summary formats. |
| `.specify/​bugs/​524-name-error-in-job-summary/​test.md` | Records verification results and limits. |
| `.specify/​bugs/​524-name-error-in-job-summary/​review.md` | Provides the review companion. |
| `.specify/​bugs/​524-name-error-in-job-summary/​review-rounds.md` | Records review findings and dispositions. |
| `.specify/​bugs/​524-name-error-in-job-summary/​fix.md` | Describes implementation and regression tests. |
| `.specify/​bugs/​524-name-error-in-job-summary/​assessment.md` | Documents the cause, remedy, and scope. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
