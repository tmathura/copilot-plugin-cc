---
kind: "pull"
number: 261
title: "[#215] Let read-only Copilot runs use the search tool named rg"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-24T01:52:41Z"
updated_at: "2026-12-24T02:00:40Z"
closed_at: "2026-12-24T01:56:40Z"
merged_at: "2026-12-24T01:56:40Z"
merge_commit: "0a37994335b285537380a7bc075c8478bfe6474d"
head: "bugfix/215-allow-rg-search-tool"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/261"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,83]
version_set: "1.0.28"
release_runs: ["v1.0.28"]
---

# PR #261: [#215] Let read-only Copilot runs use the search tool named rg

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-24T01:52:41Z, https://github.com/tmathura/copilot-plugin-cc/pull/261

## Problem

A read-only Copilot run (`/copilot:review`, `/copilot:adversarial-review`, a `task` without `--write`) stops as soon as Copilot searches text, and its answer is lost:

> Copilot started the tool "rg", which a read-only run does not allow. The run was stopped.

Copilot has one text search tool with two names. It shows the tool to some models as `grep` and to others as `rg`. The plugin knew only `grep`. The default model of Copilot CLI 1.0.122 gets `rg`. In 1.0.93, the oldest supported version, GPT models get it too.

## Change

- The check of started tools in a read-only run also accepts `rg`. The Copilot flags stay the same: probes show that `grep` in `--available-tools` covers both names. Every other tool still stops the run.
- A read-only run no longer passes `RIPGREP_CONFIG_PATH` to Copilot. A ripgrep config file can hold `--pre=<program>`, and a probe showed that Copilot's search tool then runs that program, under both names. A user's ripgrep settings therefore no longer apply to searches in a read-only run. A `--write` task keeps the variable.
- Copilot itself has no way to pass `--pre`: the tool has no such parameter, and six tries to pass it in other arguments ran nothing, in 1.0.93 and in 1.0.122.
- Docs: `docs/configuration.md` and the README section "Differences from the Codex plugin".
- Release: patch 1.0.28, because it is a fix. No command, flag or output shape changes.

## Testing

Run locally on Windows by Claude, all passed: `npm ci --include=dev`, `npm run build`, `npm run test:short`, `npm run check-version`, `claude plugin validate .`.

New tests with the fake Copilot: both reviews and a read-only task with `rg` and with `grep`; `bash`, `powershell`, `create`, `edit` and `apply_patch` still stop the run; the environment that Copilot gets in a read-only run and in a write run. The `rg` tests and the environment test failed before the fix.

Run by Claude with the real Copilot CLI 1.0.122 on Windows, in throwaway repos:

| Check | Result |
| --- | --- |
| `adversarial-review` that asks for a text search | `rg` ran, verdict `needs-attention` on a planted bug |
| read-only `task` that asks for a text search | `rg` ran, right answer. Plugin 1.0.27 stops on the same task |
| the same task with a `RIPGREP_CONFIG_PATH` file that holds `--pre` | `rg` ran, right answer, the program did not run. Copilot called directly did run it |

CI runs the automated tests on Ubuntu and Windows.

Not checked: the real Copilot CLI on macOS and Linux; the owner did not try it. The release run comes after the merge.

## Plan comparison

Codex and Copilot each wrote a plan without seeing Claude's plan. Copilot was told to use only `view`
and `glob`, because of this defect.

- **Agree:** the check of started tools does not know the name `rg`. First probe Copilot 1.0.122 and
  1.0.93, and look for a way to pass `--pre`. Test both names and the refused tools with the fake
  Copilot. Update the docs and the changelog, and release 1.0.28.
- **Differ:** Copilot adds `rg` to the tool flags and to the check. Codex says the same, but keeps the flags
  when `grep` alone is enough. The probes show that `grep` in `--available-tools` gives the tool under
  both names in both versions, so Claude keeps the flags and changes only the check.
- **Taken from Codex:** look at the ripgrep config too. A probe shows that a file named by
  `RIPGREP_CONFIG_PATH` can make the search tool run a program, also under the name `grep`. So a
  read-only run no longer passes that variable to Copilot.

Plan review (Codex, Copilot): 1 round. Applied: safety and name probes of 1.0.93 too (it also
reports `rg`, with GPT models); live checks count only when `rg` started; a test of the environment that
the child gets; the fixture drops an inherited `FAKE_COPILOT_TOOL`; a test for a read-only `task`. Rejected: none.

loop ended: no finding changed a requirement or a contract

2026-12-24: scope: a read-only run also removes `RIPGREP_CONFIG_PATH` from Copilot's environment, so
that a search cannot run a program.

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result `code-review` 1 finding (rejected), docs check no finding, Codex `needs-attention` (1 finding, rejected), Copilot `approve`, ended because no finding changed a requirement or a contract. Rejected findings:

- code-review: a write task still passes `RIPGREP_CONFIG_PATH`, so a ripgrep config can make a search run a program: this is as on `main`, and the ticket is about read-only runs. A probe shows that the search tool of a write run goes through the same sandbox as the shell, so the program gets no more rights than that shell has.
- Codex: the version check before a read-only run still gets `RIPGREP_CONFIG_PATH`: it runs only `copilot --version`, which starts no search and no tool.

PR review: 1 round, Copilot: no open issues; CodeRabbit: no actionable comments. Rejected findings: none.

## State

Nothing is left open. The release run of 1.0.28 and the history export come after the merge.

Closes #215

***

**Comment** by `coderabbitai[bot]`, 2026-12-24T01:52:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/261#issuecomment-8016703069

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Moderate</strong> · up to <code>a45d5</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🟡 Moderate** · up to `a45d5`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"a45d507f9ea5e83cf04740caaa921a42344d2c33","coveredCommitId":"a45d507f9ea5e83cf04740caaa921a42344d2c33","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.

Read-only reviews and tasks now accept rg searches while withholding ripgrep configuration that could execute a program. No concrete defect is established, but the executable tool-permission change warrants moderate merge risk under the repository policy.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Read-only Copilot runs now accept `rg` as a text-search tool and remove `RIPGREP_CONFIG_PATH` from Copilot’s environment. Tests cover both search-tool names and confirm that other tested shell and write tools remain disallowed. Documentation and version metadata reflect release 1.0.28.

**Changes: Read-only Copilot search**

|Layer / File(s)|Summary|
|:---|:---|
|**Accept `rg` while preserving read-only restrictions** <br> `plugins/copilot/scripts/lib/copilot.mjs`, `tests/fake-copilot-fixture.mjs`, `tests/copilot.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/runtime-task.test.mjs`, `.specify/bugs/215-allow-rg-search-tool/*`|The read-only tool-event guard accepts `rg` as well as the existing tool names. Read-only environments omit `RIPGREP_CONFIG_PATH`; write runs retain it. Tests cover successful `rg` and `grep` searches and refusal of tested shell and write tools. Issue records describe the assessment, fix, and reported checks.|
|**Document behavior and record release 1.0.28** <br> `README.md`, `docs/configuration.md`, `plugins/copilot/CHANGELOG.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`|The README and configuration guide describe the tool names and environment filtering. The changelog and version files record version 1.0.28.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"a45d507f9ea5e83cf04740caaa921a42344d2c33" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix
<!-- change_assessment_end -->

## Sequence Diagram(s)

```mermaid
sequenceDiagram
  participant Run as Read-only run
  participant Env as buildCopilotEnv
  participant Copilot
  participant Guard as Tool event guard
  Run->>Env: Build filtered environment
  Env-->>Run: Return environment without RIPGREP_CONFIG_PATH
  Run->>Copilot: Start with available tools
  Copilot->>Guard: Send tool.execution_start
  Guard-->>Copilot: Accept rg or grep, reject other tools
  Copilot-->>Run: Return answer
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#215`] Let read-only Copilot runs use the search tool named rg" matches the main change. The PR lets read-only reviews and tasks accept the Copilot search tool when it is reported as `rg`, … |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | [`#215`] Directly linked issue `#215` has four coding requirements. (1) Accept the search tool under each reported name. The raw summary says `copilot.mjs` adds "rg" to `READ_ONLY_TOOL_NAMES`, and the too… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | All changed areas connect to `#215`. The `copilot.mjs` change, `buildCopilotEnv` change, and the tests implement the started-tool check and the `RIPGREP_CONFIG_PATH` restriction. The fake-copilot fixtur… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#215`] Let read-only Copilot runs use the search tool named rg" matches the main change. The PR lets read-only reviews and tasks accept the Copilot search tool when it is reported as `rg`, as well as `grep`. It also removes `RIPGREP_CONFIG_PATH` for read-only runs, which the title does not mention. The title is specific and concise, and it names the issue number.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

[`#215`] Directly linked issue `#215` has four coding requirements. (1) Accept the search tool under each reported name. The raw summary says `copilot.mjs` adds "rg" to `READ_ONLY_TOOL_NAMES`, and the tool-event guard accepts "rg" for read-only runs. Tests in `tests/runtime-review-safety.test.mjs` and `tests/runtime-task.test.mjs` cover `review`, `adversarial-review`, and `task` with both `rg` and `grep`. (2) Other tools stay refused. The summary reports new tests that `bash`, `powershell`, `create`, `edit`, and `apply_patch` still stop the run. (3) The `rg` `--pre` risk is handled. The PR removes `RIPGREP_CONFIG_PATH` from the environment of read-only runs in `buildCopilotEnv`, and it keeps the variable for write runs. Environment tests cover this. The author reports probes that found no Copilot argument route for `--pre`. Those probe transcripts are not in the summary, so that finding rests on the author's report. (4) The acceptance criterion for a real adversarial review is met by the author's report of a Windows run with Copilot CLI 1.0.122 that returned `needs-attention`. Real CLI behavior on macOS and Linux is not checked. Tool flags were left unchanged, which the issue allows when `grep` covers both names. The author's probes support that choice, and the same reported probes cover the flags. The patch release is set to 1.0.28, which the issue requires.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

All changed areas connect to `#215`. The `copilot.mjs` change, `buildCopilotEnv` change, and the tests implement the started-tool check and the `RIPGREP_CONFIG_PATH` restriction. The fake-copilot fixture change (`FAKE_COPILOT_TOOL`) supports the new `rg` and `grep` tests. The `docs/configuration.md`, README, and CHANGELOG edits describe the behavior change. The version bumps in `package.json`, `plugin.json`, and `marketplace.json` from 1.0.27 to 1.0.28 match the issue's patch-release requirement. The `.specify/bugs/215-allow-rg-search-tool/` files are bug records. The issue itself names that directory as bug notes, so they connect to `#215`. `review.html` is a generated review companion for the same bug record. It adds no runtime behavior. Its size is larger than needed, but it is tied to this issue and does not change plugin behavior. `package-lock.json` was excluded from review and is not assessed.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=261)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `1d42a1e1-22da-48d6-8dba-40c80a136a50`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 2f9008e395952672d6970640d5c4dfb328fa66df and a45d507f9ea5e83cf04740caaa921a42344d2c33.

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
* `.specify/bugs/215-allow-rg-search-tool/assessment.md`
* `.specify/bugs/215-allow-rg-search-tool/fix.md`
* `.specify/bugs/215-allow-rg-search-tool/review.html`
* `.specify/bugs/215-allow-rg-search-tool/test.md`
* `README.md`
* `docs/configuration.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/copilot.mjs`
* `tests/copilot.test.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/runtime-review-safety.test.mjs`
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


<!-- [left out: 18512 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-24T02:00:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/261#issuecomment-8016900144

Release run v1.0.28

Done by Claude on Windows, on the merge commit 0a37994, with Copilot CLI 1.0.122.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of `sub.js` and `notes.txt`; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged. The prompt asked for a text search, but Copilot used other read tools. A review in which `rg` ran was done before the merge, on the same code (see "Testing" in the PR) |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` showed its output, and `math.js` changed as asked |
| 5 Background task, then `cancel` | pass | Cancel exit 0, the job is `cancelled`, both processes are gone |
| 6 The gate blocks a planted bug | pass | `"decision":"block"`; the reason names `add()` returning `a - b` |
| 7 The gate passes the fix | pass | A new review job ran; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/51486934088 ended with `success` |

***

**Review (COMMENTED, on commit `a45d507f9ea5e83cf04740caaa921a42344d2c33`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-24T01:55:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/261#pullrequestreview-6489678672

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the read-only search alias and environment-handling changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #215 so read-only Copilot reviews and tasks accept searches reported as `rg`, while preserving restrictions on shell and write tools.

**Changes:**
- Accepts both search names and removes `RIPGREP_CONFIG_PATH` from read-only runs.
- Adds regression coverage for searches, blocked tools, and environment handling.
- Updates documentation and bug records, and bumps the version to 1.0.28.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Covers both search names in read-only tasks. |
| `tests/​runtime-review-safety.test.mjs` | Covers both search names in reviews. |
| `tests/​fake-copilot-fixture.mjs` | Supports configurable tool names. |
| `tests/​copilot.test.mjs` | Tests environment filtering and blocked tools. |
| `README.md` | Documents read-only environment handling. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Accepts `rg` and filters the read-only environment. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix and security change. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version. |
| `package.json` | Bumps the package version. |
| `package-lock.json` | Synchronizes package versions. |
| `docs/​configuration.md` | Explains search aliases and environment handling. |
| `.specify/​bugs/​215-allow-rg-search-tool/​test.md` | Records test results and validation limits. |
| `.specify/​bugs/​215-allow-rg-search-tool/​review.html` | Provides the review companion. |
| `.specify/​bugs/​215-allow-rg-search-tool/​fix.md` | Records implementation and verification. |
| `.specify/​bugs/​215-allow-rg-search-tool/​assessment.md` | Documents root cause, probes, and remediation. |
| `.claude-plugin/​marketplace.json` | Bumps marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
