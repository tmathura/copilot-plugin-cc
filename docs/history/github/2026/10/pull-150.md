---
kind: "pull"
number: 150
title: "[#126] Make the state folders and job files owner-only"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-27T18:47:51Z"
updated_at: "2026-10-27T19:58:34Z"
closed_at: "2026-10-27T19:52:47Z"
merged_at: "2026-10-27T19:52:47Z"
merge_commit: "31863a91c0dd5d52ae6443a1075a79cce44bc02d"
head: "bugfix/126-state-folder-owner-only"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/150"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,86]
version_set: "1.0.23"
release_runs: ["v1.0.23"]
---

# PR #150: [#126] Make the state folders and job files owner-only

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T18:47:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/150

## Problem

On macOS and Linux, under `CLAUDE_PLUGIN_DATA` (the normal case in Claude Code), the plugin made its
state folders with the default mode (0755 under umask 022) and its job and log files 0644. The job
files hold your prompts and Copilot's answers, so other users on a shared host could read them if
the data folder allowed it. Only the fallback folder `~/.copilot-companion` was 0700. See #126.

## Change

- `state.mjs`: a new `makeOwnerOnly(file, mode)` checks a path with `lstat`, skips a link, and
  `chmod`s it when its mode differs, ignoring errors, so a folder it cannot close never stops
  `status` or `cancel`. `ensureStateDir` creates `jobs` with 0700 and tightens `state/<slug>`, then
  `jobs` only when `state/<slug>` was checked and is no link. `writeJsonAtomic` creates its temp
  file 0600, so `state.json` and `jobs/<id>.json` are 0600 after the rename.
- `tracked-jobs.mjs`: the log writes use 0600, and `createJobLogFile` tightens a log that exists
  already.
- Not changed: the data folder itself, an existing `state/` folder, and the lock owner files.
- Docs: `docs/configuration.md` "Folders", a README difference bullet, header comments.
- Release: patch 1.0.23, a fix that users do not see in commands or output. CHANGELOG entry added.
- The bug notes are in `.specify/bugs/126-state-folder-owner-only/`. `assessment.md` was written by
  hand in the format of `/speckit-bug-assess`, without running that skill; `fix.md` records it.

## Testing

- Local (Windows): `npm ci --include=dev`, `npm run build`, `npm test` (503 tests: 461 pass, 42
  skipped, 0 fail), `npm run check-version` (1.0.23), `claude plugin validate .` (pass).
- `tests/state-modes.test.mjs` adds 18 tests that skip on Windows, because Windows has no Unix
  modes. In CI (run 40563294064) all 18 ran and passed on Ubuntu and macOS (503 tests: 498 pass, 5
  skipped, 0 fail on each), including the reproduction (a 0755 data folder, umask 022). `test.md`
  records the run, with the result `verified`.
- The tests cover fresh and upgraded folders, the fallback folder, a data folder that does not
  exist yet, the temp file's mode before the rename, links, and `chmod` and `lstat` failures, each
  checking that its mocked failure was reached.

## Plan comparison

- Codex, Copilot and Claude agree: on non-Windows, `ensureStateDir` makes `state/<slug>` and `jobs`
  0700 (created with the mode and set again for folders from an older version); `writeJsonAtomic`
  creates its temp file 0600, so `state.json` and `jobs/<id>.json` are 0600 after the rename; the
  log writes in `tracked-jobs.mjs` use 0600; the data folder is left alone; docs, a patch release.
- Codex would also set the mode of an existing log before each append; Copilot and Claude set it once
  where the log is created. Taken: the creation path only; an older log sits in the now-0700 `jobs`
  folder.
- Copilot adds: the lock owner files need no change (a pid and a token, in the 0700 folder). Taken.
- Codex adds: a README difference bullet and the header comments. Taken.
- Claude found that `writeJsonFile` in `lib/fs.mjs` has no caller, so it needs no change.
- Plan review (Codex 11 rounds, Copilot 9; both approve at the end) added: tightening the plugin's
  own `state/<slug>` and `jobs` from an older version, so the acceptance holds after an upgrade;
  each folder best effort in its own `try` with `lstat` first (a link, or a failed `lstat` on
  `state/<slug>`, changes nothing), so `status` and `cancel` never break; `createJobLogFile`
  tightening an existing log; tests that set the umask, use a fresh data folder, and cover links,
  failures and the temp file's mode. Rejected: refusing writes when tightening fails (the folder is
  open whatever the plugin does, and it would block reviews), tightening an old log on every
  append (only a job that runs across an upgrade has one), and a check for links planted in the
  owner-only `jobs` folder.

## Review rounds

Review round (`code-review`, Codex, Copilot): 5 rounds, last result: Codex approve, `code-review`
approve (no findings), Copilot needs-attention with only a finding rejected in round 2. Rejected
findings:
- code-review: cache the checked folders, as `ensureStateDir` runs two `lstat` calls each time: two
  system calls next to the `mkdirSync` main already runs, and a cache would miss a folder that
  changes while the process runs.
- code-review: `lstat` then `chmod` can follow a link swapped in between, and a log link takes the
  job's output: the `jobs` folder is owner-only, so only the owner can plant a link there, and the
  race is an accepted limit in `assessment.md`.
- Copilot: the 18 mode tests have never run: no other rename or `lstat` call reaches the mocked
  paths, and the merge waits for CI on Ubuntu and macOS, which runs them.

PR review: 2 rounds. Round 1 found nothing from Copilot or CodeRabbit; it recorded the CI run in
`test.md` (Codex, Copilot and `code-review` on that change: approve, apart from the review page
refresh). Round 2: Copilot and CodeRabbit clean on 015af06 (CodeRabbit after a rate-limit wait).

Closes #126

🤖 Generated with [Claude Code](https://claude.com/claude-code)

***

**Comment** by `coderabbitai[bot]`, 2026-10-27T18:48:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6450728705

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
- **Run ID**: `1822cf46-2785-45c0-a457-c4ee3e8b8437`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 932644667708e566f307c72d3800e2ec017d006e and 015af06df75dbfc0f9fa642db14083f2cdd9bfd4.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>

* `.specify/bugs/126-state-folder-owner-only/review.html`
* `.specify/bugs/126-state-folder-owner-only/test.md`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-similar-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-similar.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files skipped from review as they are similar to previous changes: 2</strong></summary>
<dl>
<dd>

* .specify/bugs/126-state-folder-owner-only/test.md
* .specify/bugs/126-state-folder-owner-only/review.html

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

On macOS and Linux, state and jobs directories use mode 0700, and state, job, and log files use mode 0600. The change adds best-effort handling for existing paths, permission tests, documentation, bug records, and version 1.0.23 metadata.

**Changes: Owner-only state and job files**

|Layer / File(s)|Summary|
|:---|:---|
|**State directories and JSON files** <br> `plugins/copilot/scripts/lib/state.mjs`, `tests/state-modes.test.mjs`|State setup creates jobs directories with mode 0700 and best-effort tightens eligible state and jobs directories. Atomic JSON temporary files use mode 0600. Tests cover configured and fallback data directories, existing paths, symlinks, and filesystem failures.|
|**Job log permissions** <br> `plugins/copilot/scripts/lib/tracked-jobs.mjs`, `tests/state-modes.test.mjs`|Job log writes use mode 0600, and log creation applies that mode to existing files. Tests cover log creation and linked targets.|
|**Documentation and release records** <br> `.specify/bugs/126-state-folder-owner-only/*`, `README.md`, `docs/configuration.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `.claude-plugin/marketplace.json`, `plugins/copilot/.claude-plugin/plugin.json`|Documentation and bug records describe the permission behavior and verification. The release metadata and changelog are updated to version 1.0.23.|

<!-- change_assessment_start -->
<strong>Priority: <picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/priority-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Normal</strong>

**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"015af06df75dbfc0f9fa642db14083f2cdd9bfd4" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>015af</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `015af`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"015af06df75dbfc0f9fa642db14083f2cdd9bfd4","coveredCommitId":"015af06df75dbfc0f9fa642db14083f2cdd9bfd4","kind":"reviewed"} -->

No actionable merge-blocking issue is established. The change is mergeable after normal checks.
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
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 61.54% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surv… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 4 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the main change: making state folders and job files owner-only.                                                                                                 |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#126` requires owner-only state folders and job/log files on non-Windows systems, including under `CLAUDE_PLUGIN_DATA`, without changing the data folder or existing `state/` parent. `state.mjs` c… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within issue `#126`. Source changes implement permission protection and best-effort handling. Tests verify the required modes and failure cases. Documentation, README text, bug records,… |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#126` requires owner-only state folders and job/log files on non-Windows systems, including under `CLAUDE_PLUGIN_DATA`, without changing the data folder or existing `state/` parent. `state.mjs` creates and tightens workspace state and `jobs` folders to `0700`, and writes JSON files with `0600`. `tracked-jobs.mjs` creates and tightens logs with `0600`. Symlinks and failed permission checks do not stop operations. `tests/state-modes.test.mjs` covers fallback, configured data, upgrades, links, failures, and temporary files, and skips Windows. The reported build, test, version, validation, and Ubuntu/macOS CI checks pass. The documentation and patch release changes are present.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within issue `#126`. Source changes implement permission protection and best-effort handling. Tests verify the required modes and failure cases. Documentation, README text, bug records, changelog, version metadata, and the patch release support the permission fix and its release.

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

Docstring coverage is 61.54% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surviving functions are included; unchanged diff context and fully deleted functions are excluded. Analyzed 13 functions across 3 files. (2 skipped: 2 unsupported.)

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
<summary><strong>Finishing Touches</strong></summary>
<dl>
<dd>

<details open>
<summary><strong>🧪 Generate unit tests (beta)</strong></summary>
<dl>
<dd>

- [ ] <!-- {"checkboxId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8", "radioGroupId": "utg-output-choice-group-6452027326"} --> Commit to this branch
- [ ] <!-- {"checkboxId": "f47ac10b-58cc-4372-a567-0e02b2c3d479", "radioGroupId": "utg-output-choice-group-6452027326"} --> Create a new PR

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- finishing_touch_checkbox_end -->
<!-- internal state start -->


<!-- [left out: 19684 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=150)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-10-27T19:51:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452027326

@coderabbitai review

***

**Comment** by `coderabbitai[bot]`, 2026-10-27T19:51:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452030297

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated reply by CodeRabbit -->
<!-- CodeRabbit review command invocation: v2:470fcc145b1bf30317132e3291c6dbc612f9ed41edb2de6c4a1cfdd8e68f9080 -->
<details>
<summary>✅ Action performed</summary>
<dl>
<dd>

Review finished.

> Note: CodeRabbit is an incremental review system and does not re-review already reviewed commits. This command is applicable only when automatic reviews are paused.

</dd>
</dl>
</details>

***

**Comment** by `tmathura`, 2026-10-27T19:58:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#issuecomment-6452177627

Release run v1.0.23

Merge commit 31863a91c0dd5d52ae6443a1075a79cce44bc02d, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in, gate off. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | fail | The task prompt held double quotes. The job failed before Copilot ran: "Session name must not contain double quotes." The companion passes the prompt as the session name (`--name=`), and Copilot CLI 1.0.95 refuses a `"` in it. The defect is older than this release. The same task without quotes completed and changed only `math.js` (a check only, not the result). |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40573046733 (success, attempt 1). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.

Result: failed (step 4). v1.0.23 is not published; the fix ticket makes a new patch release.

***

**Review (COMMENTED, on commit `932644667708e566f307c72d3800e2ec017d006e`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-27T18:51:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#pullrequestreview-5672612827

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are identified for the changes restricting access to plugin state and job data.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #126 by restricting access to the Copilot plugin’s state and job data on macOS and Linux, including under `CLAUDE_PLUGIN_DATA`.

**Changes:**
- Creates state folders with 0700 and JSON/log files with 0600; tightens existing folders and initialized logs on a best-effort basis while skipping symlinks.
- Adds 18 permission tests covering creation, upgrades, symlinks, and failures. Unix verification remains pending CI in the supplied test record.
- Documents the behavior and its limits, and updates release versions to 1.0.23.

| File | Description |
| ---- | ----------- |
| `tests/​state-modes.test.mjs` | Adds Unix permission and failure-path tests. |
| `README.md` | Describes the permission difference from upstream. |
| `plugins/​copilot/​scripts/​lib/​tracked-jobs.mjs` | Creates private logs and tightens existing logs at initialization. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Restricts folder modes and atomic JSON writes. |
| `plugins/​copilot/​CHANGELOG.md` | Records the permission fix for 1.0.23. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​configuration.md` | Explains protected folders, files, and exceptions. |
| `.specify/​bugs/​126-state-folder-owner-only/​test.md` | Records Windows results and pending Unix verification. |
| `.specify/​bugs/​126-state-folder-owner-only/​review.html` | Provides a reading companion for the bug documentation. |
| `.specify/​bugs/​126-state-folder-owner-only/​fix.md` | Records implementation details and deviations. |
| `.specify/​bugs/​126-state-folder-owner-only/​assessment.md` | Documents the cause, remediation, and accepted limits. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions to 1.0.23. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `015af06df75dbfc0f9fa642db14083f2cdd9bfd4`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-27T18:59:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/150#pullrequestreview-5672715402

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the changes restricting access to stored plugin data.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>
