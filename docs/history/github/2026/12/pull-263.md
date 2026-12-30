---
kind: "pull"
number: 263
title: "[#103] Tell a stopped process from a new one with the same pid"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-24T09:46:14Z"
updated_at: "2026-12-24T10:06:10Z"
closed_at: "2026-12-24T10:06:05Z"
merged_at: "2026-12-24T10:06:05Z"
merge_commit: "0bca11dad18349ad708834b4ae42bde8e8d092e0"
head: "feature/103-sessionend-stop-test-windows"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/263"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,66]
version_set: null
release_runs: []
---

# PR #263: [#103] Tell a stopped process from a new one with the same pid

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-24T09:46:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/263

## Problem
The test "SessionEnd stops three running jobs within 5 s, also a Copilot whose companion is dead, and removes only those jobs" fails now and then in the Windows CI job. All 8 failures that #103 lists are `Condition not met within 2000 ms` at the same check, the wait for every stopped pid to be gone.

**The cause is pid reuse.** While the hook stops the old jobs, the test starts new ones. Windows can give the pid of a stopped process to a new process, so `isAlive(pid)` sees a live process that is not the test's. The resumed job runs until the test cancels it, so the pid stays alive for the whole wait.

Evidence:

- **Reproduced under load on Windows 11** (4 or 5 loops of the test at once, on a copy with extra output): 7 failures at this wait. In each one, an old pid belonged to a process that started after the hook did. In several it was the resumed job's own Copilot or its child.
- **A slow `taskkill` does not fit.** The failed CI runs took 4.7 to 5.8 s, with 2 s of that in the wait that failed. The fastest one leaves 2.7 s for three job starts and the hook. A hook that runs out of time needs about 2.1 s, which leaves under 0.6 s for the starts; they took 1.2 s or more here. The CI logs show no pids, so there is no direct proof for CI.

## Change
Only `tests/runtime-hooks.test.mjs` changes. The plugin does not change, so this is no release.

- Each process of the three old jobs opens one connection to the test, through a small file that `NODE_OPTIONS` loads. The system closes the connection when that process ends. A new process with the same pid has no part in it.
- Before the stop, the test waits until all 9 processes have an open connection. After the stop, it waits until those connections are closed, with the same 2 s limit.
- Every other check and limit stays: the 5 s limit of the hook, the job and log checks, and the new jobs that start during the stop.

## Testing
- Install, `npm run build`, `npm run test:short`, `npm run check-version` and `claude plugin validate .` passed on Windows 11.
- **A process left running still fails the test:** with every stop of one job skipped in a scratch copy of the hook, the test fails at this wait. The prototype showed exactly 3 open connections: the companion, its Copilot and the child.
- **A reused pid passes:** in 59 runs of the prototype under load, all passed, and in 2 of them an old pid was alive again.
- The final code passed 43 of 43 runs under load, and a run with spaces in the temp path and `NODE_OPTIONS` set.
- 20 full `npm test` runs in a row on Windows, with a new `npm ci` before runs 1, 6, 11 and 16: all 20 passed (591 passed, 0 failed and 42 skipped in each).
- CI covers Ubuntu and Windows.

Not checked: macOS, because its CI job is paused (#244).

## Plan comparison

Codex and Copilot wrote blind plans. All three plans agree on the cause (pid reuse), on a change to the test only, on keeping the 5 s limit, the job assertions and the overlap with the new jobs, and that a longer wait does not help.

- **They differ in the identity check.** Codex and Copilot compare the start time of a live pid with the time the hook started. Claude ties each process of the old jobs to a connection, which the system closes when that process ends.
- **Taken: the connection.** Node cannot read a start time. On Windows it needs PowerShell, which the constitution (Principle V) forbids for repo scripts, or `wmic`, which new Windows images do not have. A connection belongs to one process, so it needs no clock and no lookup.
- **From Codex:** a check that cannot see a process must never count it as stopped. A process that never connects fails the test before the stop.
- **From Copilot:** prove both sides, a reused pid that passes and an old process that fails.
- **Not taken:** a shared helper in `tests/runtime-helpers.mjs`, because one test uses it.

Plan review: 2 rounds, last result needs-attention (Codex, Copilot), ended because no finding changed a requirement or a contract. Applied: each connection must be open before the stop; the macOS criterion; a run with spaces in the temp path and with `NODE_OPTIONS` set. Rejected:

- Codex, Copilot: a process that got an old pid before the hook started must fail the test. It is no process of the stopped job, so the hook has nothing to stop, and failing on it brings the false failure back.
- Codex: a connection can close while its process lives. Nothing in these processes closes it, and an error on it means that the other end is gone.
- Codex: stop the detached jobs when the test fails. `main` leaves them today too, and the issue does not ask for it.
- Codex: require nine distinct connections. A job that hangs does not end before the stop, so its pid cannot be given away.
- Codex: a sabotage run that leaves only the child. The run that skips one job's stop leaves exactly three open connections, and one is the child's.

loop ended: no finding changed a requirement or a contract

Dropped in a review round: a named pipe on Windows and a Unix socket elsewhere. A long temp folder passes the length limit of a Unix socket path. A free port of 127.0.0.1 works the same on every OS.

## Review rounds
Review round (`code-review`, Codex, Copilot): 1 round, last result no findings (`code-review`), needs-attention (Codex), approve (Copilot), ended because no finding changed a requirement or a contract. Rejected findings: Codex: check again just before the hook starts that the other eight connections are open: on Windows the first job's Copilot and its child end together with the killed companion, so the check would fail each time, and `main` has no such check either.
PR review: 1 round, no open issues (Copilot), no actionable comments (CodeRabbit). Rejected findings: none.

## State
**A bug in the plugin is left for #114, which was open already.** The same load runs showed that the SessionEnd hook can stop a process that is not its own. The first job's companion is dead before the hook starts. When Windows had given its pid to a new process, `taskkill` stopped that process, in 7 of 153 logged runs. This can still fail this test on rare occasions, at other lines than the one in #103. None of the 8 failed CI runs shows it.

Closes #103

***

**Comment** by `coderabbitai[bot]`, 2026-12-24T09:46:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/263#issuecomment-8028649548

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>70d38</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `70d38`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"70d3837d58d9c6165619916b80323af869618f90","coveredCommitId":"70d3837d58d9c6165619916b80323af869618f90","kind":"reviewed"} -->

The change replaces PID-only checks with socket-based process tracking in the SessionEnd test, without changing plugin behavior. No concrete merge-blocking defect is established; the required consecutive Windows full-suite runs remain pending.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The `SessionEnd` test now tracks job processes through local socket connections. It waits for connections before stopping jobs, then checks that they close within two seconds instead of relying on PID liveness.

**Changes: SessionEnd process tracking**

|Layer / File(s)|Summary|
|:---|:---|
|**Track stopped job processes** <br> `tests/runtime-hooks.test.mjs`|The test starts a local TCP server and injects a preload through `NODE_OPTIONS`. It waits for connections from the companion, Copilot, and child processes, confirms the companion’s connection closes after it is killed, and checks that all tracked connections close within two seconds.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"70d3837d58d9c6165619916b80323af869618f90" -->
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#103`] Tell a stopped process from a new one with the same pid" names the main change: the test now distinguishes old processes from new processes that reuse a PID, using a connection-based… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#103`] Tell a stopped process from a new one with the same pid" names the main change: the test now distinguishes old processes from new processes that reuse a PID, using a connection-based check instead of PID-only liveness. The PR objectives confirm that PID reuse on Windows is the identified cause and that the test now uses connections to track the old processes. The title is specific and matches the changeset. The issue number prefix is acceptable and does not hurt clarity.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=263)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `633754c1-7376-4d71-9386-b152db9a5a1b`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between bc6c5ed8cd19538434412eeb14842edbf460bf2c and 70d3837d58d9c6165619916b80323af869618f90.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</strong></summary>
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

<!-- recent_review_end -->


<!-- internal state start -->


<!-- [left out: 8168 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `70d3837d58d9c6165619916b80323af869618f90`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-24T09:48:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/263#pullrequestreview-6494336394

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The required 20 consecutive full Windows test runs, including runs after npm ci, remain in progress, and passing Ubuntu/Windows CI results still need confirmation.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #103’s intermittent Windows test failure by tracking original processes independently of reused process IDs. Plugin behavior is unchanged.

**Changes:**
- Tracks each old job process through a dedicated connection.
- Waits for connections to close instead of checking PID liveness.
- Preserves shutdown deadlines, job assertions, and overlapping job starts.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-hooks.test.mjs` | Adds connection-based process tracking and updates shutdown checks. |
</details>

<sub>Review effort: Balanced</sub>
