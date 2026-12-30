---
kind: "pull"
number: 144
title: "[#107] Split Copilot JSON events at LF only"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-10-26T23:43:23Z"
updated_at: "2026-10-27T03:12:16Z"
closed_at: "2026-10-26T23:48:41Z"
merged_at: "2026-10-26T23:48:41Z"
merge_commit: "48df75f20e39a6888637061a7e3dcd21fddfd7cc"
head: "bugfix/107-split-events-at-lf-only"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/144"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,87]
version_set: "1.0.19"
release_runs: ["v1.0.19"]
---

# PR #144: [#107] Split Copilot JSON events at LF only

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-26T23:43:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/144

## Problem

The companion read Copilot's JSON events with `node:readline`
(`plugins/copilot/scripts/lib/prompt-mode.mjs:198`). `readline` also ends a line at the line and
paragraph separators (U+2028, U+2029), which JSON allows raw inside a string. So an event that held
one reached `handleLine` in pieces, and the run failed with "Failed to parse Copilot JSON output".
Seen in #105, review round 16, and reproduced: one valid event with both separators gives 3
`readline` lines, and none of them parses (Node 24.21.0). The installed plugin hit the same failure
while this ticket was planned, when Copilot read a file that held a raw separator. See #107.

## Change

- `plugins/copilot/scripts/lib/prompt-mode.mjs`: `readline` is replaced by `handleChunk`, in the
  shape of upstream's `handleChunk`. It splits Copilot's stdout at LF only and drops one CR before
  the LF. It keeps the pieces of a line in a list, searches only the new chunk, and joins the
  pieces once per line, so a large event costs no more than its size. At stdout end, a last line
  with no LF goes through `handleChunk`, as readline read it. Nothing is read once the run has
  exited (a stop that failed) or after a protocol error. `handleLine` and its error that quotes a
  line that is not JSON are unchanged.
- A lone CR no longer ends a line (readline split there). Copilot's JSON lines end with LF.
- `README.md` "Differences from the Codex plugin": the LF-only split, with its reason
  (correctness).
- **Release: patch, 1.0.19.** A fix: runs that held a separator no longer fail; no command, flag or
  output changes. `npm run bump-version -- 1.0.19` and the `plugins/copilot/CHANGELOG.md` entry.
- Bug notes: `.specify/bugs/107-split-events-at-lf-only/` (`assessment.md`, `fix.md` with five dated
  deviations from the review rounds, `test.md`, `review.html`).
- Upstream codex-plugin-cc reads its app server with `readline` too (`scripts/lib/app-server.mjs:220`),
  so the defect exists there.

## Testing

- `npm ci --include=dev`, `npm run build`, `npm test` (423 tests: 399 pass, 24 skipped, 0 fail),
  `npm run check-version` (1.0.19), `claude plugin validate .`: all pass.
- `tests/prompt-mode.test.mjs`: an event with a raw U+2028, and one with U+2029 (both fail on the old
  reader); CRLF line ends (new `FAKE_COPILOT_CRLF` switch in the fake); chunks given to `handleChunk`
  directly (an event across chunks, events in one chunk, a CR and its LF apart, an event cut inside
  its separator); a separator cut inside its UTF-8 bytes across two real pipe chunks; a lone CR (the
  quoting error, fails on the old reader); a last line with no LF (a result kept, not-JSON fails); a
  timeout with a partial line keeps its timeout error; output after the run has finished and after a
  protocol error changes nothing; an event over 1 MB in many chunks. The separators are built with
  `String.fromCharCode` in the test source, so no file holds a raw one.
- Bug test: result `verified` (`test.md`). Not run against the real Copilot CLI here; the release run
  after the merge does that.
- CI runs the same commands on ubuntu, macOS and Windows.

## Plan comparison

- Codex, Copilot and Claude agree on the cause (readline also ends lines at U+2028 and U+2029) and
  the fix: an LF-only chunk buffer after upstream's `handleChunk` in `prompt-mode.mjs`, one CR
  dropped, a last line with no LF flushed at stdout end, `handleLine` and its quoting error kept.
- Codex added chunk-split and joined-event tests and the README "Differences from the Codex plugin"
  entry (Principle I); Claude takes both.
- The plan review added: output after the run has finished is ignored (a stop that fails can finish
  the run while stdout is open); tests for a lone CR (only LF splits), CR and LF in separate chunks,
  a not-JSON last line with an immediate exit, a timeout with a partial line, and an event over 1 MB;
  the lone-CR difference from readline written down; inline test scripts for the chunk cases.
- Test source writes the separators as `String.fromCharCode(0x2028)`, because a raw separator in a
  file breaks the installed Copilot plugin when it reads that file (seen while planning this ticket).
- Upstream has the same reader; the owner reports it there.
- Plan review: 2 rounds with Codex and Copilot; both approve in round 2.

## Review rounds

Review round (`code-review`, Codex, Copilot): 6 rounds; round 6: approve from all three. Codex and
Copilot approved every round. Fixed in the rounds: the pieces of a line in a list with one join per
line (no cost that grows with the square of an event's size); no reading after a protocol error,
also in the middle of a chunk; the last-line flush through `handleChunk`; the chunk and late-output
tests made independent of pipe timing; the byte-split pipe test; cleanup of each never-ending
stand-in in `t.after`, and only while it still runs; corrected `fix.md` facts. Rejected findings:

- code-review: a partial line flushed at stdout end after a forced stop that follows the result is
  reported as a parse failure: the readline reader on `main` flushed it the same way.
- code-review: three older tests from `main` stop their stand-in only at their end: this ticket does
  not change them.

PR review: 1 round, done. Copilot: no findings. CodeRabbit: no actionable comments.

Closes #107

***

**Comment** by `coderabbitai[bot]`, 2026-10-26T23:44:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/144#issuecomment-6430017006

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
- **Run ID**: `db339d87-c8d8-4502-b5c0-879a150735c8`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>

Reviewing files that changed from the base of the PR and between adfb5c28c69849b249a80e8ad945cf4a41d60b7e and 440fd6f2540b9ebe0a2bc2c6fa3693c328ff6e45.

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
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 12</strong></summary>
<dl>
<dd>

* `.claude-plugin/marketplace.json`
* `.specify/bugs/107-split-events-at-lf-only/assessment.md`
* `.specify/bugs/107-split-events-at-lf-only/fix.md`
* `.specify/bugs/107-split-events-at-lf-only/review.html`
* `.specify/bugs/107-split-events-at-lf-only/test.md`
* `README.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/scripts/lib/prompt-mode.mjs`
* `tests/fake-copilot-fixture.mjs`
* `tests/prompt-mode.test.mjs`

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

The prompt-mode reader now splits Copilot stdout events at LF only. It removes one CR before LF, flushes a final unterminated line, and ignores output after completion or a protocol error. Tests cover Unicode separators and related chunk and line-ending cases.

**Changes: Copilot event parsing**

|Layer / File(s)|Summary|
|:---|:---|
|**LF-only stdout buffering** <br> `.specify/bugs/107-split-events-at-lf-only/assessment.md`, `.specify/bugs/107-split-events-at-lf-only/fix.md`, `plugins/copilot/scripts/lib/prompt-mode.mjs`|The reader replaces `readline` with stdout chunk buffering. It splits at LF, removes one preceding CR, flushes a final buffered line, and stops processing after completion or a protocol error.|
|**Chunk and event boundary validation** <br> `tests/fake-copilot-fixture.mjs`, `tests/prompt-mode.test.mjs`, `.specify/bugs/107-split-events-at-lf-only/test.md`, `.specify/bugs/107-split-events-at-lf-only/fix.md`|The fixture can emit CRLF. Tests cover U+2028/U+2029 in JSON strings, chunked events, lone CR, unterminated lines, timeouts, late output, protocol errors, and large events. The verification report records test results.|
|**Release and review records** <br> `README.md`, `plugins/copilot/CHANGELOG.md`, `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.specify/bugs/107-split-events-at-lf-only/review.html`, `.specify/bugs/107-split-events-at-lf-only/fix.md`|The README and changelog describe the parsing behavior. Package and plugin metadata versions changed to 1.0.19. The review page presents the issue, fix, examples, source citations, and navigation. The fix record notes an upstream follow-up.|

<!-- change_assessment_start -->
<strong>Priority: <picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/priority-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Normal</strong>

**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"440fd6f2540b9ebe0a2bc2c6fa3693c328ff6e45" -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>440fd</code></summary>
<dl>
<dd>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `440fd`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"440fd6f2540b9ebe0a2bc2c6fa3693c328ff6e45","coveredCommitId":"440fd6f2540b9ebe0a2bc2c6fa3693c328ff6e45","kind":"reviewed"} -->

The LF-only reader appears ready to merge after normal checks; the investigated exit ordering does not lose a final event.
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
| Docstring Coverage | ![Warning](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-warning.svg) | Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 3 files. (9 skipped: 9… | Write docstrings for the functions missing them to satisfy the coverage threshold. |

<details>
<summary><strong><sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> Passed checks: 4 passed</strong></summary>
<dl>
<dd>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title clearly and concisely describes the primary change: splitting Copilot JSON events at LF only.                                                                                                   |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Issue `#107` has coding requirements. The PR meets them based on the whole-PR summary and PR description. Per the summary, `plugins/copilot/scripts/lib/prompt-mode.mjs` replaces the `readline` interface… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The changes stay within the scope of `#107`. The `prompt-mode.mjs` change, the `fake-copilot-fixture.mjs` CRLF option, and `tests/prompt-mode.test.mjs` implement the LF-only reader and its tests. The RE… |

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>

**Explanation**

Issue `#107` has coding requirements. The PR meets them based on the whole-PR summary and PR description. Per the summary, `plugins/copilot/scripts/lib/prompt-mode.mjs` replaces the `readline` interface with chunk handling. It splits stdout at LF only, strips one trailing CR, and processes a final unterminated line at stream end. The U+2028 and U+2029 separators no longer split events, which covers the Expected behaviour and the first acceptance criterion. `handleLine` and its quoting error for non-JSON lines are unchanged, which covers the second criterion. The `FAKE_COPILOT_CRLF` switch and CRLF tests cover the third criterion. `tests/prompt-mode.test.mjs` adds tests for raw U+2028 and U+2029, which covers the fourth criterion and the 'add the cases to the test' requirement. The test helper accepts env overrides. The fake fixture change in the summary adds only the CRLF switch. The U+2028 and U+2029 cases are written as inline test scripts, so the requirement to add them to the fake is met only through the test harness. This is a minor gap. The upstream report is a non-coding task and does not apply. Test pass counts are author-reported and were not re-run in this assessment.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>

**Explanation**

The changes stay within the scope of `#107`. The `prompt-mode.mjs` change, the `fake-copilot-fixture.mjs` CRLF option, and `tests/prompt-mode.test.mjs` implement the LF-only reader and its tests. The README 'Differences from the Codex plugin' entry documents the LF-only split with its reason, which supports the change. The version bump to 1.0.19 in `package.json`, `plugins/copilot/.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`, with the CHANGELOG entry, follows the release convention the PR describes. The `.specify/bugs/107-split-events-at-lf-only/` files (assessment, fix, test, and generated review.html) document the bug and fix. The generated review.html is extra material, but it is documentation for this change and does not alter behavior. No change in the summary alters unrelated command, flag, or output behavior. The `package-lock.json` file is excluded from review and was not inspected.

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

Docstring coverage is 75.00% which is insufficient. The required threshold is 80.00%. Docstring coverage is scoped to functions touched by this diff. Analyzed 4 functions across 3 files. (9 skipped: 9 unsupported.)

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


<!-- [left out: 1312 characters of encoded text][removed: private term][left out: 19060 characters of encoded text] -->

<!-- internal state end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=144)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-10-27T03:12:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/144#issuecomment-6432808669

Release run v1.0.19

On the merge commit 48df75f20e39a6888637061a7e3dcd21fddfd7cc, on Windows (win32), with `claude --plugin-dir` from a detached checkout of that commit and the installed plugin turned off, in a throwaway git repo with one commit, a staged `sub.js` and an untracked `notes.txt`. Copilot CLI 1.0.95.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, signed in, review gate off |
| 2 `/copilot:review --wait` | pass | A review of the staged and untracked files; status, stash, HEAD, index and file hashes unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; repo unchanged |
| 4 background `task --write`, `status`, `result` | pass | Job completed, `result` shows its output, `math.js` hash changed, no other file changed |
| 5 background task, then `cancel` | pass | `cancel` exit 0, job `cancelled`, companion and Copilot pids gone (`ESRCH`) |
| 6 gate blocks a planted bug | pass | `"decision":"block"`, the reason names `add` returning `a - b` |
| 7 gate lets the fixed change pass | pass | A new review job ran and completed; no block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | Run 40422272973: attempt 1 failed in the Windows SessionEnd stop test (the flake of #103); the rerun of the failed job passed. https://github.com/tmathura/copilot-plugin-cc/actions/runs/40422272973 |

Cleanup: gate off; no job left unfinished; every recorded pid gone; the release worktree, throwaway repo and data folder removed.

***

**Review (COMMENTED, on commit `440fd6f2540b9ebe0a2bc2c6fa3693c328ff6e45`)** by `copilot-pull-request-reviewer[bot]`, 2026-10-26T23:45:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/144#pullrequestreview-5660587174

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

The focused framing change has comprehensive boundary and lifecycle coverage, consistent release metadata, and no unresolved blocking findings.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates the companion’s Copilot JSON event reader to split only at LF, preserving raw Unicode line and paragraph separators inside event strings.

**Changes:**
- Replaces `readline` with chunk buffering while preserving CRLF support, final-line handling, and protocol errors.
- Adds regression coverage for separators, chunk boundaries, large events, and output after termination or errors.
- Documents the behavior and prepares patch release 1.0.19.

| File | Description |
| ---- | ----------- |
| `tests/​prompt-mode.test.mjs` | Adds event-framing and lifecycle regression tests. |
| `tests/​fake-copilot-fixture.mjs` | Adds configurable CRLF event output. |
| `README.md` | Explains the LF-only difference from upstream. |
| `plugins/​copilot/​scripts/​lib/​prompt-mode.mjs` | Implements LF-only chunk buffering and final-line flushing. |
| `plugins/​copilot/​CHANGELOG.md` | Records the separator fix for 1.0.19. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Bumps the plugin version to 1.0.19. |
| `package.json` | Bumps the package version to 1.0.19. |
| `package-lock.json` | Synchronizes lockfile version metadata. |
| `.specify/​bugs/​107-split-events-at-lf-only/​test.md` | Records verification results and remaining validation limits. |
| `.specify/​bugs/​107-split-events-at-lf-only/​review.html` | Provides a generated review companion for the bug notes. |
| `.specify/​bugs/​107-split-events-at-lf-only/​fix.md` | Documents implementation and review-driven adjustments. |
| `.specify/​bugs/​107-split-events-at-lf-only/​assessment.md` | Records the reported failure, remediation, and expected coverage. |
| `.claude-plugin/​marketplace.json` | Synchronizes marketplace versions to 1.0.19. |
</details>

<sub>Review effort: Balanced</sub>
