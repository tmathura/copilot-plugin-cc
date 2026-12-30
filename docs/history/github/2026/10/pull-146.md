---
kind: "pull"
number: 146
title: "[#112] Use the remote branch when the default branch has no local ref"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-27T08:27:03Z"
updated_at: "2026-10-27T09:06:58Z"
closed_at: "2026-10-27T08:59:07Z"
merged_at: "2026-10-27T08:59:07Z"
merge_commit: "802053ce720265ff3ee474ce00f5eef3950a7e52"
head: "bugfix/112-use-remote-default-branch"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/146"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,90]
version_set: "1.0.21"
release_runs: ["v1.0.21"]
---

# PR #146: [#112] Use the remote branch when the default branch has no local ref

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T08:27:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/146

## Problem

`detectDefaultBranch` (`plugins/copilot/scripts/lib/git.mjs`) takes the default branch name from
`refs/remotes/origin/HEAD` and returns it as a local branch name, with no check that
`refs/heads/<name>` exists. In a clone made with `git clone -b feature <origin>`, `origin/HEAD`
points at `origin/main` but there is no local `main`. A branch review then fails with
`merge-base HEAD main: exit=128: fatal: Not a valid object name main`. See #112.

## Change

- **`detectDefaultBranch`**: in the `origin/HEAD` branch, one
  `git show-ref --verify --quiet refs/heads/<name>` call. It returns `<name>` when the local branch
  exists, else `origin/<name>`. This is the rule the candidate loop below it already uses. The loop
  and the "Unable to detect" error stay.
- An `origin/HEAD` that points at a missing ref still fails at `merge-base`, now with
  `origin/<name>` in the message. That is `main`'s behaviour, and the issue does not ask to change
  it; a test pins it.
- The "Changed from upstream" header comments of `git.mjs` and `tests/git.test.mjs`, and one
  bullet in the README section "Differences from the Codex plugin" (correctness). Upstream
  codex-plugin-cc v1.0.6 has the same code.
- **Release: patch, 1.0.21.** A fix; the review label in such a clone reads
  "branch diff against origin/main". `CHANGELOG.md` entry added.
- Bug notes: `.specify/bugs/112-use-remote-default-branch/` (`assessment.md`, `fix.md` with three
  dated deviations, `test.md`, `review.html`). The deviations correct the assessment's claim about
  single-branch clones and CI checkouts: as made, they set no `origin/HEAD` and take the candidate
  loop, as before. A CI checkout that later runs a plain `git fetch` (git 2.48 or later) gets
  `origin/HEAD` and so this fix.

## Testing

- `npm ci --include=dev`, `npm run build`, `npm test` (443 tests: 419 pass, 24 skipped, 0 fail),
  `npm run check-version` (1.0.21), `claude plugin validate .`: all pass.
- `tests/git.test.mjs`, six new tests: a `-b feature` clone and a single-branch clone (with `main`
  fetched and `origin/HEAD` set), each with no scope and `--scope branch`, checking the base, the
  label and the diff; a clone with a local `main`; a clone with no `origin/HEAD` (candidate loop);
  an `origin/HEAD` that points at a missing ref; and a remote-only default branch named
  `main&branch-helper&x`, which reaches git literally.
- With `main`'s `git.mjs` put back for a moment, the four tests with an `origin/HEAD` and no local
  branch of its name fail; the other two pass, as planned.
- The reproduction from the issue, run as a script on the fixed code: `baseRef: origin/main`, the
  review context is collected. Bug test: result `verified` (`test.md`).
- CI runs the same commands on Ubuntu, macOS and Windows.

## Plan comparison

- Codex, Copilot and Claude agree: one `show-ref --verify --quiet refs/heads/<name>` check in the
  `origin/HEAD` branch of `detectDefaultBranch`, returning `<name>` or `origin/<name>`; the
  candidate loop stays. All three reject "always return `origin/<name>`", because the issue wants
  the local branch when it exists.
- Codex adds: test both the automatic scope and `--scope branch`, and assert that the clone has
  `origin/HEAD` and `origin/main` but no local `main`. Taken.
- Copilot adds: update the "Changed from upstream" header comment of `tests/git.test.mjs`. Taken.
- Both suggest `git clone -b feature`, as the issue's reproduction does. Taken.
- Claude reproduced the failure on `main` (757e52b) and found the same code in upstream v1.0.6.
- Plan review (4 rounds, both approve in round 4) added: a real `--single-branch` clone (with `main`
  fetched and `origin/HEAD` set), a test for an `origin/HEAD` that points at a missing ref, a
  remote-only variant of the special-character name test, label checks, and the `git.mjs` header
  line. Rejected: dropping the single-branch test (the issue asks for it).

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds. Codex approved every round, Copilot rounds 2
to 4, and `code-review` had no finding in round 4. Fixed in the rounds: the README and CHANGELOG
now name the real condition (an `origin/HEAD` whose branch has no local copy) instead of
single-branch clones and CI checkouts; a test for the candidate loop's `origin/<candidate>` return,
with its label; the before-fix record run again with all six tests; a helper count. Rejected:

- Copilot and code-review: a dangling `origin/HEAD` should fall through to the candidate loop:
  `main`'s behaviour, and the issue asks for exactly this rule in the `origin/HEAD` branch. A real
  but rare gap that can get its own ticket.
- code-review: `origin/<name>` can resolve to a local branch named `origin/<name>`: `main`'s
  candidate loop returns the same short form; such a branch is rare and git warns about it.
- code-review: `assessment.md` still names single-branch clones and CI checkouts: it is not edited
  after the first fix; the dated `fix.md` deviation corrects it.

PR review: 1 round, done. Copilot: no open issues. CodeRabbit: no actionable comments (its summary
covers 757e52b to 282608a, and its check passed).

Closes #112

🤖 Generated with [Claude Code](https://claude.com/claude-code)

***

**Comment** by `coderabbitai[bot]`, 2026-10-27T08:27:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/146#issuecomment-6437143377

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
- **Run ID**: `ce75bda8-dd54-4174-9594-377d263b9932`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 757e52bb3bcabed55e02aaf2c5c550d48dc1cacf and 282608ab0ad12c458cceafabe661a2b2478a0f58.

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
* `.specify/bugs/112-use-remote-default-branch/assessment.md`
* `.specify/bugs/112-use-remote-default-branch/fix.md`
* `.specify/bugs/112-use-remote-default-branch/review.html`
* `.specify/bugs/112-use-remote-default-branch/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/git.test.mjs`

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

`detectDefaultBranch` now uses a local branch when one exists for the target named by `origin/HEAD`. Otherwise, it returns the corresponding `origin/<name>` ref. Tests cover these cases, and the change includes issue documentation, user-facing notes, and version updates.

**Changes: Remote default branch fallback**

|Layer / File(s)|Summary|
|:---|:---|
|**Default branch resolution and tests** <br> `.specify/bugs/112-use-remote-default-branch/assessment.md`, `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`|`detectDefaultBranch` checks for a local branch before returning the name from `origin/HEAD`. If the local ref is absent, it returns `origin/<name>`. Tests cover local and remote-only branches, single-branch clones, special-character names, and a missing target ref.|
|**Issue reports and behavior documentation** <br> `.specify/bugs/112-use-remote-default-branch/*`, `README.md`|The reports record the issue, test scenarios, and verification results. The review page includes source filtering and citation navigation. The README describes the remote-ref fallback.|
|**Version and changelog updates** <br> `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `plugins/copilot/CHANGELOG.md`|The package and plugin versions change from `1.0.20` to `1.0.21`. The changelog records the fallback behavior.|

<!-- change_assessment_start -->
<strong>Priority: <picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/priority-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Normal</strong>

**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"282608ab0ad12c458cceafabe661a2b2478a0f58" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>28260</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `28260`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"282608ab0ad12c458cceafabe661a2b2478a0f58","coveredCommitId":"282608ab0ad12c458cceafabe661a2b2478a0f58","kind":"reviewed"} -->

The remote-default-branch fallback appears ready to merge after normal checks; no actionable risk remains identified.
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
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 20.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surv… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 4 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title "[`#112`] Use the remote branch when the default branch has no local ref" names the main change. The PR changes detectDefaultBranch to return origin/<name> when origin/HEAD names a branch with… |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes satisfy issue `#112`. `detectDefaultBranch` checks `refs/heads/<name>` when `origin/HEAD` names a branch, then returns `<name>` or `origin/<name>` as required. The candidate loop remains unc… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changed files support issue `#112`. The implementation and regression tests provide the fix. README, changelog, version metadata, upstream-difference comments, and bug notes document or release the … |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>

**Explanation**

The title "[`#112`] Use the remote branch when the default branch has no local ref" names the main change. The PR changes detectDefaultBranch to return origin/&lt;name&gt; when origin/HEAD names a branch with no local copy. The title is specific and matches the linked issue `#112`. It is 69 characters, which is slightly long but acceptable. The issue number prefix is a conventional reference and does not add noise.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

The changes satisfy issue `#112`. `detectDefaultBranch` checks `refs/heads/&lt;name&gt;` when `origin/HEAD` names a branch, then returns `&lt;name&gt;` or `origin/&lt;name&gt;` as required. The candidate loop remains unchanged. Tests cover remote-only and local default branches, including a single-branch clone, automatic and branch scopes, missing `origin/HEAD`, a missing target ref, and special-character names. The PR reports passing `npm test`, `npm run build`, `npm run check-version`, and `claude plugin validate .`. The PR also adds the required README difference, Spec Kit bug notes, and patch changelog entry. The dangling `origin/HEAD` behavior remains unchanged, which the issue does not require.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changed files support issue `#112`. The implementation and regression tests provide the fix. README, changelog, version metadata, upstream-difference comments, and bug notes document or release the fix. No unrelated functional change is demonstrated by the whole-PR summary.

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

Docstring coverage is 20.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Documentation-only edits and deletions within surviving functions are included; unchanged diff context and fully deleted functions are excluded. Analyzed 5 functions across 2 files. (9 skipped: 9 unsupported.)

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


<!-- [left out: 16364 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=146)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-10-27T09:06:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/146#issuecomment-6437875633

Release run v1.0.21

Merge commit 802053ce720265ff3ee474ce00f5eef3950a7e52, run on Windows (win32) with the plugin from that commit, in a throwaway repo.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready; Copilot CLI 1.0.95, logged in. |
| 2 `/copilot:review --wait` | pass | A review of the working tree diff; status, stash, HEAD, index and file hashes unchanged. |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged. |
| 4 background `task --write`, `status`, `result` | pass | Job completed; `result` shows the change; `math.js` hash changed; no other file changed. |
| 5 background task, then `cancel` | pass | Cancel exit 0, job `cancelled`, pid and copilotPid both ESRCH. |
| 6 Stop hook on a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b`. |
| 7 Stop hook after the fix | pass | A new review job completed; no block. |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off. |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40477374761 (attempt 1 failed on Windows in the SessionEnd stop test, the #103 flake; attempt 2 after one rerun: success). |

Cleanup: gate off, no running jobs, every recorded pid ESRCH, release worktree, throwaway repo and data folder removed.

***

**Review (COMMENTED, on commit `282608ab0ad12c458cceafabe661a2b2478a0f58`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-27T08:29:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/146#pullrequestreview-5664080388

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The narrow fix matches #112 and has focused regression coverage with no identified blockers; required CI checks must pass before merge.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #112 so branch reviews use `origin/<name>` when the default branch has no local ref, while preserving preference for an existing local branch.

**Changes:**
- Adds a local-ref check to `detectDefaultBranch`, leaving the candidate fallback unchanged.
- Adds six regression tests covering remote-only defaults, local defaults, fallback behavior, missing refs, and special-character names.
- Documents the fix and verification, and updates release versions to 1.0.21.

| File | Description |
| ---- | ----------- |
| `tests/​git.test.mjs` | Adds regression coverage and updates the upstream-change comment. |
| `README.md` | Documents the correctness difference from upstream. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Selects the remote default when no local branch exists. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.21 fix and review-label change. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version to 1.0.21. |
| `package.json` | Bumps the package version to 1.0.21. |
| `package-lock.json` | Synchronizes package versions to 1.0.21. |
| `.specify/​bugs/​112-use-remote-default-branch/​test.md` | Records verification results and residual risks. |
| `.specify/​bugs/​112-use-remote-default-branch/​review.html` | Provides a review companion with embedded sources. |
| `.specify/​bugs/​112-use-remote-default-branch/​fix.md` | Records implementation details and dated deviations. |
| `.specify/​bugs/​112-use-remote-default-branch/​assessment.md` | Documents the reproduction, remediation plan, and scope. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions to 1.0.21. |
</details>

<sub>Review effort: Balanced</sub>
