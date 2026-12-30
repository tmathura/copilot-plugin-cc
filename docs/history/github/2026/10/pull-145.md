---
kind: "pull"
number: 145
title: "[#117] Go past a reclaim lock whose owner is dead"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-27T04:03:53Z"
updated_at: "2026-10-27T04:43:51Z"
closed_at: "2026-10-27T04:36:53Z"
merged_at: "2026-10-27T04:36:53Z"
merge_commit: "757e52bb3bcabed55e02aaf2c5c550d48dc1cacf"
head: "bugfix/117-free-dead-reclaim-lock"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/145"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,107]
version_set: "1.0.20"
release_runs: ["v1.0.20"]
---

# PR #145: [#117] Go past a reclaim lock whose owner is dead

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T04:03:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/145

## Problem

`reclaimDeadLock` (`plugins/copilot/scripts/lib/state.mjs`) frees a dead state lock through a second
lock, `state.json.lock.reclaim`. When that reclaim file belonged to a dead process, the code threw
"The state lock ... .reclaim belongs to process N, which is no longer running. Delete ... and
retry", and nothing ever freed it. A process killed while it held the reclaim lock (a cancel's
`taskkill /F`, a hook kill) left every later state update beside a dead main lock failing:
SessionEnd, cancel and a job's last write, until the user deleted the file by hand. See #117.

## Change

- **The dead reclaim lock is passed, not removed.** The reclaim locks form a chain: the first is
  `state.json.lock.reclaim`; when a level's owner is dead, the next level is
  `state.json.lock.reclaim.<that owner's token>`. Every reclaimer walks the same chain, so only one
  can link its first free level. A dead level is never removed, so the chain never changes under a
  reclaimer that read it a while ago. After it links a level, the reclaimer reads every level it
  passed again and backs off if one changed (a live owner released it and exited before the
  liveness check). Then it re-checks and frees the main lock and releases its level, as before. A
  level that is live, unreadable, has a token that is not a UUID, or repeats a token ends the walk.
- **This departs from the issue's wording** ("remove the reclaim file and try once more"). The plan
  review showed that removing a dead reclaim file, even after a token check, lets two processes
  reclaim at once, so one can remove a lock that a live process took since: two writes to
  `state.json` at once. The fix meets the issue's expected behaviour. A dated scope line on #117
  records it.
- **Timeout messages** beside a dead holder: a live reclaimer is named ("Process N is freeing the
  lock of ended process M; retry when it finishes."); a level that stays unreadable keeps today's
  delete advice; a free chain gives "Process M has ended; retry.". Each level is read as "exists,
  then read", up to three times, so a level handed over between reclaimers is not reported as
  damaged. On `main`, a live first-level reclaimer got the delete advice.
- `docs/operations.md` names the small reclaim files that a killed process can leave, and that the
  plugin goes past them.
- **Release: patch, 1.0.20.** A fix; the timeout messages are named in the `CHANGELOG.md` entry.
- Bug notes: `.specify/bugs/117-free-dead-reclaim-lock/` (`assessment.md`, `fix.md` with five dated
  deviations, `test.md`, `review.html`).
- Known limit: a dead level whose pid the OS gives to a new process looks live and blocks freeing
  the lock until that process ends, the same pid-only limit as every lock owner check today. #114
  (pid identity) now notes the lock owners.

## Testing

- `npm ci --include=dev`, `npm run build`, `npm test` (437 tests: 413 pass, 24 skipped, 0 fail),
  `npm run check-version` (1.0.20), `claude plugin validate .`: all pass.
- `tests/state.test.mjs` (19 reclaim tests): the reported case (the update is written, the dead
  first level stays, the link order is `lock`, `reclaim`, `reclaim.<token>`, `lock`); a chain of
  three dead levels, walked again for a later dead lock; live first and later levels; a non-UUID
  token; a token loop; an unreadable later level; a reclaimer that read the first level before
  another reclaim finished; stale reads of a passed level (taken by a live reclaimer, and released),
  which both fail with the re-read taken out; an unexpected link error with no temporary file left;
  the timeout messages, also for a level handed over during the message's read. The unreadable
  reclaim test and the link-order test pass unchanged.
- Bug test: result `verified` (`test.md`).
- CI runs the same commands on ubuntu, macOS and Windows.

## Plan comparison

- Codex, Copilot and Claude first agreed on the issue's way: when the reclaim link fails and its
  owner is dead, remove the reclaim file after a token check and retry the link once.
- The plan review (Codex, round 1) showed that this breaks the lock's mutual exclusion: two
  reclaimers can both pass the check, the second removes the first one's live reclaim file, and both
  reclaim the main lock, so one can remove a main lock that a live process took since.
- The plan now goes past a dead reclaim lock instead of removing it: the next level is
  `state.json.lock.reclaim.<dead owner's token>`, every reclaimer walks the same chain, and only one
  can link its first free level. Round 2 (Codex, Copilot) showed that removing the passed dead
  levels lets a stalled reclaimer win an old level, so dead levels are never removed. Round 4
  (Copilot) showed a stale read (a live owner released its level and exited before the liveness
  check), so the winner reads every passed level again and backs off if one changed.
- Copilot suggested editing `specs/005-copilot-plugin-port/`; rejected, a merged spec folder is
  history.
- Plan review: 5 rounds with Codex and Copilot; both approve in round 5.

## Review rounds

Review round (`code-review`, Codex, Copilot): 6 rounds. Codex approved every round, Copilot rounds
1 to 5; in round 6 Copilot repeated the pid-reuse point, rejected again with the round 1 reason, and
`code-review` had no change to review. Fixed in the rounds: the timeout messages (a live reclaimer
named, a free chain, a level handed over during the read), the liveness check once per level, tests
for each. Rejected findings:

- code-review (and Copilot round 6): a kept dead level whose pid is reused blocks the chain: the
  same pid-only limit as every lock owner check on `main`; #114 now notes the lock owners.
- code-review: an older version's or the timeout's delete advice during a reclaim: the advice says
  "if no Copilot companion is running"; an older version's message is outside this ticket.
- code-review: dead levels are never cleaned: each needs a process killed in the moment it holds
  that level.
- code-review: a non-UUID token or a loop waits until the timeout: treated as unreadable, as `main`
  treats an unreadable reclaim file.
- code-review: the walk in two functions: one helper; the stop rules differ on purpose.
- code-review: the link-error test mocks `fs.linkSync`: it follows the existing link-order test.
- code-review: a Windows file being deleted reads as unreadable at the timeout: the advice keeps its
  guard, and only one message's text changes.
- code-review: the main lock read during its own handover at the timeout: unchanged from `main`.
- code-review: one ENOENT read in place of the exists-then-read tries: on Windows a file being
  deleted fails with EPERM, so a single read would give the delete advice during a handover.

PR review: 1 round, done. Copilot: no open issues (it suggests a human read of the locking
protocol). CodeRabbit: no actionable comments (its summary covers 48df75f to 99ee83b).

Closes #117

***

**Comment** by `coderabbitai[bot]`, 2026-10-27T04:04:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/145#issuecomment-6433452586

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_start -->

No actionable comments were generated in the recent review.

<details>
<summary><strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="16" height="16" align="absmiddle" alt=""></picture> Recent review info</strong></summary>
<dl>
<dd>

<!-- review_info_content -->
<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</strong></summary>
<dl>
<dd>

- **Source mode**: Auto
- **Repository**: Unavailable
- **Branch**: Unavailable
- **File**: No configuration file from this repository applied
- **Commit**: Unavailable
- **Layers**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `513c2ef7-424c-40dc-97a2-bd6611f6ec58`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 48df75f20e39a6888637061a7e3dcd21fddfd7cc and 99ee83b544667f5043aa572d21cdfa6979c18329.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
<dl>
<dd>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/117-free-dead-reclaim-lock/assessment.md`
* `.specify/bugs/117-free-dead-reclaim-lock/fix.md`
* `.specify/bugs/117-free-dead-reclaim-lock/review.html`
* `.specify/bugs/117-free-dead-reclaim-lock/test.md`
* `docs/operations.md`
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





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>

The state-lock reclaimer now traverses token-named reclaim levels, rechecks previously observed owners, and reports blocker states separately. Tests cover dead and live reclaimers, stale reads, malformed levels, and link errors. The change also adds bug records, operations notes, changelog entries, and version 1.0.20 metadata.

**Changes: Dead reclaim lock recovery**

|Layer / File(s)|Summary|
|:---|:---|
|**Reclaim-chain recovery and race checks** <br> `.specify/bugs/117-free-dead-reclaim-lock/assessment.md`, `.specify/bugs/117-free-dead-reclaim-lock/fix.md`, `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`|The implementation follows dead-owner tokens through reclaim levels and checks passed levels again before removing the dead main lock. Tests cover reuse, chains, and stale-read races. The assessment and fix records describe the protocol and review changes.|
|**Blocker reporting and failure validation** <br> `plugins/copilot/scripts/lib/state.mjs`, `tests/state.test.mjs`, `.specify/bugs/117-free-dead-reclaim-lock/fix.md`, `.specify/bugs/117-free-dead-reclaim-lock/test.md`|Blocker descriptions distinguish live owners, active reclaimers, missing levels, and damaged levels. Reads retry when a level exists without a readable owner. Tests and verification records cover blocker states, timeouts, and link errors.|
|**Bug records and release documentation** <br> `.specify/bugs/117-free-dead-reclaim-lock/review.html`, `.specify/bugs/117-free-dead-reclaim-lock/fix.md`, `docs/operations.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|The review companion presents the bug, reclaim flow, citations, and review checks. Operations documentation describes reclaim files left after a process is killed. The changelog and version metadata record version 1.0.20.|

<!-- change_assessment_start -->
<strong>Priority: <picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/priority-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Normal</strong>

**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"99ee83b544667f5043aa572d21cdfa6979c18329" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>99ee8</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `99ee8`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"99ee83b544667f5043aa572d21cdfa6979c18329","coveredCommitId":"99ee83b544667f5043aa572d21cdfa6979c18329","kind":"reviewed"} -->

No merge-blocking issue was identified. The inspected recovery path retries without removing a live lock.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4 · <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> 1</strong></summary>
<dl>
<dd>

<strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v2.svg" width="14" height="14" align="middle" alt="Failed" title="Failed"></picture></sup> Failed checks: 1 warning</strong>

|     Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                         |
| :---------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 42.86% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surv… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 4 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: allowing recovery to proceed past a reclaim lock owned by a dead process.                                                                      |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The pull request meets the coding requirements in `#117`. `plugins/copilot/scripts/lib/state.mjs` walks token-named reclaim levels, preserves dead levels, rechecks passed levels, and frees the dead main… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within `#117`. The implementation, regression tests, timeout messages, operations documentation, changelog, patch-version updates, and `.specify/bugs/117-free-dead-reclaim-lock/` notes … |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

The pull request meets the coding requirements in `#117`. `plugins/copilot/scripts/lib/state.mjs` walks token-named reclaim levels, preserves dead levels, rechecks passed levels, and frees the dead main lock without removing a level. The tests cover successful recovery, unreadable reclaim files, chain traversal, race conditions, and timeout messages. `tests/state.test.mjs`, `docs/operations.md`, `plugins/copilot/CHANGELOG.md`, and version metadata are updated. The reported required commands pass. The issue records the approved departure from literal removal of the dead reclaim file.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within `#117`. The implementation, regression tests, timeout messages, operations documentation, changelog, patch-version updates, and `.specify/bugs/117-free-dead-reclaim-lock/` notes all document, implement, verify, or release the dead reclaim-lock recovery. No unrelated feature or unrelated behavior is identified.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 42.86% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surviving functions are included; unchanged diff context and fully deleted functions are excluded. Analyzed 7 functions across 2 files. (9 skipped: 9 unsupported.)

**Resolution**

Write docstrings for the functions missing them to satisfy the coverage threshold.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>Finishing Touches: 💡 1</strong></summary>
<dl>
<dd>

<!-- finishing_touch_suggestion:docstrings -->
<details open>
<summary><strong>📝 Generate docstrings: 💡</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId":"3e1879ae-f29b-4d0d-8e06-d12b7ba33d98"} --> Commit to this branch
- [ ] <!-- {"checkboxId":"7962f53c-55bc-4827-bfbf-6a18da830691"} --> Create a new PR

</dd>
</dl>
</details>
<details open>
<summary><strong>🧪 Generate unit tests (beta)</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Commit to this branch
- [ ] <!-- {"checkboxId": "f47ac10b-58cc-4372-a567-0e02b2c3d479", "radioGroupId": "utg-output-choice-group-unknown_comment_id"} --> Create a new PR

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 18376 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=145)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

<details>
<summary><strong>❤️ Share</strong></summary>
<dl>
<dd>

- [X](https://twitter.com/intent/tweet?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A&url=https%3A//coderabbit.ai)
- [Mastodon](https://mastodon.social/share?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A%20https%3A%2F%2Fcoderabbit.ai)
- [Reddit](https://www.reddit.com/submit?title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&text=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code.%20Check%20it%20out%3A%20https%3A//coderabbit.ai)
- [LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcoderabbit.ai&mini=true&title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&summary=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code)

</dd>
</dl>
</details>


<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Comment** by `tmathura`, 2026-10-27T04:43:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/145#issuecomment-6433951148

Release run v1.0.20

Merge commit 757e52bb3bcabed55e02aaf2c5c550d48dc1cacf, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked changes; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | Job completed; `result` shows the change; `math.js` hash changed; no other file changed. |
| 5 background task, then `cancel` | pass | Try 1 ended before the cancel ("already completed"). Try 3: cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40450705118 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.

***

**Review (COMMENTED, on commit `99ee83b544667f5043aa572d21cdfa6979c18329`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-27T04:06:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/145#pullrequestreview-5662095163

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The revised cross-process locking protocol warrants final human review of mutual exclusion and cross-platform file handovers despite the extensive regression coverage.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR addresses #117 by allowing state updates to recover past reclaim locks left by dead processes, rather than requiring manual deletion.

**Changes:**
- Adds token-linked reclaim levels and stale-read checks to preserve exclusive access during recovery.
- Expands recovery and timeout-message tests, including lock handovers and invalid reclaim files.
- Documents the recovery behavior and verification results, and bumps the patch version to 1.0.20.

| File | Description |
| ---- | ----------- |
| `tests/​state.test.mjs` | Tests recovery chains, stale reads, blockers, and timeout messages. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Implements reclaim-chain traversal and clearer timeout diagnostics. |
| `plugins/​copilot/​CHANGELOG.md` | Records the recovery fix and message changes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version to 1.0.20. |
| `package.json` | Bumps the package version to 1.0.20. |
| `package-lock.json` | Synchronizes lockfile version metadata. |
| `docs/​operations.md` | Explains retained reclaim files and automatic recovery. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​test.md` | Records verification results and residual risks. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​review.html` | Provides diagrams and a source-linked review companion. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​fix.md` | Documents implementation details and dated deviations. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​assessment.md` | Records the root cause, recovery design, and rejected alternatives. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions to 1.0.20. |
</details>

<sub>Review effort: Balanced</sub>
