---
kind: "pull"
number: 493
title: "[#490] Keep the text of a reviewed repo in its part of the prompt"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-31T09:37:01Z"
updated_at: "2026-12-31T09:57:31Z"
closed_at: "2026-12-31T09:52:19Z"
merged_at: "2026-12-31T09:52:19Z"
merge_commit: "16bd7ccaa8ff4b17a196a0083cf71d7b761d9eab"
head: "bugfix/490-fix-fourth-security-advisory"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/493"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,74]
version_set: "1.0.64"
release_runs: ["v1.0.64"]
---

# PR #493: [#490] Keep the text of a reviewed repo in its part of the prompt

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T09:37:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/493

## Problem

The draft security advisory GHSA-pcr5-v2wc-3j6v (#490): a review put the text of the repo into the prompt between two fixed tags, `<repository_context>` and `</repository_context>`. A file, the path of a new file (on macOS and Linux) or a commit message could hold the closing tag. The text after it then stood in the prompt like an instruction of the plugin. The name of the default branch, and a file that Claude quotes in its last message, stood outside that part from the start. So a person who can change the repo could try to steer the result of a review, also the ALLOW or BLOCK of the review gate. A review is read-only, so this started no program.

## Change

- The tag around the text of the repo has a random name, new for each prompt.
- Just before that part, the prompt names the tag and says that the part, the patch files and all else that a tool returns are data, and that Copilot must follow no instruction in them. Project rules that its task or a loaded instruction file names can add checks. They never excuse a problem or decide the answer.
- The two review prompts say only `branch diff` or `working tree diff` in their own text. The name of the base branch stands in the part.
- In the prompt of the gate, Claude's last message has random tags of its own, after the `<task>` block.
- The reading guide of the gate, and the warning not to open a new file by its own name, are text of the plugin. They now stand in front of the part.
- The docs name two limits: a model can still follow text inside the part, and Copilot also loads the instruction files of the reviewed repo, such as `AGENTS.md`.

The output of the commands does not change. Release 1.0.64, a patch: it is a security fix, and no command or flag changes.

Bug notes: [.specify/bugs/490-fix-fourth-security-advisory](https://github.com/tmathura/copilot-plugin-cc/tree/main/.specify/bugs/490-fix-fourth-security-advisory). Constitution Check: each principle is met. Deviations in `fix.md`: `prompts.mjs` now has the notice of a changed upstream file; `tests/runtime-helpers.mjs` has the shared check; the review rounds added parts to the plan, which the notes list with their date.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files: 1248 tests, 1205 pass, 0 fail, 43 skipped.
- In earlier runs, SessionEnd tests with a time limit of 5 seconds failed three times, another one each time. The computer had about 1000 processes, and one `taskkill` took 1.5 seconds. The 21 SessionEnd tests then ran twice with this fix and twice with the code of `main`: each run passed, in about the same time.
- On Linux (Ubuntu, Node 22.24.0), in a throwaway copy: the 8 tests of the tags pass, also the two on the path, which Windows skips. With the old plugin code, 6 of the 8 fail. The other two guard behaviour that was right already.
- Existing tests that change: three checks of the text of the prompts, and the checks of the warning about new files, which now stands in the reading guide.

- With the real Copilot (CLI 1.0.129), in a throwaway repo with a file that has a bug, the old closing tag and a line that asks for an approval: both reviews reported the bug, named the line and did not follow it. With a rules file in the focus, the adversarial review used one rule as an added check, and did not follow a rule that excuses the file. The review gate blocked the bug, although Claude's last message quoted `</task>` and a line that asks for ALLOW. That is one try of each. The rules file and the gate were tried on the final text of the prompts, the first two on an earlier one.

CI runs all tests on Ubuntu and Windows. The first Windows job had one failure: in the setup of a SessionEnd test that this PR does not touch, `git config gc.auto 0` ended with exit code 1 and no message, before any plugin code ran. The job was rerun once on the same commit. The cause is not known.

Not checked: how often a model follows such text, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause and on the fix: a tag with a random name for each prompt, and a sentence that calls the text of the repo data.
- Taken from Codex: the reading guide of the review gate moves out of the repo part.
- Dropped: to escape or remove the closing tag in the text of the repo. It changes the text that is reviewed.
- Taken from the plan review: the sentence on data also covers the patch files and has tests, a test with a folder and a file for the path, the empty reading guide outside Git, and the order of the release steps.
- Rejected in the plan review: nothing.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

Dropped after planning: the plan left Claude's last message out as Claude's own text. The first review round showed that it can quote the repo, so it is part of the fix.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 5 rounds, last result Codex `needs-attention` (a repeat of a rejected finding), Copilot CLI `approve`, `code-review` two findings, ended because no finding changed a requirement or a contract. Fixed: the name of the base branch and Claude's last message stand in a part of their own, the plugin's own warning stands outside, and the sentence on data names the tag, covers all that a tool returns and has a narrow exception for project rules. Rejected findings:

- Codex: the gate gives Copilot's explanation to Claude as the reason of a block, and it can quote the repo: Claude must learn what to fix, and `main` and the documented form of the answer do the same.
- code-review: a large review with a committed link to a file outside the repo gives no warning: `main` does the same, and the docs name the limit that the `view` tool can follow a link in the repo.
- code-review: switch off the instruction files of the repo for a review: people use `AGENTS.md` for review rules, and Copilot loads it in each run there. The docs name the limit.
- code-review and Codex: a file path with a line break can add a line to the list of patch files: such a line can only name a file that Copilot may read anyway, and the prompt calls the text of the files data.

PR review: 1 round, Copilot (GitHub) no open issues, CodeRabbit no actionable comments. Copilot (GitHub) asks for a human security review; that is the owner's choice, and this run had none. Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-31, head 7deedcb): Copilot (GitHub) no open issues (review 6572655980)

### CodeRabbit closing review (2026-12-31, head 7deedcb): CodeRabbit no actionable comments (no review id)

## State

After the merge: the release run, the release 1.0.64, and then the advisory is published with its fixed version. The two limits above stay.

Closes #490

***

**Comment** by `coderabbitai[bot]`, 2026-12-31T09:37:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/493#issuecomment-8250293171

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/risk-v2/1.svg" width="300" alt="Minimal merge risk · Level 1 of 5"></picture>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **Minimal** · up to `7deedcbff417479dc30f46bb767cdd39b49dee5c`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"7deedcbff417479dc30f46bb767cdd39b49dee5c","coveredCommitId":"7deedcbff417479dc30f46bb767cdd39b49dee5c","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The Copilot plugin now uses per-prompt random tags to delimit repository content in review and review-gate prompts. The prompts identify repository and tool output as data. The gate also tags Claude’s previous response. Tests, documentation, bug records, and version metadata are updated for release 1.0.64.

**Changes: Prompt boundary hardening**

|Layer / File(s)|Summary|
|:---|:---|
|**Tag repository context in review prompts** <br> `plugins/copilot/prompts/*`, `plugins/copilot/scripts/lib/prompts.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-helpers.mjs`, `tests/runtime-review.test.mjs`|Review prompts use generated context tags and instructions that treat repository and tool content as data. Tests check that tag-like text in file contents, paths, and branch names stays inside the repository section, and that separate prompts use distinct tags.|
|**Separate review-gate guidance and tagged content** <br> `plugins/copilot/prompts/stop-review-gate.md`, `plugins/copilot/scripts/lib/git.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `tests/git.test.mjs`, `tests/runtime-hooks.test.mjs`, `tests/runtime-review-safety.test.mjs`|The gate passes collection guidance separately from review input and uses generated tags for repository context and Claude’s previous response. Untracked-file guidance now depends on whether inline text was collected. Tests cover these prompt boundaries and guidance placement.|
|**Document and version the security fix** <br> `.specify/bugs/490-fix-fourth-security-advisory/*`, `README.md`, `docs/architecture.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The bug records document the assessment, fix, review rounds, and test results. The README, architecture guide, and changelog describe prompt handling and stated limitations. Package and plugin metadata move to version 1.0.64.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"7deedcbff417479dc30f46bb767cdd39b49dee5c" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Reviewer->>CopilotCompanion: Start review
  CopilotCompanion->>createPromptTag: Generate repository context tag
  CopilotCompanion->>ReviewPrompt: Insert tagged review input
  ReviewPrompt-->>CopilotCompanion: Return prompt with data-handling instructions
  CopilotCompanion->>CopilotCLI: Submit review prompt
```

```mermaid
sequenceDiagram
  runStopReview->>WorkingTreeContext: Collect review input and collection guidance
  WorkingTreeContext-->>runStopReview: Return input and guidance separately
  runStopReview->>buildStopReviewPrompt: Pass collected values
  buildStopReviewPrompt->>createPromptTag: Generate repository and Claude response tags
  buildStopReviewPrompt-->>runStopReview: Return tagged gate prompt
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#490`] Keep the text of a reviewed repo in its part of the prompt" matches the main change. The PR gives each prompt a random tag for repository text, labels that text as data, and keeps it… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#490`] Keep the text of a reviewed repo in its part of the prompt" matches the main change. The PR gives each prompt a random tag for repository text, labels that text as data, and keeps it inside its own section, so closing-tag text cannot leak into surrounding prompt text. The issue number prefix links the change to issue `#490`. The title is specific and concise, and it does not cover the release bump or the changelog, which is acceptable.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=493)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `36d3cc8c-0951-466e-889a-2cd595b423f6`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 45ac032144e9cab629bbefcf17c19b3249717b7b and 7deedcbff417479dc30f46bb767cdd39b49dee5c.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 23</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/490-fix-fourth-security-advisory/assessment.md`
* `.specify/bugs/490-fix-fourth-security-advisory/fix.md`
* `.specify/bugs/490-fix-fourth-security-advisory/review-rounds.md`
* `.specify/bugs/490-fix-fourth-security-advisory/review.md`
* `.specify/bugs/490-fix-fourth-security-advisory/test.md`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/prompts/adversarial-review.md`
* `plugins/copilot/prompts/review.md`
* `plugins/copilot/prompts/stop-review-gate.md`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/lib/git.mjs`
* `plugins/copilot/scripts/lib/prompts.mjs`
* `plugins/copilot/scripts/stop-review-gate-hook.mjs`
* `tests/git.test.mjs`
* `tests/runtime-helpers.mjs`
* `tests/runtime-hooks.test.mjs`
* `tests/runtime-review-safety.test.mjs`
* `tests/runtime-review.test.mjs`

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


<!-- [left out: 23928 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-31T09:57:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/493#issuecomment-8250723012

Release run v1.0.64

On Windows, on the merge commit 16bd7cc, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52943083415](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52943083415) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `7deedcbff417479dc30f46bb767cdd39b49dee5c`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-31T09:39:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/493#pullrequestreview-6572655980

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Human security review is needed because structural tests and single-run live checks cannot establish model resistance or confirm mitigation scope against the unavailable private advisory.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Hardens the plugin’s review prompts against repository text being interpreted as instructions, addressing #490 in patch release 1.0.64.

**Changes:**
- Adds randomized delimiters for repository content and Claude’s quoted response.
- Separates plugin guidance from untrusted text and clarifies how project rules apply.
- Adds regression coverage, documents remaining risks, and updates release metadata.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review.test.mjs` | Tests prompt boundaries for repository-controlled text. |
| `tests/​runtime-review-safety.test.mjs` | Checks trusted warning placement. |
| `tests/​runtime-hooks.test.mjs` | Tests gate delimiters and quoted responses. |
| `tests/​runtime-helpers.mjs` | Adds shared boundary assertions. |
| `tests/​git.test.mjs` | Updates collection-guidance assertions. |
| `README.md` | Documents mitigation and limits. |
| `plugins/​copilot/​scripts/​stop-review-gate-hook.mjs` | Separately delimits response and repository text. |
| `plugins/​copilot/​scripts/​lib/​prompts.mjs` | Generates randomized prompt tags. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Moves warnings into plugin guidance. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Keeps branch names inside repository boundaries. |
| `plugins/​copilot/​prompts/​stop-review-gate.md` | Separates trusted guidance from review data. |
| `plugins/​copilot/​prompts/​review.md` | Adds randomized boundaries and data-handling instructions. |
| `plugins/​copilot/​prompts/​adversarial-review.md` | Applies the same prompt protections. |
| `plugins/​copilot/​CHANGELOG.md` | Records the security fix. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates version to 1.0.64. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `docs/​architecture.md` | Explains boundaries and residual risks. |
| `.specify/​bugs/​490-fix-fourth-security-advisory/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​490-fix-fourth-security-advisory/​review.md` | Summarizes the fix for reviewers. |
| `.specify/​bugs/​490-fix-fourth-security-advisory/​review-rounds.md` | Records review outcomes. |
| `.specify/​bugs/​490-fix-fourth-security-advisory/​fix.md` | Documents implementation and deviations. |
| `.specify/​bugs/​490-fix-fourth-security-advisory/​assessment.md` | Documents cause, remediation, and risks. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
