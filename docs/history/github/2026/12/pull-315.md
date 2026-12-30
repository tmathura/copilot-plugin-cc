---
kind: "pull"
number: 315
title: "[#222] Review against the default branch, not a tag of its name"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T06:09:05Z"
updated_at: "2026-12-26T06:19:38Z"
closed_at: "2026-12-26T06:14:54Z"
merged_at: "2026-12-26T06:14:54Z"
merge_commit: "f11459d1ce6e57ef42e14964025e980cdcf48020"
head: "bugfix/222-review-against-default-branch"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/315"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,63]
version_set: "1.0.41"
release_runs: ["v1.0.41"]
---

# PR #315: [#222] Review against the default branch, not a tag of its name

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T06:09:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/315

## Problem

The plugin finds the default branch and gave git its short name, for example `main` (#222). When the repo also has a tag `main`, git takes the tag first. The review then compared with the wrong commit, and it could be empty and still look like a review.

## Change

- For the default branch, git now gets the full name (`refs/heads/main` or `refs/remotes/origin/main`). The label and the summary still show the short name, and the `--json` output has no new field (`plugins/copilot/scripts/lib/git.mjs`).
- The size check in `commands/review.md` and `commands/adversarial-review.md` uses the full name too, because an empty result there can end the review.
- An `origin/HEAD` that points at a missing branch still fails, now also when a tag has that name. The error text shows the full name.
- `--base main` stays as it is: git takes the tag. `--base refs/heads/main` names the branch.

The README names the difference from the Codex plugin. Release 1.0.41, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 788 tests, 744 pass, 0 fail, 44 skipped. Six tests are new. One assertion of an existing test changed ("an origin/HEAD that points at a missing ref …"): the error now shows the full name of the missing branch, because only the full name keeps a tag out.
- A script with a branch and a tag of the same name: the review holds the change.

CI runs the tests on Windows and Linux.

The numbers are from the head before the last move onto `main`, which changed only files in `docs/history/`.

Not checked: a live review with a real Copilot in such a repo, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the plugin finds the default branch with full refs, but gives git the short name. Git must get the full ref, the user still sees the short name, and a `--base` of the user stays as it is.
- Taken from the plan review: the size check of the two review commands uses the full name too, because an empty result there can end the review (Codex); the JSON output does not get a new field (Codex); an `origin/HEAD` that points to a missing branch fails as today (Codex); the tests use one name for the branch and the tag, with and without `origin/HEAD`, and look at the summary (Codex, Copilot).
- Not taken: another version number (Codex, Copilot): 1.0.39 and 1.0.40 are for #224 and #225, which come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning. An early review changed one point of the plan: a missing branch now gets its full name too, so that a tag cannot take its place.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result code-review nothing, Codex needs-attention, Copilot needs-attention, ended because no finding changed a requirement or a contract. Rejected findings:

- Codex: a missing default branch can still resolve to a tag with the literal name `refs/remotes/origin/<name>`: it is true, but no tool makes such a tag. It is a known limit.
- Copilot: the size check in the command files relies on the model to build the full name, and no test covers it: on `main` the model finds the base for this check too. A new companion command for it is a new feature.

PR review: 1 round, Copilot no open issues, CodeRabbit one finding. Rejected findings:

- CodeRabbit: check that the remote branch exists before its full name is used: the same case as the first finding of Codex above, rejected for the same reason. `main` gives an error there.

## State

Nothing is left open. Known limits: with `--base main`, git still takes the tag; and a tag with the literal name `refs/remotes/origin/<name>` still counts when the default branch is missing.

Closes #222

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T06:09:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#issuecomment-8086247110

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>22bf0</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `22bf0`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"22bf0c301760f1226919c397f68f4eaaccd225da","coveredCommitId":"22bf0c301760f1226919c397f68f4eaaccd225da","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The plugin now uses full Git refs for detected default branches during comparisons and keeps short names for display. Explicit `--base` values remain unchanged. Tests and documentation cover same-named tags, missing remote branches, and release 1.0.41.

**Changes: Default branch review selection**

|Layer / File(s)|Summary|
|:---|:---|
|**Resolve and compare default branch refs** <br> `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/commands/*review.md`, `tests/git.test.mjs`|`detectDefaultBranch` returns a short name and full ref. Default-branch targets use the full ref for comparison while preserving the short display name. Tests cover same-named tags, missing remote branches, and explicit `--base` behavior. The review command instructions also specify full-ref selection for the default-branch size check.|
|**Record and publish the fix** <br> `.specify/bugs/222-review-against-default-branch/*`, `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `.claude-plugin/marketplace.json`, `plugins/copilot/.claude-plugin/plugin.json`|The bug records and review page describe the issue, implementation, and reported verification. The README and changelog document the ref-selection behavior. Package and plugin metadata versions change to 1.0.41.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"22bf0c301760f1226919c397f68f4eaaccd225da" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  ReviewPlugin->>GitRefDetection: Detect default branch
  GitRefDetection-->>ReviewPlugin: Return short name and full ref
  ReviewPlugin->>Git: Compare using full ref
  Git-->>ReviewPlugin: Return comparison result
  ReviewPlugin->>ReviewOutput: Show short branch name
```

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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title names the main change: reviews against a detected default branch should use the branch, not a same-named tag. It also cites issue `#222`. The changeset matches this, with git.mjs passing full … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title names the main change: reviews against a detected default branch should use the branch, not a same-named tag. It also cites issue `#222`. The changeset matches this, with git.mjs passing full refs to Git, tests for same-named tags, and docs for the fix. The title is specific and short enough, though it is 63 characters and uses an issue prefix.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=315)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 15964 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-26T06:19:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#issuecomment-8086430065

Release run v1.0.41

On Windows, on the merge commit f11459d, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 51907848188](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51907848188) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `22bf0c301760f1226919c397f68f4eaaccd225da`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T06:11:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#pullrequestreview-6512774584

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are identified for the default-branch ref qualification change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #222 by making automatically detected default branches use fully qualified Git refs, preventing same-named tags from changing the review base.

**Changes:**
- Uses qualified refs for comparisons and review size checks while preserving short labels and explicit `--base` behavior.
- Adds regression tests for name collisions and missing branches.
- Documents the fix and updates release versions to 1.0.41.

| File | Description |
| ---- | ----------- |
| `tests/​git.test.mjs` | Tests collisions, missing branches, and explicit bases. |
| `README.md` | Explains default-branch and explicit-base behavior. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Uses qualified refs for detected branches. |
| `plugins/​copilot/​commands/​review.md` | Uses qualified refs for size checks. |
| `plugins/​copilot/​commands/​adversarial-review.md` | Updates adversarial review size checks. |
| `plugins/​copilot/​CHANGELOG.md` | Records the 1.0.41 fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `.specify/​bugs/​222-review-against-default-branch/​test.md` | Records verification and remaining limits. |
| `.specify/​bugs/​222-review-against-default-branch/​review.html` | Provides the review companion. |
| `.specify/​bugs/​222-review-against-default-branch/​fix.md` | Documents implementation decisions. |
| `.specify/​bugs/​222-review-against-default-branch/​assessment.md` | Records reproduction and remediation planning. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `22bf0c301760f1226919c397f68f4eaaccd225da`)** by `coderabbitai[bot]`, 2026-12-26T06:12:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#pullrequestreview-6512780697

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /><img width="37" height="16" alt="Minor" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li>Verify the exact remote ref before returning it.<!-- actionable-inline:c8dbe55e6c4c4191f09ea928151e4933180cd4717e23183628e2d45c61180a44 --></li>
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
- **Run ID**: `f45c3f13-350f-4d8e-97ec-a92c5448c45e`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between ad9c1e561cdc51c750a29e0c05f0ec916a3616a8 and 22bf0c301760f1226919c397f68f4eaaccd225da.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 13</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/222-review-against-default-branch/assessment.md`
* `.specify/bugs/222-review-against-default-branch/fix.md`
* `.specify/bugs/222-review-against-default-branch/review.html`
* `.specify/bugs/222-review-against-default-branch/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/commands/adversarial-review.md`
* `plugins/copilot/commands/review.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/git.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=d57eb144-3cd5-4008-aa25-b5a234e4ec50 attempt=c708c482-28c0-44fe-a519-f809748d635b batch=1/1 -->

***

**Review (COMMENTED, on commit `22bf0c301760f1226919c397f68f4eaaccd225da`)** by `tmathura`, 2026-12-26T06:14:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#pullrequestreview-6512788438

_(empty)_

***

**Review thread on `plugins/copilot/scripts/lib/git.mjs` line 135 (resolved)** by `coderabbitai`, 2026-12-26T06:12:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#discussion_r5059154673

<!-- coderabbit-ai-generated:v1 -->

**<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/amber-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minor** · **Functional Correctness** · **Quick win**

**Verify the exact remote ref before returning it.**

If `origin/HEAD` points to missing `refs/remotes/origin/gone`, Git can resolve this unchecked name through a tag named `refs/remotes/origin/gone`. With that tag at `HEAD`, `collectReviewContext` returns an empty diff instead of rejecting the missing default branch. The previous argument, `origin/gone`, fails for the same setup.

Check the remote ref with `show-ref --verify` and reject its absence with an error containing the full ref. Apply this only to detected defaults so explicit `--base` behavior remains unchanged.

<!-- fingerprinting:phantom:poseidon:wombat61 -->

<!-- cr-indicator-types:potential_issue -->

<!-- cr-comment:v1:e13a6e938e30fb7af609e90f -->

<!-- This is an auto-generated comment by CodeRabbit -->

***

**Reply in the thread** by `tmathura`, 2026-12-26T06:14:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/315#discussion_r5059161115

Not applied. The case is true, and `main` gives an error there. But it needs two things at once: a missing default branch, and a tag whose name repeats the full name of a remote branch (`refs/tags/refs/remotes/origin/<name>`). No tool makes such a tag. The local review raised the same case in round 1, and it was rejected for the same reason. The PR body names it as a known limit.
