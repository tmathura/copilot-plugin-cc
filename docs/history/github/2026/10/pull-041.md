---
kind: "pull"
number: 41
title: "[#18] Match an explicit result reference against all jobs first"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-12T18:34:23Z"
updated_at: "2026-10-12T18:41:20Z"
closed_at: "2026-10-12T18:41:17Z"
merged_at: "2026-10-12T18:41:17Z"
merge_commit: "839df3a6db1cfbe7a54e1cb054cc3146deceb725"
head: "bugfix/18-match-result-reference-all-jobs"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/41"
headings: ["Problem","Change","Testing","Review rounds","Summary by CodeRabbit"]
body_text: true
body_lines: [10,52]
version_set: "1.0.5"
release_runs: []
---

# PR #41: [#18] Match an explicit result reference against all jobs first

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T18:34:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/41

## Problem

`resolveResultJob` in `plugins/copilot/scripts/lib/job-control.mjs` kept only finished jobs before it matched an explicit reference. So with a running `task-abc` and a finished `task-abcdef`, `/copilot:result task-abc` showed the result of `task-abcdef`. With no finished job of that prefix, the full id of a running job said "No job found" instead of "is still running". The bug comes from upstream codex-plugin-cc (`db52e28`). See #18.

## Change

- An explicit reference is matched against every job of the workspace first (exact id, then a unique prefix), as `resolveCancelableJob` already does. Then the matched job's status is checked: a queued or running job gives "Job <id> is still <status>".
- A call without a reference still picks the newest finished job of the current session, or reports the newest running one when none has finished.
- The ambiguous-prefix and unknown-reference errors are kept. The old "No finished job found" line could never run, because the lookup threw "No job found" first, so it is removed.
- README "Differences from the Codex plugin" (correctness) and the file's upstream change notice describe the change. A short prefix that fits both a finished and a running job is now ambiguous, as for cancel.
- Patch release 1.0.5 (a fix; no command, flag or output shape changes), with its `CHANGELOG.md` entry.

## Testing

- New tests in `tests/job-control.test.mjs`: a running `task-abc` with a finished `task-abcdef` (and a queued job) reports "still running"; an exact finished id wins over a longer id; ambiguous and unknown references; a prefix that fits a finished and a running job; no reference picks the newest finished job, not a newer running one.
- `npm test` (230 pass, 13 skipped, 0 fail), `npm run build`, `npm run check-version` and `claude plugin validate .` pass locally on Windows. CI runs the tests on Windows, macOS and Linux.

## Review rounds

Code review before commit: 5 findings. 2 confirmed and fixed: the README names the new ambiguity, and the no-reference branch is simpler. 3 rejected:

- Match only the exact id against all jobs: the issue asks for the prefix to match all jobs too.
- An unknown status counts as finished: this is the same rule as the status view, and stored jobs always have one of the five statuses.
- The message change: the old line was unreachable.

Codex and Copilot: 2 rounds. Round 1: Codex approved and suggested a test for the mixed-status prefix, which was added. Copilot's one finding (the message change) was rejected for the same reason as above. Round 2: both approve.
PR review round 1: Copilot found 2 wording errors (a queued job says "still queued", in the README and the CHANGELOG), both fixed; CodeRabbit had no findings. Codex and Copilot approved the fix.

Closes #18


<!-- This is an auto-generated comment: release notes by coderabbit.ai -->

## Summary by CodeRabbit

* **Bug Fixes**
  * `/copilot:result` now matches job references against queued, running, and finished jobs. Providing the full ID of a queued or running job reports its current state instead of returning another job’s result or claiming the job was not found.
  * Prefixes matching both a finished and an active job are reported as ambiguous.
  * Without an ID, the command selects the newest finished job, or the newest job if none have finished.
* **Documentation**
  * Clarified job ID matching and how it differs from Codex.

<!-- end of auto-generated comment: release notes by coderabbit.ai -->

***

**Comment** by `coderabbitai[bot]`, 2026-10-12T18:34:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#issuecomment-6130296245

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
- **Run ID**: `9b6771fd-ae3c-45d9-9f00-9d9f0997f789`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📥 Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 4c6e9b154dc6315c56f9027061e789f7edee5daf and 3c7c8fabce4a1ec6d78b59e438c80b33b88913c1.

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>📒 Files selected for processing (2)</strong></summary>
<dl>
<dd>

* `README.md`
* `plugins/copilot/CHANGELOG.md`

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>🚧 Files skipped from review as they are similar to previous changes (2)</strong></summary>
<dl>
<dd>

* plugins/copilot/CHANGELOG.md
* README.md

<hr>

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 10 included reviews per hour; 5 remain after this review.

<hr>

</dd>
</dl>
</details>

---



<!-- recent_review_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

<details>
<summary><strong>📝 Walkthrough</strong></summary>
<dl>
<dd>

## Walkthrough

`/copilot:result` now matches an explicit reference against all jobs before checking status. It reports queued or running matches as still running. Without a reference, it selects the newest finished job. Release metadata changes to version 1.0.5.

### Changes

**Copilot result job lookup**

|Layer / File(s)|Summary|
|:---|:---|
|**Resolve references and verify status** <br> `plugins/copilot/scripts/lib/job-control.mjs`, `tests/job-control.test.mjs`, `README.md`, `plugins/copilot/CHANGELOG.md`|The resolver matches an explicit reference against all jobs before checking status. It reports queued or running matches and selects the newest finished job when no reference is supplied. Tests and documentation describe these behaviors.|
|**Update release version** <br> `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|The package, plugin, and marketplace version values change from 1.0.4 to 1.0.5.|

<!-- change_assessment_start -->
**Priority:** ➖ Normal



**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"3c7c8fabce4a1ec6d78b59e438c80b33b88913c1" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->



</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- final_review_risk_start -->
**Merge Risk:** **⚪ Minimal** · up to `3c7c8`
<!-- final_review_risk_coverage:{"sourceCommitId":"3c7c8fabce4a1ec6d78b59e438c80b33b88913c1","coveredCommitId":"3c7c8fabce4a1ec6d78b59e438c80b33b88913c1","kind":"reviewed"} -->

The result lookup preserves the requested matching and status behavior, and release versions are consistent. No issue identified here prevents merging after normal checks.
<!-- final_review_risk_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v1.svg" width="14" height="17" align="middle" alt="Passed" title="Passed"></picture></sup> 4 | <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-failed-14-v1.svg" width="14" height="17" align="middle" alt="Failed" title="Failed"></picture></sup> 1</strong></summary>
<dl>
<dd>

**❌ Failed checks (1 warning)**

|     Check name     |                                              Status                                              | Explanation                                                                                                                                                                                               | Resolution                                                                         |
| :---------------- | :----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 0.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 2 functions across 2 files. (2 skipped: 2 … | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong>✅ Passed checks (4 passed)</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#18` requires all-job matching for explicit references, exact-ID precedence, unique-prefix matching, status checks for queued or running jobs, preserved ambiguous and unknown-reference errors, un… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes remain within issue `#18`. The implementation and tests support result-job resolution. The README, upstream change notice, changelog, and patch-version updates document and package the fix. … |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: matching an explicit result reference against all jobs before checking status.                                                                 |

<hr>

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Docstring Coverage</strong></summary>
<dl>
<dd>

**Explanation**

Docstring coverage is 0.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 2 functions across 2 files. (2 skipped: 2 unsupported.)

</dd>
</dl>
</details>

<hr>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

- [ ] <!-- {"checkboxId":"585bb3f6-faf5-4dbf-96d2-74e382adf19a"} --> Fix all pre-merge checks with AI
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

<hr>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 12064 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->

---




<sub>Comment `@coderabbitai help` to get the list of available commands.</sub>

<!-- tips_end -->

***

**Review (COMMENTED, on commit `4c6e9b154dc6315c56f9027061e789f7edee5daf`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T18:36:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#pullrequestreview-5494687601

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The implementation and tests satisfy the issue, with only minor documentation wording corrections requested.

<details open>
<summary><strong>2 open findings</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Document both queued and running job statuses](https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224472) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Update release note to cover queued and running statuses](https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224570) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes explicit result lookup so active jobs cannot be mistaken for completed jobs sharing their prefix.

**Changes:**
- Matches explicit references across all workspace jobs before checking status.
- Adds regression coverage and documentation.
- Bumps the plugin to 1.0.5.

| File | Description |
| ---- | ----------- |
| `plugins/​copilot/​scripts/​lib/​job-control.mjs` | Corrects result-job resolution. |
| `tests/​job-control.test.mjs` | Adds regression tests. |
| `README.md` | Documents behavior difference. |
| `plugins/​copilot/​CHANGELOG.md` | Adds release note. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps plugin version. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
| `package.json` | Bumps package version. |
| `package-lock.json` | Synchronizes lockfile version. |
</details>

🧠 **Review effort:** Balanced

---

💡 <a href="/tmathura/copilot-plugin-cc/new/main?filename=.github/skills/code-review/SKILL.md" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Add a `code-review` agent skill</a> or configure MCP servers for context-aware, tailored reviews. <a href="https://docs.github.com/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review?tool=webui#mcp-servers-and-agent-skills" class="Link--inTextBlock" target="_blank" rel="noopener noreferrer">Learn more in the docs.</a>

***

**Review (COMMENTED, on commit `3c7c8fabce4a1ec6d78b59e438c80b33b88913c1`)** by `tmathura`, 2026-10-12T18:37:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#pullrequestreview-5494707379

_(empty)_

***

**Review (COMMENTED, on commit `3c7c8fabce4a1ec6d78b59e438c80b33b88913c1`)** by `tmathura`, 2026-10-12T18:37:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#pullrequestreview-5494707628

_(empty)_

***

**Review (COMMENTED, on commit `3c7c8fabce4a1ec6d78b59e438c80b33b88913c1`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-12T18:39:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#pullrequestreview-5494718470

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused fix satisfies the issue requirements and includes appropriate regression coverage and documentation.

**0 open findings**

<details>
<summary><strong>2 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Update release note to cover queued and running statuses](https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224570)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Document both queued and running job statuses](https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224472)
</details>

🧠 **Review effort:** Balanced

***

**Review thread on `README.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-10-12T18:36:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224472

This says a queued job reports that it is “still running,” but `resolveResultJob` interpolates the status and the new test expects “still queued.” Describe both possible statuses so the README matches the actual user-facing output.

***

**Reply in the thread** by `tmathura`, 2026-10-12T18:37:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251241467

Confirmed and fixed in 3c7c8fa: the README entry now says "still queued or running".

***

**Review thread on `plugins/copilot/CHANGELOG.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-10-12T18:36:06Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251224570

For a queued job, the implementation reports “still queued,” not “still running.” Adjust the release note to cover both statuses accurately.

***

**Reply in the thread** by `tmathura`, 2026-10-12T18:37:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/41#discussion_r4251241686

Confirmed and fixed in 3c7c8fa: the release note now says "still queued or running".
