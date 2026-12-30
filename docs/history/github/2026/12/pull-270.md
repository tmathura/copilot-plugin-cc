---
kind: "pull"
number: 270
title: "[#153] Keep Copilot's read tools out of the .git folder"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-24T23:59:19Z"
updated_at: "2026-12-25T01:49:38Z"
closed_at: "2026-12-25T00:35:54Z"
merged_at: "2026-12-25T00:35:54Z"
merge_commit: "d814688df741f3cc20fc5ea3996a363433480240"
head: "bugfix/153-keep-tools-out-of-git"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/270"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,71]
version_set: "1.0.31"
release_runs: ["v1.0.31"]
---

# PR #270: [#153] Keep Copilot's read tools out of the .git folder

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-24T23:59:19Z, https://github.com/tmathura/copilot-plugin-cc/pull/270

## Problem
In a review or a read-only task, Copilot's `view` and text search could open `.git/config`. A remote URL there can hold a token. Copilot can quote what it reads, and the plugin saves the answer in the job file and the log. A probe with the real CLI showed it: `view .git/config` gave back a marker from that file.

## Change
- Each read-only run now also passes two deny rules to Copilot: `--deny-tool=read(.[gG][iI][tT])` and `--deny-tool=read(.[gG][iI][tT]/**)`. The first stops a search in the folder, the second stops reads of its files. The brackets cover other spellings, such as `.GIT`, which open the same folder on a disk that ignores letter case.
- This covers reviews, the review gate, the login check, read-only tasks and resumed read-only tasks. Copilot refuses the call and the run goes on.
- A `--write` task does not change. It has a shell, which can read `.git` anyway.
- The README, `docs/configuration.md` and the changelog describe the rules and their limits.
- Contract change: the arguments of a read-only Copilot run. No command, flag or output of the plugin changes.
- Release: patch, 1.0.31. It is a fix, and no command or output changes.

## Testing
Ran on Windows, by the workflow session:
- `npm ci --include=dev`, `npm run build`, `npm test` (664 tests: 621 passed, 0 failed, 43 skipped), `npm run check-version` and `claude plugin validate .`: all exit 0.
- Real Copilot CLI 1.0.129 through the plugin, with a marker in `.git/config` of throwaway repos. A `task`, a resumed task and an `adversarial-review` each tried `view` on `.git/config` and a text search in `.git`: all six calls were refused. Two plain `review` runs tried a text search in `.git/config`: both refused. The marker reached no output, job file, log or session record. Normal files, `.gitignore` and the patch files of a large review were still read.
- Real CLI 1.0.93 (the oldest supported version) and 1.0.129, called directly with the two rules: both refused every direct read of `.git`, and still read normal files. With 1.0.129, that includes a subfolder, a worktree, a junction and short or odd Windows spellings.

CI ran the build and the tests on Ubuntu and Windows for this head, and both jobs passed.

Not checked:
- The real CLI on macOS and Linux.
- A refused `view` in a plain `review`. That command takes no request, and in eleven runs Copilot never chose `view` on `.git`. It passes the same arguments as the other commands.
- The release run. It follows after the merge.

## Plan comparison
- Codex, Copilot and Claude agree: the read-only profile in `buildCopilotArgs` limits tools, not
  paths; first look for a Copilot CLI path rule; if one works, add it there for reviews, the gate
  and read-only tasks, and update the argument tests; else state the limit and look at
  `--secret-env-vars`.
- Codex pointed at GitHub's CLI reference, which documents the `read` permission kind (`read(.env)`);
  the CLI's own `help permissions` leaves it out. Claude probed Copilot CLI 1.0.95 and 1.0.93:
  `--secret-env-vars` does not redact a value from the answer; `read(.git)` alone does not stop
  `view`; `read(.git/**)` stops `view` but not `grep` on the `.git` folder; both together refuse
  every route probed (`view` on `.git/config`, `.GIT/config`, a nested repo, an absolute path and
  `../.git` from a subfolder; `grep` on `.git`, `./.git`, `.git/`, `.GIT` and the absolute path)
  while `.github/`, `.gitignore` and plain files still read. Taken: both rules.
- Copilot would also consider the write profile; kept as it is, because a `--write` task's shell
  reads `.git` anyway; the README states it.
- Plan review (5 rounds; both approve in round 5) added: the `grep` route in the real-CLI check
  through the plugin, the login-check test, a refused-read test with the event shape the real CLI
  sends, the `.git*` files that must stay readable, the subfolder case, and the README limits.
  Rejected: a `.git` probe in the release-run steps (a workflow change for its own ticket).
- Second plan (2026-12-25): the first assessment was never committed, so it was written again from the points above. The blind plans did not run again. New probes with Copilot CLI 1.0.129 and 1.0.93 gave the same result. With both rules, a junction to `.git`, short and odd Windows spellings, a worktree and a subfolder are refused too.
- Plan review of the second plan (1 round, Codex and Copilot). Applied: the real check must show each refused call, also in a real review; the README text on folder links; the limits (bare repo, git folder with another name, a resumed older session, tested on Windows only). Rejected: a new test for a CLI that refuses the new flag (Codex), because the existing `reject-flags` test covers any refused flag; a rule for the real git folder (Copilot), because the issue is about `.git`, so it is a stated limit.

loop ended: no finding changed a requirement or a contract

Dropped or changed after planning: the plain rules `read(.git)` and `read(.git/**)` became the bracket form in review round 1, because on a Mac `.GIT/config` opens the same file.

## Review rounds
Review round (`code-review`, Codex, Copilot): 2 rounds, last result `code-review` 1 finding, rejected; Codex needs-attention, its finding rejected; Copilot approve; ended because no finding changed a requirement or a contract. Rejected findings:
- code-review: a repo below a folder named `.git` cannot be read and the user gets no warning: a stated limit of the plan, and a rare layout; Copilot gets the refusal and can report it.
- code-review: a git folder with another name inside the workspace stays readable: a stated limit of the plan; the issue is about the `.git` folder.
- code-review: a resumed task from before 1.0.31 can still quote what it read: a stated limit of the plan; the changelog tells users to start a new task.
- Codex: no plain review shows a refused `view` of `.git/config`: see "Not checked". The refusal of `view` is proven for `task` and `adversarial-review`, which pass the same arguments.
- code-review: on an HFS+ disk an invisible character in the name can get past the rules: not tested by anyone; the docs say that the refusal was checked on Windows only.
PR review: 1 round (Copilot: no open issues; CodeRabbit: no actionable comments). Rejected findings: none.

## State
The change is complete. Known limits, all in `docs/configuration.md`: a `--write` task, a bare repo or a git folder with another name, a session from before 1.0.31 that already read `.git`, and a repo below a folder named `.git`. Next step: the release run of 1.0.31 after the merge.

Closes #153

***

**Comment** by `coderabbitai[bot]`, 2026-12-24T23:59:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/270#issuecomment-8050168275

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Moderate</strong> · up to <code>a760a</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🟡 Moderate** · up to `a760a`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"a760ad48ae427499ee7efe8a0e2ffde564ccdc55","coveredCommitId":"a760ad48ae427499ee7efe8a0e2ffde564ccdc55","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.

Read-only Copilot runs now deny reads of .git and its contents, while write tasks remain unchanged. No concrete defect is established, but the access-control change carries moderate exposure under the merge policy; real-CLI verification is reported only on Windows.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Read-only Copilot runs now pass deny rules for `.git` and its descendants. The change adds argument and task tests, documents the rules and their limits, records verification, and updates package and plugin versions to 1.0.31. Write tasks remain unchanged.

**Changes: Copilot read-only protection**

|Layer / File(s)|Summary|
|:---|:---|
|**Add read-only .git deny rules** <br> `plugins/copilot/scripts/lib/copilot.mjs`, `tests/runtime-helpers.mjs`, `tests/fake-copilot-fixture.mjs`, `tests/copilot.test.mjs`, `tests/runtime-task.test.mjs`|Read-only arguments include separate case-insensitive deny rules for `.git` and descendants. Tests check the arguments and verify that a denied `.git` read does not stop a task from returning Copilot’s answer.|
|**Document scope and update version** <br> `README.md`, `docs/configuration.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|Documentation describes the deny rules, their stated limits, and the unchanged write profile. Version values change from 1.0.30 to 1.0.31.|
|**Record assessment and verification** <br> `.specify/bugs/153-keep-tools-out-of-git-folder/assessment.md`, `fix.md`, `test.md`, `review.html`|Bug records describe the report, remediation, verification results, and limitations. The HTML review page presents the records with filtering and citation navigation.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"a760ad48ae427499ee7efe8a0e2ffde564ccdc55" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p1","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** High
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Read-only task->>Copilot plugin: Start task
  Copilot plugin->>Copilot CLI: Pass read-only arguments with .git deny rules
  Copilot CLI->>Copilot CLI: Refuse matching .git read
  Copilot CLI-->>Copilot plugin: Return denied tool result and answer
  Copilot plugin-->>Read-only task: Return task result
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#153`] Keep Copilot's read tools out of the .git folder" matches the main change. The PR adds deny rules that block Copilot's read tools from the .git folder in read-only runs, and the link… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#153`] Keep Copilot's read tools out of the .git folder" matches the main change. The PR adds deny rules that block Copilot's read tools from the .git folder in read-only runs, and the linked issue `#153` asks for this same restriction. The title names the primary change and the issue number, so a teammate scanning history can identify it.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=270)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `0c391894-4c8e-4564-a733-54669e68e8c2`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 047336084d345d8caf83b13bd8a6c9a4c1d18bca and a760ad48ae427499ee7efe8a0e2ffde564ccdc55.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 15</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/153-keep-tools-out-of-git-folder/assessment.md`
* `.specify/bugs/153-keep-tools-out-of-git-folder/fix.md`
* `.specify/bugs/153-keep-tools-out-of-git-folder/review.html`
* `.specify/bugs/153-keep-tools-out-of-git-folder/test.md`
* `README.md`
* `docs/configuration.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `tests/copilot.test.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/runtime-helpers.mjs`
* `tests/runtime-task.test.mjs`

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


<!-- [left out: 15920 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T00:31:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/270#issuecomment-8050905560

@coderabbitai review

***

**Comment** by `tmathura`, 2026-12-25T00:39:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/270#issuecomment-8051101751

Release run v1.0.31

On Windows, on the merge commit d814688, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | Second run, at the owner's request: a new review ran and did not block. The first run was `unsure`: it blocked, because the fix put back the committed text and the diff showed no fix. In the second run the planted bug was committed first, so its fix shows in the diff. #271 is about the setup of this step |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 51695077889](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51695077889) ended with success |

Steps 2 and 3 ran at the same time. Their first start failed before `claude` ran, because an input file of the run was missing; they were started again.

***

**Review (COMMENTED, on commit `a760ad48ae427499ee7efe8a0e2ffde564ccdc55`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T00:01:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/270#pullrequestreview-6502218316

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Credential protection depends on real Copilot CLI path matching and canonicalization, but reported enforcement checks cover only Windows, leaving Linux/macOS behavior requiring human validation.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR addresses #153 by adding `.git` read restrictions to the plugin’s read-only Copilot profile, reducing the risk of credentials reaching saved responses and logs.

**Changes:**
- Adds case-insensitive `.git` deny rules for read-only runs; write-enabled tasks remain unchanged.
- Adds argument and refusal-handling tests, and documents protection limits.
- Updates release metadata to 1.0.31 and records verification results.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Checks continuation after denial. |
| `tests/​runtime-helpers.mjs` | Updates shared permission assertions. |
| `tests/​fake-copilot-fixture.mjs` | Simulates denied tool calls. |
| `tests/​copilot.test.mjs` | Checks profile and login-check arguments. |
| `README.md` | Explains protection and link behavior. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Adds `.git` read-deny rules. |
| `plugins/​copilot/​CHANGELOG.md` | Records the security fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​configuration.md` | Documents rules and limitations. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​test.md` | Records verification and remaining limits. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​review.html` | Provides a cited review companion. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​fix.md` | Records implementation and plan deviation. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​assessment.md` | Records investigation and remediation plan. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
