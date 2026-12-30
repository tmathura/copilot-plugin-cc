---
kind: "pull"
number: 100
title: "[#99] Run stoppable background calls with exec"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-20T04:49:18Z"
updated_at: "2026-10-20T04:53:37Z"
closed_at: "2026-10-20T04:53:34Z"
merged_at: "2026-10-20T04:53:34Z"
merge_commit: "60f6f3f7f58e789a48f6ab2250f9405237fce35d"
head: "feature/99-leave-no-timer-process"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/100"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,53]
version_set: null
release_runs: []
---

# PR #100: [#99] Run stoppable background calls with exec

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T04:49:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/100

## Problem
REFERENCE.md "Background calls" started a background `sleep 1800` timer with each Codex or Copilot call and stopped it with `TaskStop`. On Windows, `TaskStop` ends the Git Bash shell but not the `sleep.exe` it started, so every timer ran its full 30 minutes. In one `workflow-auto` run, 15 such `sleep.exe` were left. In the v1.0.15 release run, one of them held the pid of a Copilot process that the run had recorded, so cleanup found that pid "still answering". By the rule that would have held the release. Issue #99.

## Change
- `.claude/skills/workflow-common/REFERENCE.md` "Background calls": one rule. In each background Bash call that may be stopped with `TaskStop`, the last command is `exec <command>`, and nothing else in the call starts a process. Only the `MAIN=`/`WT_ROOT=` lines, a `cd "<dir>" &&` and a `< "<file>"` may come with it. The rule has three real examples and the reason. It also says plainly that `exec` does not end the processes the program starts, so the "possible leftover process" rules still apply to those.
- The calls that may be stopped now use it: the timers (`exec sleep 1800`), the blind-plan and code review round reviewer calls (`exec node ...`), the release run's background `claude -p` and Stop hook calls (`cd "<repo>" && exec ...`, each with its own timer), step 9's `gh run watch` (with its own timer) and its `sleep 30` waits, and `workflow-auto`'s CodeRabbit wait. Foreground calls keep their subshell. The 30-minute limit and the rules for a call still running at its limit are unchanged.
- "Shell and paths" names `cd` and `exec` as builtins and `sleep` as a tool. Release step 6 quotes its input file as `< "<file>"`.

Not a release: no file under `plugins/copilot/`.

## Testing
On Windows 11 (Git Bash, Claude Code background Bash calls), each stopped with `TaskStop` a few seconds after it started, then the process list was checked:

| Form | Left running? |
| --- | --- |
| `sleep 303` (the old form) | yes, `sleep.exe` |
| `exec sleep 301` | no |
| `node -e "setTimeout(...)"` | no |
| `cd "<dir>" && exec sleep 304` | no |
| `exec node -e "setTimeout(...)"` | no |
| `(cd "<dir>" && exec sleep 306)` (a subshell) | yes, `sleep.exe` |
| `cd "<dir>" && exec env -u X FOO=1 node -e "setTimeout(...)" < <file>` | no (no `node`, no `env`) |
| `exec env -u CLAUDE_PLUGIN_DATA claude -p '<long prompt>'` (`claude` is a native program) | no (no `bash`, `env` or `claude` left) |

In the ticket worktree, the worktree guard allowed `exec node "<literal path>" ... '<focus text>'`. Every reviewer call and timer of this ticket's review rounds used the new forms, and the process list then showed no `sleep.exe` from them.

`npm ci --include=dev`, `npm run build`, `npm test` (287 tests, 0 failed), `npm run check-version` and `claude plugin validate .` pass. Two timing tests failed once each in full runs right after `npm ci` ("SessionEnd stops three running jobs within 5 s" and "above the inline limit, the gate passes the patch folder"). Both passed alone and in the later full runs. This PR changes only docs and skills.

## Plan comparison
- **Agree:** Claude, Codex and Copilot find the same root cause: a separate timer that `TaskStop` does not end on Windows. All three keep the 30-minute limit and the rules for a call that is still running at its limit. None uses `timeout`, because stock macOS does not have it. All three cover the release run's calls.
- **Differ:** Codex and Copilot both add a Node wrapper script that runs each call with its own deadline and stops its process tree, plus tests for it. Claude uses `exec` on the existing commands instead. Tests on Windows showed that `TaskStop` leaves a `sleep.exe` (or an `env.exe`) that the shell started, unless the shell has become that command with `exec`. A subshell around the `exec` brings the leak back. This needs no new file, no new exit-code rule and no new tests. A wrapper would also stop a reviewer's children at the limit, which the issue does not ask for; the existing "possible leftover" rules cover them.
- **Plan review (6 rounds):** each release background call and step 9's `gh run watch` get their own timer. The rule names the one allowed form: the `MAIN=` and `WT_ROOT=` lines, an optional `cd "<dir>" &&`, then one `exec <program>` with at most a `< <file>` redirect, and nothing after it. Step 9's `sleep 30` waits and `workflow-auto`'s CodeRabbit wait use `exec` too. A running `exec env … claude -p` stopped with `TaskStop` left no process.

## Review rounds
Review round (`code-review`, Codex, Copilot): 15 rounds; last result approve for Codex, every Copilot finding rejected in an earlier round, every `code-review` finding rejected. Codex approved every round. Most rounds reworded the one paragraph that says which call forms are allowed: lists of what is not allowed kept leaving gaps, and a closed list of arguments was too strict for the real calls. The final form says what the call must do, names its allowed parts and gives three examples. Rejected findings (main ones):
- Copilot (rounds 1, 5, 6, 8, 9, 11, 12, 15): `exec` of a native program or `env` is unverified on Windows: the tests above stopped each form and found nothing left.
- code-review: use a Node wrapper, a native timer or the Monitor tool, or enforce the form in the worktree guard: the plan chose `exec` (tested, no new file), and the guard is part of Claude Code.
- code-review: `gh pr checks --watch`, the `poll-reviews.mjs` wait and the second `gh run watch` after a rerun: the first two end by themselves and are never stopped; the rerun watch is the same watch with its timer.
- code-review (round 15): bring back the list of forbidden forms (`( ... )`, pipes, `||`): round 14 removed it because it contradicted the rule; "Only these may come with it" excludes them.
- Copilot: a stopped release call's children are not named: the release Cleanup already treats a stopped `claude -p` call like a pid that still answers.

PR review: 1 round, done (Copilot: no findings; CodeRabbit: no findings).

Closes #99

***

**Comment** by `coderabbitai[bot]`, 2026-10-20T04:49:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/100#issuecomment-6283636507

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_start -->

No actionable comments were generated in the recent review. 🎉

<details>
<summary><strong>ℹ️ Recent review info</strong></summary>
<dl>
<dd>

<details>
<summary><strong>⚙️ Run configuration</strong></summary>
<dl>
<dd>

- **Configuration used**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `034df5d7-f745-4c44-b39d-4d6c92fdbc9b`

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 223b6350bb88b08417a35fdcbd8ff8ae6053893c and 87c41fca2c3f201a1f6b4b1d3c04180d797baf45.

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing: 2</strong></summary>
<dl>
<dd>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/REFERENCE.md`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 9 remain after this review.

</dd>
</dl>
</details>





<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

The workflow documentation now requires `exec` for specified background reviewer calls and timers. Release-run instructions also specify subshell execution and timed CI polling. The workflow-auto rate-limit wait uses background `exec sleep`.

**Changes: Workflow Process Rules**

|Layer / File(s)|Summary|
|:---|:---|
|**Background call conventions** <br> `.claude/skills/workflow-common/REFERENCE.md`|The reference expands the permitted POSIX tools and specifies `exec` forms for reviewer calls and timers that may be stopped.|
|**Release and workflow-auto process handling** <br> `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-auto/SKILL.md`|Release-run instructions add subshell execution, timed background calls, and CI polling rules. The workflow-auto rate-limit wait uses background `exec sleep`.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal

**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"87c41fca2c3f201a1f6b4b1d3c04180d797baf45" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong>⚪ Minimal</strong> · up to <code>87c41</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `87c41`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"87c41fca2c3f201a1f6b4b1d3c04180d797baf45","coveredCommitId":"87c41fca2c3f201a1f6b4b1d3c04180d797baf45","kind":"reviewed"} -->

The workflow documentation changes preserve the stated process-lifecycle and timeout behavior.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 5</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly identifies the main change: using exec for stoppable background calls. It is concise and directly related to the workflow documentation updates.                                        |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#99` is open and directly linked. The diff changes only workflow skills and `REFERENCE.md`. It requires stoppable background calls to end with `exec`, updates reviewer calls, timers, release `cla… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within Issue `#99`. The `Shell and paths` update documents the required `exec` and `sleep` tools. The foreground subshell clarification and quoted release input redirect support the com… |
|     Docstring Coverage     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0… |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#99` is open and directly linked. The diff changes only workflow skills and `REFERENCE.md`. It requires stoppable background calls to end with `exec`, updates reviewer calls, timers, release `claude -p` and Stop hook calls, CI watches, waits, and the CodeRabbit wait, and keeps the 30-minute limit and over-limit handling. The documented command form covers the Windows `TaskStop` process leak. The PR summary reports Windows process checks and passing validation, including 287 tests.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within Issue `#99`. The `Shell and paths` update documents the required `exec` and `sleep` tools. The foreground subshell clarification and quoted release input redirect support the command-form rules. The CodeRabbit, CI watch, reviewer, timer, release, and Stop hook edits apply the same process-safety requirement. No unrelated product code or `plugins/copilot/` file changes appear in the diff.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

No functions found in the changed files to evaluate docstring coverage. Skipping docstring coverage check. Docstring coverage is scoped to functions touched by this diff. Analyzed 0 functions across 0 files. (2 skipped: 2 unsupported.)

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- finishing_touch_checkbox_start -->

<details>
<summary><strong>✨ Finishing Touches</strong></summary>
<dl>
<dd>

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


<!-- [left out: 9920 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->






<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `87c41fca2c3f201a1f6b4b1d3c04180d797baf45`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-20T04:50:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/100#pullrequestreview-5580885843

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The scoped workflow changes consistently apply the Windows-tested command forms while preserving timeout and cleanup safeguards.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates workflow instructions to prevent stopped background calls from leaving timer processes running on Windows, addressing #99 without changing plugin runtime code.

**Changes:**
- Requires `exec` for stoppable background calls and timers.
- Applies the rule to reviewers, release checks, and CodeRabbit waits.
- Preserves 30-minute limits and leftover-process safeguards.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Defines safe background command forms and updates review and release procedures. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Uses `exec sleep` for CodeRabbit rate-limit waits. |
</details>

<sub>Review effort: Balanced</sub>
