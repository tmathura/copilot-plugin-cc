---
kind: "pull"
number: 347
title: "[#345] Accept a program that the hook kept in SessionEnd tests"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T22:25:55Z"
updated_at: "2026-12-26T22:32:43Z"
closed_at: "2026-12-26T22:32:38Z"
merged_at: "2026-12-26T22:32:38Z"
merge_commit: "3eef829aa0a67ec7aa1aa7a2c5adbc33e138dcdf"
head: "bugfix/345-skip-wait-for-kept-program"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/347"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,59]
version_set: null
release_runs: []
---

# PR #347: [#345] Accept a program that the hook kept in SessionEnd tests

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T22:25:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/347

## Problem

Tests of the SessionEnd hook in `tests/runtime-hooks.test.mjs` still fail now and then on Windows with `Condition not met within 10000 ms` (#345). The hook waits 2 seconds for its stops. When `taskkill` needs longer, the hook keeps the cancelled job with its process number, so that a later cancel can stop the program. That is the design. #340 changed the check of the job, but the tests still waited for the end of the program, and nobody stops it. Seen on 2026-12-26 in two full runs, each time in one test.

## Change

Only the test file changes, so this is not a release.

- `assertJobClosed` now also takes the program of the job. A job that is there must be cancelled. When it still names the program, the hook kept it, and the check ends. In every other case the program must end within the usual 10 seconds.
- Eleven tests use it: the eight that share `assertClosesTheCompanionsJob`, the one with a git that blocks, the one with a job file that cannot be written, and "after SessionEnd, a companion from before the close ...".
- The test with a job file that cannot be written also checks that the hook started the stop of the program.
- "SessionEnd keeps a job whose stop fails ..." ends its other program directly and not with `taskkill`, because it is about the stop that fails.
- "SessionEnd stops three running jobs within 5 s ..." stays strict, because the removal in that time is what it tests. So it can still fail on a very slow computer.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 858 tests, 814 pass, 0 fail, 44 skipped.
- In a copy, each stop of the hook was changed to stop nothing and to report that its time ran out. The 12 changed tests failed with the old file and pass with the new one.
- In the same copy, all 12 fail when the hook stops nothing and removes the job, when it stops nothing and clears the process number, and when it looks in another state folder.
- After the review round, in a copy again: a hook that also stops the program of an old job fails the test of the failing stop. A hook that starts no stop fails that test and the one with a job file that cannot be written.

CI runs the tests on Windows and Linux.

Not checked: a computer that is really that slow; macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the hook keeps a cancelled job when a stop takes longer than it waits, and then nobody ends the program that the test waits for. Only the tests change. One helper checks the job and its worker together, in the same four places.
- Different: Codex and Claude also change "SessionEnd keeps a job whose stop fails ...", where the worker gets a real stop with the same time limit. Copilot leaves it. Codex checks once if the worker is alive, Copilot and Claude keep the wait for its end when the job does not name it any more.
- Not taken: a wait in `finally` for the end of each killed worker (Codex): `kill("SIGKILL")` ends it, and no later check needs its end.
- Taken from the plan review: the test with a job file that cannot be written checks the end of its worker also when the stop worked (Copilot); an import that is no longer used goes away (Copilot); the checks by hand run on the changed tests only, and one of them clears the process number (Codex, Copilot).
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Rejected: do not use the existing `waitFor`, because it looks again every 20 ms (Codex; `main` uses it in the same places, and no new wait is added); wait in `finally` for each killed worker, and a clean-up in the test with three jobs (Codex; as on `main`, and the second matters only when that test fails).

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` nothing, ended because no finding changed a requirement or a contract. One finding of Codex and one of Copilot are fixed. Rejected findings: Copilot: the helper accepts a kept job although the hook may never have started a stop: the issue asks to accept a cancelled job that still names its program, the job does not say if a stop was started, and the test with three jobs fails when the hook starts none.
PR review: 1 round (Copilot: no open issues; CodeRabbit: one finding, rejected). Rejected findings: CodeRabbit: wait in `finally` for the end of each killed worker: `SIGKILL` cannot be refused, the test file stays open until its child processes have ended, and `main` cleans up in the same way.

## State

Nothing is left open.

Closes #345

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T22:26:07Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#issuecomment-8104829306

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>b6703</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `b6703`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"b67034d79cdd9925e91c83b369c949b170dcba18","coveredCommitId":"b67034d79cdd9925e91c83b369c949b170dcba18","kind":"reviewed"} -->

The tests now accept cancelled jobs that retain a still-running worker’s PID, but cleanup can finish before that worker exits. This leaves a bounded test-isolation issue rather than a production behavior change; awaiting worker exit would satisfy the cleanup requirement.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The SessionEnd tests now check job state and worker exit together. They accept a cancelled job that retains the worker PID when the worker is still running. Otherwise, they wait for the worker to exit.

**Changes: SessionEnd test cleanup**

|Layer / File(s)|Summary|
|:---|:---|
|**Check retained jobs and worker exit** <br> `tests/runtime-hooks.test.mjs`|The shared assertion accepts a retained cancelled job only when it still names the worker PID. Otherwise, it waits for the worker to exit. Related tests use this assertion and adjust termination stubs and cleanup checks.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"b67034d79cdd9925e91c83b369c949b170dcba18" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names issue `#345` and says the author accepts a program that the hook kept in the SessionEnd tests. The PR changes only tests/runtime-hooks.test.mjs. Its SessionEnd cleanup tests now accept a… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names issue `#345` and says the author accepts a program that the hook kept in the SessionEnd tests. The PR changes only tests/runtime-hooks.test.mjs. Its SessionEnd cleanup tests now accept a cancelled job that keeps its PID while the worker still runs. The title describes a real part of that change: the tests now accept a kept program. It does not state the main change, which is the test accepting a cancelled job while the worker is still running. It also uses wording that is somewhat unclear. This is a partial match, so the check passes.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=347)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 8556 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `b67034d79cdd9925e91c83b369c949b170dcba18`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T22:27:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#pullrequestreview-6517454780

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the test-only SessionEnd assertion and worker-cleanup changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This test-only PR addresses intermittent Windows SessionEnd failures by accepting cancelled jobs whose worker process ID remains recorded for later cleanup. Production behavior is unchanged.

**Changes:**
- Checks job state and worker termination together, accepting retained cancelled jobs.
- Updates stop handling while preserving failures for running workers whose process IDs are no longer retained.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-hooks.test.mjs` | Updates closure assertions, stop-attempt checks, and worker cleanup for SessionEnd tests. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `b67034d79cdd9925e91c83b369c949b170dcba18`)** by `coderabbitai[bot]`, 2026-12-26T22:28:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#pullrequestreview-6517461420

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /><img width="37" height="16" alt="Minor" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li>Await worker exit during test cleanup.<!-- actionable-inline:ea345df484f17593d368ce5fad614c09bde42d624c0cb2a843f62c92a1ea641f --></li>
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
- **Run ID**: `13e3f15b-9b11-43b4-bc4d-35a9d24f7c69`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between d1ab848d3c1aa6fd13b7ac34296e2a4bf1069106 and b67034d79cdd9925e91c83b369c949b170dcba18.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</summary>
<dl>
<dd>
<br>

* `tests/runtime-hooks.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=9d4dc8df-2830-4217-a3cf-d7b85eb9340d attempt=e1917f10-d975-4b8d-8341-6c6101df9417 batch=1/1 -->

***

**Review (COMMENTED, on commit `b67034d79cdd9925e91c83b369c949b170dcba18`)** by `tmathura`, 2026-12-26T22:32:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#pullrequestreview-6517487207

_(empty)_

***

**Review (COMMENTED, on commit `b67034d79cdd9925e91c83b369c949b170dcba18`)** by `coderabbitai[bot]`, 2026-12-26T22:32:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#pullrequestreview-6517488611

_(empty)_

***

**Review thread on `tests/runtime-hooks.test.mjs` line 900 (resolved)** by `coderabbitai`, 2026-12-26T22:28:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#discussion_r5063126835

<!-- coderabbit-ai-generated:v1 -->

**<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/amber-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minor** · **Stability & Availability** · **Low value**

**Await worker exit during test cleanup.**

This return now permits a successful test while its worker is still running. The affected `finally` blocks (lines 755, 930, 993, and 1180–1181) send `SIGKILL` without awaiting exit, so the worker can briefly remain alive after the test finishes. That violates issue `#345`’s requirement that no test program remain running after its test; it does not imply a permanent orphan.

Keep the retained-PID assertion, but await worker exit after sending `SIGKILL` in each affected cleanup, unless it has already exited. Include both workers in the closed-session test.

<!-- fingerprinting:phantom:poseidon:wombat61 -->

<!-- cr-indicator-types:potential_issue -->

<!-- cr-comment:v1:ff7fdee736661f58b319c2b5 -->

<!-- This is an auto-generated comment by CodeRabbit -->

***

**Reply in the thread** by `tmathura`, 2026-12-26T22:32:17Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#discussion_r5063143384

Not changed. `SIGKILL` cannot be refused, and each worker is a normal child of the test file, so Node keeps the test file open until the worker has ended. No worker outlives its test file, and no later test looks at these workers. `main` cleans up in the same way. The plan review rejected the same point.

***

**Reply in the thread** by `coderabbitai`, 2026-12-26T22:32:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/347#discussion_r5063144252

<!-- coderabbit-ai-generated:v1 -->

@tmathura Thanks for explaining. The workers do not outlive the test file, and later tests do not use them.

An individual test can still finish before its worker exits, so I’m not marking the finding as addressed. I accept your decision to leave the cleanup unchanged.

<sub><i>You are interacting with an AI system.</i></sub>

<!-- This is an auto-generated reply by CodeRabbit -->
