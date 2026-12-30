---
kind: "pull"
number: 134
title: "[#108] Give Copilot reviews the whole diff of a large change"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-21T10:32:11Z"
updated_at: "2026-10-26T17:44:01Z"
closed_at: "2026-10-26T17:37:59Z"
merged_at: "2026-10-26T17:37:59Z"
merge_commit: "2309776b3fd670d67b59183b2506597464de0e43"
head: "feature/108-copilot-reviews-whole-diff"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/134"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,137]
version_set: "1.0.18"
release_runs: ["v1.0.18"]
---

# PR #134: [#108] Give Copilot reviews the whole diff of a large change

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T10:32:11Z, https://github.com/tmathura/copilot-plugin-cc/pull/134

## Problem

A Copilot review of a change with more than 2 files got the diff as one patch file, `branch.patch`
(or `staged.patch` and `unstaged.patch`), and read it with the `view` tool. The 2-file limit comes
from upstream, where Codex runs `git diff` itself above it. Copilot has no shell in a review. On
PR #106 (11 files, 82 KB) Copilot said it did not read several files, and it approved from that
part (#108).

**Cause test** (a real Copilot adversarial review of the PR #106 diff, merge `960d3c1` against
`829d37f`, same focus text both times, asking Copilot to list each file as read in full, in part,
or not read):

| Input | Tool calls | Files Copilot says it read |
| --- | --- | --- |
| Old (1.0.17): one `branch.patch`, 1507 lines | 5 `view` calls, line ranges 1–120, 120–620, 565–1000, 873–1130, 1130–1507. Each result stopped at about 40 KB, and Copilot started again before the end it asked for | All 11 in full |
| New (this branch): diff inline | none | All 11 in full, and it named the last line of the last file |

So the `view` tool cuts each read at about 40 KB, and a full read of one patch file depends on
Copilot seeing each cut and asking again. In this run it did; on PR #106 it did not. With the diff
inline, no read can be cut. (The verdicts differ, `needs-attention` with 2 findings against
`approve`; a model gives different findings on different runs, so the test compares only what was
read.) Details: `specs/108-copilot-reviews-whole-diff/research.md` §0.

## Change

- `plugins/copilot/scripts/lib/git.mjs`: the diff is inline up to 256 KB whatever the file count
  (`DEFAULT_INLINE_DIFF_MAX_FILES` is now `Infinity`; the `maxInlineFiles` option stays, as
  upstream has it). Above 256 KB, `writeReviewPatches` lets git write each diff to a file as before,
  then splits it at each line that starts with `diff --git `, `Submodule `, or, for an unresolved
  merge, `diff --cc ` or git's `* Unmerged path ` note, into `branch-NNN.patch` (or
  `staged-NNN.patch` and `unstaged-NNN.patch`), and removes the full file. The parts joined are the
  exact bytes. `untracked.md` stays one file for the working tree. The guidance asks Copilot to
  read every listed file to its last line, in line ranges where needed, and says that a patch can
  be git's one-line note on a merge conflict.
- `plugins/copilot/scripts/copilot-companion.mjs`: `withReviewPatches` lists each file as
  `- <path> (<n> lines): <first line>`. The folder, `--add-dir`, and its removal after the run and
  on a signal are unchanged, and so is the review gate path (`stop-review-gate-hook.mjs`: comment
  only).
- No change to Copilot's tools or permissions: no shell and no `git` in a review.
- `README.md` "Differences from the Codex plugin", `docs/architecture.md`: the new behaviour and
  its reason (Copilot cannot run `git`, and `view` cuts long reads).
- `.claude/skills/workflow-common/REFERENCE.md` "Blind plan": paste the text of files outside the
  repo into the prompt file, because the reviewers' sandbox reads only the repo.
- Spec: `specs/108-copilot-reviews-whole-diff/`, with its `review.html`. `specs/005-copilot-plugin-port/`
  is not changed, though the issue asks for it: the constitution says a merged spec folder is
  history (scope line in #108; research §4).
- Release: **patch, 1.0.18**. No command, flag or output changes; only the review input that
  Copilot gets changes. Version files and `plugins/copilot/CHANGELOG.md` updated.

## Testing

- `npm ci --include=dev`, `npm run build`, `npm test` (348 tests: 324 pass, 24 skipped on Windows,
  0 fail), `npm run check-version` (1.0.18) and `claude plugin validate .` pass on Windows.
- New and changed tests with the fake copilot CLI: 3 changed files inline for the working tree and
  a branch; the 256 KB boundary; per-file patches for the working tree, a branch (with a rename)
  and the review gate, with joined bytes equal to `git diff`, the list lines and the guidance; a
  submodule (its `Submodule` line, its inner diff and the file after it are separate patches), a
  dirty submodule, a binary file, CRLF lines and a missing end new line; 1000 files numbered with 4
  digits; an unresolved merge (each conflicted file its own patch, staged and unstaged, and an
  edited file that the other side deleted gets a note patch, then a diff patch); a patch file that
  cannot be written (the review fails before Copilot starts, and the
  folder is removed); an empty staged diff gives no staged patch.
- The stop-signal folder test is skipped on Windows and runs in CI on Linux and macOS.
- CI runs the suite on ubuntu, macos and windows.

## Plan comparison

Codex and Copilot each wrote a plan from this issue alone.

- **Agree:** drop the file count from the inline test and keep 256 KB; keep the `maxInlineFiles`
  option so tests can force the patch folder; one numbered patch per changed file above 256 KB,
  listed in the prompt with the file it holds; keep `withReviewPatches` (folder, `--add-dir`,
  removal after the run and on a signal), so the gate needs no logic change; tests in
  `tests/git.test.mjs`, `tests/runtime-review-safety.test.mjs` and `tests/runtime-hooks.test.mjs`;
  the README differences item and the "Blind plan" line.
- **How to make the per-file patches:** both plans run one `git diff -- <paths>` for each file
  (Copilot with `--name-status -z -M`, so a rename passes both names). Claude's plan splits each
  full diff at its `diff --git` lines instead: one git call, the parts joined are the exact bytes,
  and renames, binary patches and submodule lines stay as git prints them, with no path parsing.
  Taken: Claude's.
- **Untracked files:** Copilot splits `untracked.md` per file. Claude keeps one file, because the
  untracked text is in the prompt in both modes already. Taken: Claude's.
- **Spec 005:** both plans edit `specs/005-copilot-plugin-port/` as the issue asks. The
  constitution says a merged spec folder is history, so Claude records the change in
  `specs/108-copilot-reviews-whole-diff/` and the README instead (scope line below).
- **Release level:** both say minor. Claude says patch (1.0.18): no command, flag or output
  changes.
- **Taken from the blind plans:** a test at exactly 256 KB against just above it (Codex); the note
  that one file above 256 KB still needs ranged `view` calls (Codex), kept as an edge case.
- **Cause test, old input (done):** a Copilot adversarial review of the PR #106 diff with the 1.0.17
  plugin said it read all 11 files. Its log shows 5 `view` calls on `branch.patch`, each cut at
  about 40 KB, and Copilot asked again from where each cut came. So a full read depends on Copilot
  seeing each cut. The new-input run comes with the code.

## Review rounds

Plan review (Codex, Copilot): 6 rounds, last result approve / approve. It added the `Submodule`
split point, the failure test for a patch write, and the binary, CRLF, no-new-line and 1000-file
tests. Rejected: Copilot: count untracked bytes toward 256 KB: the untracked text is inline in both
modes on `main`, so the file limit never bounded it. Copilot: a staged plus unstaged boundary test:
that byte check does not change. Copilot: a signal during the split: the split is synchronous.
Copilot: a streaming split: a read above 2 GB throws before Copilot starts. Copilot: group small
patches into 40 KB parts: the issue asks for one patch per changed file. Copilot: a new large
inline prompt test: `tests/prompt-mode.test.mjs` already sends 300 KB on stdin.

Review round (`code-review`, Codex, Copilot): 6 rounds, last result approve / approve / approve.
Fixed: each file's line count in the list and the read-to-the-last-line guidance; the guidance and
spec text for `untracked.md`; header bytes compared in place; shared test helpers. Rejected:
code-review: reading the whole diff into memory: as in the plan review. code-review: git stderr
warnings count toward the byte measure: not a regression, the measure is unchanged. code-review,
Copilot: split one file's patch or group patches: the issue asks for one patch per changed file.
code-review: `color.diff=always` breaks the split: `main`'s behaviour (the inline diff and patches
hold the colour codes too); it gets its own ticket. code-review: non-UTF-8 bytes in the inline
prompt: the prompt is text, and `view` decodes a patch file as text too. code-review: untracked
bytes in the limit: as in the plan review. code-review: the file limit is unused code: `main` runs
the same call, and the option stays for upstream parity. code-review: one patch line above 40 KB:
not a regression. code-review: a lone CR in the line count: git's diff lines end at LF.

PR review: 2 rounds, last result Copilot approval recommended, CodeRabbit no comments, no open
thread. Round 1: CodeRabbit: no findings. Copilot: an unresolved merge gives
`diff --cc` headers that the split did not know: fixed (also git's `* Unmerged path` note), with a
test. Codex and Copilot on the fix: approve, approve. `code-review` on the fix: the guidance, the
conflict rule in research §2 and the merge test fixed. Rejected: code-review: a file that our side
deleted shows only git's note, with no diff of an edit: `main`'s behaviour, git prints the same
inline. code-review: git prints the name in the note unquoted, so a name with a new line can add a
split with a wrong label: the joined bytes stay exact; accepted in research §2.

Closes #108

***

**Comment** by `coderabbitai[bot]`, 2026-10-21T10:32:26Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#issuecomment-6313828413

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
- **Run ID**: `538bb08f-8f6c-4ecb-bc9c-e1dbb10f5ee0`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between 670c02bf5b1a5fa80d342f0ca57ae1a4a2d0894f and 3b142c058a68d18d11a4198aa1256a2d0d2f1208.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
<dl>
<dd>

* `README.md`
* `plugins/copilot/scripts/lib/git.mjs`
* `specs/108-copilot-reviews-whole-diff/contracts/review-input.md`
* `specs/108-copilot-reviews-whole-diff/data-model.md`
* `specs/108-copilot-reviews-whole-diff/plan.md`
* `specs/108-copilot-reviews-whole-diff/quickstart.md`
* `specs/108-copilot-reviews-whole-diff/research.md`
* `specs/108-copilot-reviews-whole-diff/review.html`
* `specs/108-copilot-reviews-whole-diff/spec.md`
* `specs/108-copilot-reviews-whole-diff/tasks.md`
* `tests/git.test.mjs`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-no-changes-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-no-changes.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files with no reviewable changes: 1</strong></summary>
<dl>
<dd>

* specs/108-copilot-reviews-whole-diff/review.html

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-similar-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-similar.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files skipped from review as they are similar to previous changes: 3</strong></summary>
<dl>
<dd>

* specs/108-copilot-reviews-whole-diff/quickstart.md
* README.md
* specs/108-copilot-reviews-whole-diff/plan.md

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

Copilot reviews now include diffs up to 256 KB inline, regardless of changed-file count. Larger diffs use one patch per changed file, with a prompt listing paths, line counts, and labels. Tests cover patch preservation and review cleanup. Documentation and package metadata record the behavior and version 1.0.18.

**Changes: Whole-diff Copilot reviews**

|Layer / File(s)|Summary|
|:---|:---|
|**Diff collection and per-file patch generation** <br> `plugins/copilot/scripts/lib/git.mjs`, `tests/helpers.mjs`, `tests/git.test.mjs`, `tests/runtime-helpers.mjs`|Inline collection no longer has a default file-count limit. Diffs above 256 KB are split into numbered patches per changed file. Tests cover exact-byte preservation, ordering, line counts, and cases such as binary files, submodules, conflicts, and untracked files.|
|**Prompt integration and runtime validation** <br> `plugins/copilot/scripts/copilot-companion.mjs`, `plugins/copilot/scripts/stop-review-gate-hook.mjs`, `tests/runtime-hooks.test.mjs`, `tests/runtime-review-safety.test.mjs`, `tests/runtime-review.test.mjs`|The patch listing includes each patch path, line count, and label. Runtime tests check branch and working-tree patch input, full-file reading guidance, and cleanup when patch writing fails.|
|**Feature contract, documentation, and release** <br> `specs/108-copilot-reviews-whole-diff/*`, `README.md`, `docs/architecture.md`, `.claude/skills/workflow-common/REFERENCE.md`, `.claude-plugin/marketplace.json`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `plugins/copilot/CHANGELOG.md`|The specification and documentation describe the threshold, patch-folder input, and validation. Blind-plan instructions now require external file text in reviewer prompts. Package and plugin metadata move to version 1.0.18.|

<!-- change_assessment_start -->
<strong>Priority: <picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/priority-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Normal</strong>

**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"3b142c058a68d18d11a4198aa1256a2d0d2f1208" -->
**Change:** Feature · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  participant ReviewFlow
  participant collectReviewContext
  participant writeReviewPatches
  participant copilot-companion
  participant Copilot
  ReviewFlow->>collectReviewContext: Collect branch or working-tree diff
  alt Diff is up to 256 KB
    collectReviewContext->>Copilot: Provide complete diff inline
  else Diff exceeds 256 KB
    ReviewFlow->>writeReviewPatches: Write per-file patches
    writeReviewPatches-->>copilot-companion: Return patch paths, line counts, and labels
    copilot-companion->>Copilot: Provide patch listing and full-file reading guidance
  end
```

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>3b142</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `3b142`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"3b142c058a68d18d11a4198aa1256a2d0d2f1208","coveredCommitId":"3b142c058a68d18d11a4198aa1256a2d0d2f1208","kind":"reviewed"} -->

No merge-blocking issue is established by this review; the change is ready for normal checks.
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
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 56.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 25 functions across 9 files. (9 skipped: … | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 4 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely identifies the main change: giving Copilot reviews the whole diff for large changes.                                                                                      |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#108` is the active directly linked target. `git.mjs` sets the default inline file limit to `Infinity` and keeps the 256 KB byte limit. Above the limit, it writes separate numbered patches for br… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changed implementation directly supports Issue `#108`. The tests support inline selection, patch splitting, exact-byte preservation, prompt listing, cleanup, signal handling, and failure behavior. T… |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#108` is the active directly linked target. `git.mjs` sets the default inline file limit to `Infinity` and keeps the 256 KB byte limit. Above the limit, it writes separate numbered patches for branch, staged, and unstaged diffs, preserves joined bytes, and records labels and line counts. `copilot-companion.mjs` lists every patch and removes the patch directory after completion or on signals. The tests cover branch and working-tree inputs, cleanup, exact bytes, renames, binary data, submodules, conflicts, numbering, and write failures. The PR description supplies the cause test, documents no shell or Git access, updates the blind-plan guidance, and reports version and changelog updates. The issue scope note permits recording the specification change in spec 108 and the README instead of merged spec 005.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changed implementation directly supports Issue `#108`. The tests support inline selection, patch splitting, exact-byte preservation, prompt listing, cleanup, signal handling, and failure behavior. The README, architecture document, blind-plan guidance, spec 108 records, version files, and changelog document or release this behavior. No unrelated product behavior, Copilot permission, command, or review-gate path change is shown.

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

Docstring coverage is 56.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 25 functions across 9 files. (9 skipped: 9 unsupported.)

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


<!-- [left out: 33012 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=134)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-10-26T17:44:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#issuecomment-6423202773

Release run v1.0.18

Merge commit `2309776b3fd670d67b59183b2506597464de0e43`, run on Windows (win32) with `claude --plugin-dir` from a detached checkout of that commit, in a throwaway git repo, Copilot CLI 1.0.95.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, logged in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, only `math.js` changed |
| 5 background task, then `cancel` | pass | Cancel exited 0, job `cancelled`, both pids gone (`ESRCH`) |
| 6 review gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 review gate lets the fix pass | pass | A new review job ran and completed; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | https://github.com/tmathura/copilot-plugin-cc/actions/runs/40370444689, `success` |

Cleanup: gate off, no job or process left, the release worktree, throwaway repo and data folder removed.

***

**Review (COMMENTED, on commit `670c02bf5b1a5fa80d342f0ca57ae1a4a2d0894f`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-21T10:35:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#pullrequestreview-5598396634

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

Combined diffs for unresolved conflicts remain bundled, defeating the per-file patch listing.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Recognize combined-diff headers to split conflicted files separately](https://github.com/tmathura/copilot-plugin-cc/pull/134#discussion_r4335778256) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Improves complete-diff delivery to Copilot reviews without changing review permissions.

**Changes:**
- Inlines diffs up to 256 KB regardless of file count.
- Splits larger diffs into numbered patches with line counts and reading guidance.
- Updates tests, planning guidance, documentation, and release metadata for 1.0.18.

| File | Description |
| ---- | ----------- |
| tests/​runtime-review.test.mjs | Uses shared Git helper. |
| tests/​runtime-review-safety.test.mjs | Tests patch contents, listings, and failure cleanup. |
| tests/​runtime-hooks.test.mjs | Checks gate patch listings and guidance. |
| tests/​runtime-helpers.mjs | Adds large-diff and patch-list helpers. |
| tests/​helpers.mjs | Centralizes Git and line-count helpers. |
| tests/​git.test.mjs | Covers inline selection and patch splitting. |
| specs/​108-copilot-reviews-whole-diff/​tasks.md | Records implementation tasks. |
| specs/​108-copilot-reviews-whole-diff/​spec.md | Defines requirements and edge cases. |
| specs/​108-copilot-reviews-whole-diff/​review.html | Provides the spec reading companion. |
| specs/​108-copilot-reviews-whole-diff/​research.md | Records evidence and design decisions. |
| specs/​108-copilot-reviews-whole-diff/​quickstart.md | Lists verification checks. |
| specs/​108-copilot-reviews-whole-diff/​plan.md | Describes implementation approach. |
| specs/​108-copilot-reviews-whole-diff/​data-model.md | Defines patch entries and storage. |
| specs/​108-copilot-reviews-whole-diff/​contracts/​review-input.md | Specifies prompt formatting. |
| specs/​108-copilot-reviews-whole-diff/​checklists/​requirements.md | Records specification checks. |
| README.md | Explains differences from upstream. |
| plugins/​copilot/​scripts/​stop-review-gate-hook.mjs | Updates patch behavior comment only. |
| plugins/​copilot/​scripts/​lib/​git.mjs | Changes inline limit and splits patches. |
| plugins/​copilot/​scripts/​copilot-companion.mjs | Lists patch labels and line counts. |
| plugins/​copilot/​CHANGELOG.md | Documents release changes. |
| plugins/​copilot/​.claude-plugin/​plugin.json | Updates plugin version. |
| package.json | Updates package version. |
| package-lock.json | Synchronizes release version. |
| docs/​architecture.md | Updates review-input flow. |
| .claude/​skills/​workflow-common/​REFERENCE.md | Clarifies external planning inputs. |
| .claude-plugin/​marketplace.json | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `3b142c058a68d18d11a4198aa1256a2d0d2f1208`)** by `tmathura`, 2026-10-26T17:33:10Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#pullrequestreview-5656334188

_(empty)_

***

**Review (COMMENTED, on commit `3b142c058a68d18d11a4198aa1256a2d0d2f1208`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-26T17:35:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#pullrequestreview-5656363086

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No unresolved blocking issues remain, and regression coverage addresses diff delivery, byte preservation, conflict splitting, and cleanup.

**No open issues** 🎉

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Recognize combined-diff headers to split conflicted files separately](https://github.com/tmathura/copilot-plugin-cc/pull/134#discussion_r4335778256)
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `plugins/copilot/scripts/lib/git.mjs` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-10-21T10:35:56Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#discussion_r4335778256

Working-tree `git diff` emits `diff --cc <path>` headers for unresolved conflicts, but the splitter does not recognize them. Above 256 KB, multiple conflicted files therefore share one patch (or join a preceding ordinary file's patch), so the prompt list no longer identifies every changed file separately. A two-file combined-diff fixture produces one part with the current code. Recognize combined-diff headers too, and add a regression test that checks separate entries and exact joined bytes.

***

**Reply in the thread** by `tmathura`, 2026-10-26T17:33:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/134#discussion_r4380428275

Fixed in 376118a. The split now also starts a patch at `diff --cc ` and at git's `* Unmerged path ` note, which the staged diff prints for each conflicted file (and the unstaged diff prints when one side has no version of the file). A new test in `tests/git.test.mjs` runs a real conflicted merge and checks the labels and the exact joined bytes for both diffs. The guidance now says a patch can be git's one-line note, and the spec records the rule in research §2.
