---
kind: "pull"
number: 234
title: "[#172] Load only the release run parts that an auto start needs"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-23T00:43:43Z"
updated_at: "2026-12-23T08:24:03Z"
closed_at: "2026-12-23T08:23:58Z"
merged_at: "2026-12-23T08:23:58Z"
merge_commit: "64b9d8056ec6ca4057595a74717b7a8af88896d0"
head: "feature/172-load-needed-release-parts"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/234"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,114]
version_set: null
release_runs: []
---

# PR #234: [#172] Load only the release run parts that an auto start needs

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T00:43:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/234

## Problem
`workflow-auto` read all of `.claude/skills/workflow-common/RELEASE.md` (25,735 bytes) at its start and
after each summary of the conversation. For a ticket that is not a release it needs only three parts of
it: "Record", Setup step 1 and step 9 of the release run.

## Change
- New file `RELEASE-RECORD.md` next to `RELEASE.md`. It holds the three parts, and the comment query that
  "Table as proof" uses. `workflow-auto` reads it at its start, in place of `RELEASE.md`.
- `RELEASE.md` has a pointer where each part was. The story of PR #24 in it is gone, as the comment on
  the issue asks. Its rule "with no new script" stays.
- The pointers follow: the index in `REFERENCE.md`, `workflow-auto`, `workflow-manual` Step 9,
  `EXPORT.md`, `docs/development.md`, the after-compaction hook in `.claude/settings.json` and its test.
- The index and the hook say where the parts are in a checkout that has no `RELEASE-RECORD.md`.

No plugin file changes, so this is not a release. More than 3 hand-written files change; the issue lists
them.

Tokens loaded (bytes / 4):

| | Before | After | Parts in `REFERENCE.md` instead (estimate) |
| --- | --- | --- | --- |
| `workflow-auto` start | 35,775 | 31,881 | 31,539 |
| `workflow-manual` start | 19,861 | 19,970 | 22,059 |

The parts were 3,679 bytes ("Record"), 3,871 bytes (Setup step 1) and 1,241 bytes (step 9).

Word diff of the move (`[-old-] {+new+}`, line breaks left out):

```text
moved blocks:
... three paths [-below-] {+of Setup step 2 in `RELEASE.md`+} are under `$WT_ROOT`,
... set by [-"Result":-] {+"Result" in `RELEASE.md`:+} `failed`, `waits` or
... fix [-("Result"),-] {+("Result" in `RELEASE.md`),+} it also needs
... run happened: [-"Where",-] {+"Where" in `RELEASE.md`,+} or a release
... the run {+(`RELEASE.md`)+} from the record,
... as "Table" {+in `RELEASE.md`+} says, with unfinished
... comment with [-the-] {+this+} query [-in "Table"-] (the owner's login,
... there are [-several).-] {+several), in all pages: `gh api --paginate repos/tmathura/copilot-plugin-cc/issues/<pr>/comments --jq '.[] | select(.user.login == "<owner login>" and ((.body | split("\n")[0] | rtrimstr("\r")) == "Release run vX.Y.Z")) | .id'` (the whole first line must match, so `v1.2.3` does not find `v1.2.30`).+} Read its body
... for each [-step in "Steps",-] {+step, 1 to 9,+} and the result

RELEASE.md without the moved blocks:
... stays there. {+"Record", Setup step 1 and step 9 of the release run are in `RELEASE-RECORD.md`.+} `workflow-manual` Step 9
... does it [-as in PR #24 ("Manual run (T083)"),-] with no new
... raw output. {+**Record.** The rules for the record are in "Record" in `RELEASE-RECORD.md`. Read that file before a run.+} **Setup.** {+1. Do "Setup step 1" in `RELEASE-RECORD.md`. Go on only when no release exists and this run claimed the version.+} 2. Write the
... off | {+| 9 The CI run on the merge commit | "Step 9 of the release run" in `RELEASE-RECORD.md` says |+} Judge each step
... that line, {+with the query+} in [-all pages: `gh api --paginate repos/tmathura/copilot-plugin-cc/issues/<pr>/comments --jq '.[] | select(.user.login == "<owner login>" and ((.body | split("\n")[0] | rtrimstr("\r")) == "Release run vX.Y.Z")) | .id'` (the whole first line must match, so `v1.2.3` does not find `v1.2.30`)-] {+"Table as proof" in `RELEASE-RECORD.md`+} (the `id` is
... by owner` [-("Record").-] {+("Record" in `RELEASE-RECORD.md`).+} This rule wins
```

Pointer search: `git grep -n 'RELEASE\.md' -- .claude docs/development.md tests/shared-settings.test.mjs scripts`.
Each hit that is left names a part that is still in `RELEASE.md` ("Release run", "Result", "Table",
"Publishing"), or names both files. No hit names the old place of "Record", Setup step 1, "Table as
proof" or step 9.

## Testing
Ran locally on Windows:
- `npm test`: 623 tests, 581 passed, 42 skipped, 0 failed, on the head of review round 2. After the last
  wording fix, `npm run test:short` (the same tests) passed.
- `npm run build`, `npm run check-version` and `claude plugin validate .`: passed.
- A script compared the moved text with `main`: the same, apart from the pointers in the word diff.

CI runs the tests on Ubuntu, macOS and Windows.

Not checked:
- No new `workflow-auto` session was started with the new files.
- No release run was done with the split files.

## Plan comparison

- Planned blind: Codex. Copilot's plan is missing: both calls stopped on its `rg` search tool (#215).
- Both agree on: a new file next to `RELEASE.md` for the three parts, not REFERENCE.md, because
  REFERENCE.md adds about 2,200 tokens to each manual start; a stub in `RELEASE.md` where each part was;
  the callers to change; about 4,000 tokens less for an auto start.
- Different: the name (`RELEASE-CHECKS.md` by Codex; `RELEASE-RECORD.md` by Claude, after the main
  part). Codex deletes the whole PR #24 sentence; Claude keeps its rule "with no new script" and removes
  only the story. Codex also changes the pointer in `docs/development.md`; Claude leaves it, because
  "Release run" stays in `RELEASE.md`.
- Codex would edit the pointers inside the moved text. Claude names the other file once in the intro, so
  the moved text stays the same byte for byte.
- Taken from Codex: trace the reads of each case (auto start, table proof, recovery, manual Step 9,
  export CI) after the change.
- Plan review (Codex and Copilot): 1 round, 8 findings, all confirmed and applied, none rejected. The
  moved text now names the other file at each pointer that crosses the split, so the moved text differs
  by these pointers only. "Table as proof" reads only two parts of `RELEASE.md`. A release run reads
  both files. The index covers a checkout with no `RELEASE-RECORD.md`. `docs/development.md` names the
  new file. The PR gives the counts, the word diff and the pointer search, and `npm test` runs.

loop ended: no finding changed a requirement or a contract

Dropped after planning: "Table as proof" reads two parts of `RELEASE.md` (from the plan review). In a
checkout with no release record, an auto start would then still load them, and a partial read could count
as a read of the whole file. The comment query moved instead.

## Review rounds
Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex needs-attention (1 wording finding, fixed), Copilot approve, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings:
- Codex: add a regression check that a start with a published version and no record needs no `RELEASE.md`: the rules are text that a session follows, so no test can run them, and a test of the wording would prove nothing.
- Codex: cover a second `gh` query failure in the table check: the rule for it is in the moved text and did not change, and there is no code to test.

PR review: 1 round, Copilot: no open issues, CodeRabbit: no actionable comments. Rejected findings: none.

## State
The change is complete. Nothing is left open. The next real release will be the first one that uses the
split files.

Closes #172

***

**Comment** by `coderabbitai[bot]`, 2026-12-23T00:43:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/234#issuecomment-7973821730

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>65bdb</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `65bdb`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"65bdb57f651a0ca6c5fc71db4e8b201b790e9b9a","coveredCommitId":"65bdb57f651a0ca6c5fc71db4e8b201b790e9b9a","kind":"reviewed"} -->

This change separates release-record guidance from release instructions and updates the workflows that reference it. No concrete merge-blocking issue remains; the reported checks passed, although the split has not yet been exercised in a fresh workflow session or release.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The release record rules, Setup step 1, table-proof instructions, and Step 9 guidance move from `RELEASE.md` to `RELEASE-RECORD.md`. Workflow instructions, the file index, development documentation, the SessionStart hook, and its tests are updated to reference the new file.

**Changes: Release guidance**

|Layer / File(s)|Summary|
|:---|:---|
|**Separate record instructions from release instructions** <br> `.claude/skills/workflow-common/RELEASE-RECORD.md`, `.claude/skills/workflow-common/RELEASE.md`|`RELEASE-RECORD.md` contains the record rules, pre-run instructions, Setup step 1, table-proof instructions, and Step 9 CI procedure. `RELEASE.md` points to the new file where this content was removed.|
|**Update workflow-auto release references** <br> `.claude/skills/workflow-auto/SKILL.md`, `.claude/settings.json`|The workflow and SessionStart hook use `RELEASE-RECORD.md` for record checks, setup, and post-merge CI guidance. `RELEASE.md` remains the reference for release-run instructions. The hook also describes the fallback for checkouts without `RELEASE-RECORD.md`.|
|**Update indexes and other workflow references** <br> `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-manual/pr-and-merge.md`, `.claude/skills/workflow-common/EXPORT.md`, `docs/development.md`, `tests/shared-settings.test.mjs`|The index, manual workflow, export guidance, development documentation, and settings tests point to the separated release-record instructions.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~20 minutes

<!-- change_assessment_commit:"65bdb57f651a0ca6c5fc71db4e8b201b790e9b9a" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p3","manual":false} -->
**Change:** Other
<!-- change_assessment_end -->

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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#172`] Load only the release run parts that an auto start needs" matches the main change. The PR moves release-run record content, Setup step 1, step 9, and the comment query from RELEASE.m… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | [`#172`] Requirements are coding and documentation-rule changes. At the reviewed head, `workflow-auto/SKILL.md` reads `RELEASE-RECORD.md` at its start and does not read `RELEASE.md` for a non-release ru… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | All changed files (`.claude/settings.json`, `.claude/skills/workflow-auto/SKILL.md`, `workflow-common/EXPORT.md`, `REFERENCE.md`, the new `RELEASE-RECORD.md`, `RELEASE.md`, `workflow-manual/pr-and-mer… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#172`] Load only the release run parts that an auto start needs" matches the main change. The PR moves release-run record content, Setup step 1, step 9, and the comment query from RELEASE.md into a new RELEASE-RECORD.md, so a non-release workflow-auto start loads less release material. The issue number prefix and the wording are specific and readable. The title does not name the new file, but it does not need to cover every detail.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

[`#172`] Requirements are coding and documentation-rule changes. At the reviewed head, `workflow-auto/SKILL.md` reads `RELEASE-RECORD.md` at its start and does not read `RELEASE.md` for a non-release run. `RELEASE.md` is read only for a release run, as `REFERENCE.md` "Reading these files" states. The record file holds "Record", Setup step 1 (with "Table as proof") and step 9, which are the three parts the issue names. Step 9 moved into the new file; the "Cleanup", "Table", "Result" and "Publishing" sections stay in `RELEASE.md`. The PR adds the "Table as proof" comment query to the record file. Setup step 1 needs that query to check proof, so an auto start that reads Setup step 1 also reads it. This is a justified dependency, not a broken requirement. Measurements are in the PR body: auto start 35,775 to 31,881 tokens (saving about 3,900, above the 2,000 threshold), manual start 19,861 to 19,970. The PR body gives a word diff showing moved rule text is unchanged except for pointers. The pointer search is reported. The index in `REFERENCE.md`, `workflow-auto`, `workflow-manual` Step 9, `EXPORT.md`, `docs/development.md`, the after-compaction hook in `.claude/settings.json` and `tests/shared-settings.test.mjs` are updated, per the diff summary. The PR reports `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` as passing. I did not run these commands. Test results come from the PR author's report.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

All changed files (`.claude/settings.json`, `.claude/skills/workflow-auto/SKILL.md`, `workflow-common/EXPORT.md`, `REFERENCE.md`, the new `RELEASE-RECORD.md`, `RELEASE.md`, `workflow-manual/pr-and-merge.md`, `docs/development.md`, `tests/shared-settings.test.mjs`) are pointer updates, the moved text, or the hook test that the issue lists. The PR's "Dropped after planning" note shows the query move was made to avoid partial reads of `RELEASE.md` in a non-release start, which connects it to the issue. No plugin file under `plugins/copilot/` changes. No unrelated change appears in the summary. Uncertainty: I read only `REFERENCE.md` and `workflow-auto/SKILL.md` at the head, not every changed hunk. The raw summaries describe the other files as pointer or text changes.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=234)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `223057fa-a53a-4e3f-8352-f25121472d5f`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 881e4bb1c854ba3f0860d549df1dc6c64726f126 and 65bdb57f651a0ca6c5fc71db4e8b201b790e9b9a.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 9</strong></summary>
<dl>
<dd>
<br>

* `.claude/settings.json`
* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/EXPORT.md`
* `.claude/skills/workflow-common/REFERENCE.md`
* `.claude/skills/workflow-common/RELEASE-RECORD.md`
* `.claude/skills/workflow-common/RELEASE.md`
* `.claude/skills/workflow-manual/pr-and-merge.md`
* `docs/development.md`
* `tests/shared-settings.test.mjs`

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


<!-- [left out: 15292 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-23T01:15:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/234#issuecomment-7974627662

workflow-auto: made draft

***

**Comment** by `tmathura`, 2026-12-23T01:15:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/234#issuecomment-7974628129

workflow-auto: waits for the owner

Reason: the required check `CI (macos-latest)` did not run. GitHub gave the job no macOS runner, two times in run 51211152185 ("The job was not acquired by Runner of type hosted even after multiple attempts"). No test failed. Ubuntu, Windows, CodeQL, Copilot and CodeRabbit are all fine, and both review loops have ended.

Decision needed: when to try again.

1. Recommended: rerun the macOS job later with `gh run rerun 51211152185 --failed`, then let the workflow finish the merge and the history export.
2. Merge the PR by hand after the macOS check is green.

Please answer with a comment that starts `decision:`, then remove the `question` label from #172. Only the owner's comment counts.

***

**Comment** by `tmathura`, 2026-12-23T08:22:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/234#issuecomment-7985335205

workflow-auto: resumed

The macOS check passed in the third attempt of run 51211152185.

***

**Review (COMMENTED, on commit `65bdb57f651a0ca6c5fc71db4e8b201b790e9b9a`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T00:45:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/234#pullrequestreview-6471245383

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified in the release-instruction extraction.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Reduces `workflow-auto` startup context by extracting only the release instructions it needs, without changing plugin runtime files.

**Changes:**
- Moves release-record checks and merge-commit CI guidance into `RELEASE-RECORD.md`.
- Updates workflow references and compaction guidance, including fallback paths for older checkouts.
- Reports roughly 3,900 fewer tokens per automatic startup.

| File | Description |
| ---- | ----------- |
| `tests/​shared-settings.test.mjs` | Updates hook-guidance assertions. |
| `docs/​development.md` | Documents the split release instructions. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Updates release instruction references. |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Replaces moved sections with pointers; removes historical anecdote. |
| `.claude/​skills/​workflow-common/​RELEASE-RECORD.md` | Contains the extracted startup-required instructions. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates the reading index and fallback guidance. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Redirects the merge-commit CI reference. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Loads the smaller release file at startup. |
| `.claude/​settings.json` | Updates after-compaction reading guidance. |
</details>

<sub>Review effort: Balanced</sub>
