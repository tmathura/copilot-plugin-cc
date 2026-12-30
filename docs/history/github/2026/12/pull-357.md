---
kind: "pull"
number: 357
title: "[#298] Split the text of new files into parts Copilot can read"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T01:01:18Z"
updated_at: "2026-12-27T01:12:51Z"
closed_at: "2026-12-27T01:08:23Z"
merged_at: "2026-12-27T01:08:23Z"
merge_commit: "cec1f874a20b69b1c649b296e57d2f4694c50c4b"
head: "bugfix/298-split-new-file-text"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/357"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,56]
version_set: "1.0.55"
release_runs: ["v1.0.55"]
---

# PR #357: [#298] Split the text of new files into parts Copilot can read

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T01:01:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/357

## Problem

In a review above 256 KB, the text of all new files was in one file, `untracked.md`. Copilot cannot read a long file in one step, so it could stop after the first piece and miss the other new files (#298). This was found by reading the code. Nobody has seen it in a run.

## Change

- The text of the new files now goes to parts of at most 20 KB: `untracked.md`, `untracked-002.md` and so on (`writeUntrackedParts` in `plugins/copilot/scripts/lib/git.mjs`).
- The text of one new file is never divided, so a file with more text than that has a larger part of its own.
- The prompt lists each part with its line count.
- The README and `docs/architecture.md` describe the parts.

Release 1.0.55, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 869 tests, 825 pass, 0 fail, 44 skipped. Five tests are new. Three tests of `main` changed, because they expected one file: "a review of many small new files …" and the one on a failed write in `tests/runtime-review-safety.test.mjs`, and the one on a review from a subfolder in `tests/runtime-review.test.mjs`.
- A script with 300 new files of 2 KB: 34 parts, the largest of 18,657 bytes, and all 300 files are there.

CI runs the tests on Windows and Linux.

Not checked: a live review with many new files, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: whole new files go into parts by size, a new file is never divided, each part is listed with its line count, and the joined parts are the text of now.
- They differ on the size: Codex and Copilot take 40 KB, which is where a read was cut. The plan takes 32 KB, to stay below it.
- They differ on the names: Codex and Copilot start with `untracked-001.md`. The plan keeps `untracked.md` for the first part, so the folder does not change for a review with few new files.
- Taken from the plan review: the exact rule for the limit, with the line feeds between two files, and no empty first part (Codex, Copilot); each part is written whole, so no open file is left after an error (from their findings on open files); a check with the real Copilot CLI (Codex); the guidance text and the notice in the code (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied. The version and the base are set when the ticket is worked on.

loop ended: no finding changed a requirement or a contract

Dropped after planning: a limit of 32 KB for a part. Copilot CLI 1.0.129 refused to open a file above about 20 KB with no line range, so the limit is 20 KB.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` nothing. Rejected findings: none.
PR review: 1 round (Copilot: one finding, rejected; CodeRabbit: no actionable comments). Rejected findings: Copilot: a new file whose text is exactly 20,479 or 20,480 bytes gets a part one or two bytes over the limit: the plan counts the blank line with the text before it, moving it gives the next part the same edge, and such a part is read in line ranges like each new file of 20 to 24 KB.

## State

Nothing is left open.

Closes #298

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T01:01:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#issuecomment-8108101402

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>cb622</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `cb622`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"cb622765f669d905012a34b45f5c2fe337e348d8","coveredCommitId":"cb622765f669d905012a34b45f5c2fe337e348d8","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

New-file text in large reviews is now written to ordered parts of up to 20 KB, without splitting an individual file. The patch entries include the parts for the review prompt. Tests and project documentation cover the parts-based behavior, and package metadata records version 1.0.55.

**Changes: New-file text parts**

|Layer / File(s)|Summary|
|:---|:---|
|**Write and validate untracked-text parts** <br> `plugins/copilot/scripts/lib/git.mjs`, `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/runtime-review.test.mjs`|The patch writer creates `untracked.md` and numbered parts. It keeps each new file intact and returns entries for the review prompt. Tests cover byte-based size limits, part naming, write failures, and prompt listing.|
|**Document and version the change** <br> `README.md`, `docs/architecture.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`|The README, architecture documentation, and changelog describe the parts-based behavior. Package and plugin metadata change to version 1.0.55.|
|**Record the bug assessment and verification** <br> `.specify/bugs/298-split-new-file-text/*`|The bug documents and review companion record the reported issue, documented fix, verification results, and stated limitations.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"cb622765f669d905012a34b45f5c2fe337e348d8" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  ReviewFlow->>writeReviewPatches: Collect review patches
  writeReviewPatches->>writeUntrackedParts: Write new-file text
  writeUntrackedParts->>PatchDirectory: Write untracked.md and numbered parts
  writeUntrackedParts-->>writeReviewPatches: Return part entries
  writeReviewPatches-->>ReviewFlow: Return patch entries
  ReviewFlow->>CopilotPrompt: List parts with line counts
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#298`] Split the text of new files into parts Copilot can read" matches the main change. The PR splits new-file text from reviews above 256 KB into numbered parts of at most 20 KB (untracke… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#298`] Split the text of new files into parts Copilot can read" matches the main change. The PR splits new-file text from reviews above 256 KB into numbered parts of at most 20 KB (untracked.md, untracked-002.md, and so on), and it keeps each new file whole. The title names the issue number and the core behavior, so a teammate scanning history can identify the primary change. It is slightly informal in wording but accurate and specific.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=357)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `832477aa-d860-4731-b5e4-c99d6f09d01f`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 10a36d17967cf6481a01e7e2ea6d4f34ddcba9da and cb622765f669d905012a34b45f5c2fe337e348d8.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 14</strong></summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/298-split-new-file-text/assessment.md`
* `.specify/bugs/298-split-new-file-text/fix.md`
* `.specify/bugs/298-split-new-file-text/review.html`
* `.specify/bugs/298-split-new-file-text/test.md`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `tests/git.test.mjs`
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


<!-- [left out: 16156 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-27T01:12:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#issuecomment-8108314537

Release run v1.0.55

On Windows, on the merge commit cec1f87, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52035960353](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52035960353) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `cb622765f669d905012a34b45f5c2fe337e348d8`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T01:05:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#pullrequestreview-6518357115

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

Counting the separator with an already full block pushes the part two bytes over the 20,480-byte single-read limit.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Keep the separator within the 20 KiB part limit](https://github.com/tmathura/copilot-plugin-cc/pull/357#discussion_r5063796896) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR addresses [#298](https://github.com/tmathura/copilot-plugin-cc/issues/298): in large reviews, Copilot could miss new files because their contents were stored in a single patch file too large to read at once.

**Changes:**
- For reviews over 256 KiB, group new-file text into parts targeting 20 KiB without splitting individual files. The prompt lists each part and its line count.
- Add and update tests for part sizes, content preservation, prompt entries, and cleanup after a failed write.
- Document the new layout and bump the plugin to patch release 1.0.55.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-review.test.mjs` | Checks that reviews run from a subfolder find the whole new file in a listed part. |
| `tests/​runtime-review-safety.test.mjs` | Checks prompt entries, joined content, and cleanup after a failed write. |
| `tests/​git.test.mjs` | Tests part sizes, ordering, content preservation, and filename collisions. |
| `README.md` | Explains the new parts and the CLI’s whole-file read limit. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Writes numbered parts and updates the review prompt. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix in 1.0.55. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version. |
| `package.json` | Bumps the package version. |
| `package-lock.json` | Synchronizes the lockfile version. |
| `docs/​architecture.md` | Updates the large-review flow diagram. |
| `.specify/​bugs/​298-split-new-file-text/​test.md` | Records verification results and what was not tested. |
| `.specify/​bugs/​298-split-new-file-text/​review.html` | Provides a review companion with diagrams, examples, and source references. |
| `.specify/​bugs/​298-split-new-file-text/​fix.md` | Records the implementation and departures from the plan. |
| `.specify/​bugs/​298-split-new-file-text/​assessment.md` | Documents the root cause and proposed fix. |
| `.claude-plugin/​marketplace.json` | Bumps the marketplace and plugin versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `cb622765f669d905012a34b45f5c2fe337e348d8`)** by `tmathura`, 2026-12-27T01:07:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#pullrequestreview-6518368443

_(empty)_

***

**Review thread on `plugins/copilot/scripts/lib/git.mjs` line 635 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-27T01:05:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#discussion_r5063796896

A 20,480-byte formatted block followed by a small file produces a 20,482-byte part because the separator is counted with the first block. That exceeds the one-read budget even though the block itself fits. Move the separator to the next part when there is room, and add a boundary test that checks both part sizes and the exact joined bytes.

***

**Reply in the thread** by `tmathura`, 2026-12-27T01:07:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/357#discussion_r5063805865

Not changed. The case is true for a new file whose shown text is exactly 20,479 or 20,480 bytes: its part is then one or two bytes over the limit. The plan decided this: the blank line counts with the text before it, and a text that goes over the limit gets a part of its own. At the start of the next part, the blank line would give that part the same edge, and the joined parts must stay the same bytes as before. Such a part needs a read with a line range, as each new file of 20 to 24 KB does, and the prompt asks for that.
