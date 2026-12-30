---
kind: "pull"
number: 161
title: "[#160] Accept the release run table on the PR as proof"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-11-14T23:50:31Z"
updated_at: "2026-11-14T23:55:09Z"
closed_at: "2026-11-14T23:55:07Z"
merged_at: "2026-11-14T23:55:07Z"
merge_commit: "e00ab3a2df705f29fed56b1d3cf84b2b328bd049"
head: "feature/160-accept-release-run-table"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/161"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds"]
body_text: true
body_lines: [10,90]
version_set: null
release_runs: []
---

# PR #161: [#160] Accept the release run table on the PR as proof

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-14T23:50:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/161

## Problem

A release that was run and published on one machine stops `workflow-auto` on every other machine (#160).

The release run record `.claude/worktrees/release-run-X.Y.Z.md` is ignored by git, so it exists only in the checkout that did the run. The "A release exists" case of Setup step 1 in `REFERENCE.md` needs a finished record. A checkout with no record treats the release as "waits for the owner", stops, and creates a `waits` record that blocks each later run there.

Failing case: v1.0.26. On a second machine, `workflow-auto 158` stopped at its start check, although the release was not a draft, its tag was on the merge commit, and PR #157 had the owner's `Release run v1.0.26` table with nine steps, all `pass`.

## Change

Only workflow text changes. No contract, schema, CLI flag or infrastructure changes. It is not a release: only `.claude/` files change.

`.claude/skills/workflow-common/REFERENCE.md`, "Release run":

- Setup step 1, "A release exists": the case is now a list. A release that is not a draft, with its tag on the merge commit, needs no run when its record is finished (as before), when the run table on the PR is the proof (new), or when the version is 1.0.12 or lower (as before).
- New paragraph "Table as proof". It applies only when no run happened in this checkout: there is no record, or one with no paths, the result `waits` and no `hold:` line. The run finds the owner's `Release run vX.Y.Z` comment with the query that "Table" gives, reads its body, and takes it as proof when each step has a row and each row is `pass`. Any other table, or no comment, is no proof, and the release waits for the owner as before. When the table is the proof, the run writes nothing.
- "Record": a record with no paths and the result `waits` is finished when that case finds nothing to run for its version. The record is left as it is. This is the rule for the old v1.0.26 record: `workflow-auto` reads the records before its version check. A record that does not name its PR and merge commit is not finished. A `gh` call that fails twice makes the record count as not finished for that read, with the query error as the cause.
- The step that creates the hold record now says that the record names the PR and the merge commit.

`.claude/skills/workflow-auto/SKILL.md`:

- The start check passes the PR from its point 2 to the rule.
- The "Publish the release" row no longer lists every published release with no finished record as a reason to wait.

`workflow-manual` and `docs/development.md` need no change. They point to "Release run" and do not repeat the rule.

Not covered: two machines that start a release run for the same version at the same time.

## Testing

Ran locally, before each commit: `npm ci --include=dev`, `npm run build`, `npm test` (524 tests: 482 pass, 0 fail, 42 skipped), `npm run check-version`, `claude plugin validate .` and `git diff --check`. All passed. CI runs the same tests on Windows, macOS and Linux.

The change is text that a run follows, so no test covers it. A dry run of the new rule with the real `gh` calls, for v1.0.26:

- `gh release view v1.0.26`: not a draft.
- `git ls-remote origin refs/tags/v1.0.26`: the tag is on `23adb5b`, the merge commit.
- The "Table" query on PR #157 finds comment 6749475733. The same query for `v1.0.2` finds nothing.
- The comment body has rows for steps 1 to 9, each `pass`.

Not run: a full `workflow-auto` start on a second machine.

## Plan comparison

Codex and Copilot each wrote a plan from the issue text alone. Claude planned at the same time.

**Where the three plans agree**

- The rule changes in one place, Setup step 1 of "Release run" in `REFERENCE.md`. It reuses the comment query that "Table" already gives, takes the newest matching comment, and needs a `pass` row for each step.
- When the table is the proof, the run writes no record and no `hold:` line. A failed `gh` call gets one more try, then the run stops and writes nothing.
- The record scan in `workflow-auto` runs before the version check. So the old no-paths `waits` record needs its own rule, or it still stops the run.
- `workflow-auto` needs two edits: its start check passes the PR to the rule, and its "Publish the release" row no longer lists every published release with no finished record as a reason to wait.
- `docs/development.md` needs no change. Its "Release" section names the table on the PR and not the record.
- No new file or script, and no release.

**Where they differ**

- The old no-paths `waits` record. Copilot deletes it when the proof holds. Codex and Claude leave the file unchanged and stop counting it as a block. Taken: unchanged. "Record" says a record is never deleted, and only the owner may delete this kind. The rule is added to the definition of a finished record, so the record scan and Setup step 1 use the same test.
- `workflow-manual`. Codex adds a line that says to follow the "nothing to run" result. Copilot and Claude change nothing there. Taken: no change. Step 9 point 7 already does what "Release run" says, and a second copy of the rule would be a second place to keep in step.

**Taken from the blind plans**

- From Copilot: give the `gh api` command that reads the body of the comment, so the run does not guess it.
- From Codex: the list of cases to walk through as the check (a comment from another login or for another version, a newer comment with a failed step, a missing step, a draft release, a tag on another commit, a `gh` call that fails once and one that fails twice, and a record of a run that is not finished).

## Review rounds

Review round (`code-review`, Codex, Copilot): 5 rounds. Last result: Codex approve, Copilot approve, `code-review` approve (its 2 findings in round 5 were rejected). Codex and Copilot approved in each round with no findings. `code-review` found 8, 6, 6, 1 and 2 findings; 15 were fixed.

Rejected findings:

- `code-review`: nine `pass` rows can hide a run that is `unsure` because its cleanup did not close. Reason: the cleanup state is about leftover processes on the machine that did the run, and its record still blocks there. A release that exists was published by the run's own rule or by the owner by hand.
- `code-review`: the proof check adds two `gh` calls for each no-paths `waits` record at every record read. Reason: the calls are small reads, and a proof kept for the session can go stale and does not survive a summary of the conversation.
- `code-review`: a no-paths `waits` record of version 1.0.12 or lower cannot finish with no change by the owner. Reason: `main` does the same today, and the issue does not ask for it.
- `code-review`: the record check and `workflow-auto` can use different PRs for one version. Reason: one commit sets a version and the number is never used again, so both name the same commit and PR.
- `code-review`: the sentence after "The owner clears the hold" only points to "Record". Reason: wording only, from round 3 on; the rule lives once, in "Record".
- `code-review`: a record that is not finished because of a `gh` error still falls under the general rule that the owner finishes it by hand. Reason: wording only, from round 3 on; "Record" gives the `gh` error as its own case.
- `code-review`: "That stop is for Setup" suggests that `workflow-auto` goes on. Reason: wording only, from round 3 on; the sentence points to "Record", and `workflow-auto` says itself that it stops.

PR review: 1 round. Copilot: done, approval recommended, no findings. CodeRabbit: done, no actionable comments. No review thread.

Closes #160

***

**Comment** by `coderabbitai[bot]`, 2026-11-14T23:50:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/161#issuecomment-6886145601

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- recent_review_status_start -->

No actionable comments were generated in the recent review.

<!-- recent_review_status_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The release setup guidance now accepts a passing run table on the merged PR as proof for a qualifying existing release. The changes also revise no-path waits record completion and the conditions under which the workflow waits for the owner.

**Changes: Release completion**

|Layer / File(s)|Summary|
|:---|:---|
|**No-path waits record completion** <br> `.claude/skills/workflow-common/REFERENCE.md`, `.claude/skills/workflow-auto/SKILL.md`|A no-path `waits` record must name its PR and merge commit, and the release check must find nothing to run. Repeated release-query failures keep the record unfinished for that read. The publish wait condition also accounts for PR run-table proof.|
|**Existing release proof** <br> `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-common/REFERENCE.md`|The setup case receives the PR as well as the merge commit. A qualifying existing release can be complete when backed by a finished record, a passing run table on the merged PR, or version 1.0.12 or lower. The table rules specify comment selection and validation. Other cases wait for the owner.|

<!-- change_assessment_start -->


**Estimated code review effort:** 2 (Simple) | ~10 minutes

<!-- change_assessment_commit:"2b069821107a79585064a86ec6740e1e21c83e65" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<details>
<summary><strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-unassessed-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minimal</strong> · up to <code>2b069</code></summary>
<dl>
<dd>
<br>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **⚪ Minimal** · up to `2b069`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"2b069821107a79585064a86ec6740e1e21c83e65","coveredCommitId":"2b069821107a79585064a86ec6740e1e21c83e65","kind":"reviewed"} -->

This change updates release workflow instructions so a passing run table on the merged PR counts as proof. No remaining defects were found, and it is low risk to merge.
<!-- final_review_risk_end -->

</dd>
</dl>
</details>
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4</strong></summary>
<dl>
<dd>
<br>

|         Check name         |                                             Status                                             | Explanation                                                                                                                                                                                               |
| :------------------------ | :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|         Title check        | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The title "[`#160`] Accept the release run table on the PR as proof" matches the main change: the workflow instructions in REFERENCE.md and workflow-auto/SKILL.md now accept a passing release-run table … |
|     Linked Issues check    | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Directly linked issue `#160` has coding requirements in the workflow text. The PR description and the AI-generated summary for REFERENCE.md and SKILL.md describe each one: (1) Setup step 1 'A release ex… |
| Out of Scope Changes check | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | The PR changes only workflow instruction text in .claude/skills/workflow-common/REFERENCE.md and .claude/skills/workflow-auto/SKILL.md, as stated in the PR description and the summaries. Each change m… |
|      Description Check     | ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg) | Check skipped - CodeRabbit’s high-level summary is enabled.                                                                                                                                               |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#160`] Accept the release run table on the PR as proof" matches the main change: the workflow instructions in REFERENCE.md and workflow-auto/SKILL.md now accept a passing release-run table on the merged PR as proof when the local run record is missing. It references the linked issue `#160` and is specific and concise.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Linked Issues check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

Directly linked issue `#160` has coding requirements in the workflow text. The PR description and the AI-generated summary for REFERENCE.md and SKILL.md describe each one: (1) Setup step 1 'A release exists' now accepts a non-draft release whose tag is on the merge commit when the PR run table proves completion; (2) the 'Table as proof' paragraph reuses the 'Table' comment query, takes the newest matching comment by the owner, and requires a pass row for every step; failed, unsure, missing, unreadable, absent, or other-login cases keep the release waiting; (3) when the table is the proof, no record and no hold: line are written; (4) a no-paths waits record is finished when the proof holds, and it stays unchanged; (5) a gh failure gets one retry, then the run stops without writing a record; (6) an existing unfinished record still blocks; (7) workflow-auto's start check passes the PR and its 'Publish the release' row is narrowed. Non-coding items (manual dry run on a second machine) are not required. Limitation: the changed blobs could not be read in this checkout, so the verdict relies on the supplied PR evidence and summary, not on a direct read of the new text.

</dd>
</dl>
</details>

<details>
<summary><strong>Full details: Out of Scope Changes check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The PR changes only workflow instruction text in .claude/skills/workflow-common/REFERENCE.md and .claude/skills/workflow-auto/SKILL.md, as stated in the PR description and the summaries. Each change maps to a requirement of `#160` (Setup step 1, the Table-as-proof rule, the record rule, the gh retry rule, the record-creation wording, and the workflow-auto start check). The PR states that no contract, schema, CLI, infrastructure, release, or new file or script changes are made, and that workflow-manual and docs/development.md are left unchanged because they do not repeat the rule. No unrelated change is identified. Limitation: the diff text could not be read directly in this checkout, so this relies on the supplied PR evidence.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=161)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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
- **Run ID**: `90e74f3d-1da2-4e15-8cbc-e12ef57a7dca`

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 23adb5b5866d206cad037826c080a697a08070f4 and 2b069821107a79585064a86ec6740e1e21c83e65.

</dd>
</dl>
</details>

<details>
<summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 2</strong></summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/REFERENCE.md`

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


<!-- [left out: 13264 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `2b069821107a79585064a86ec6740e1e21c83e65`)** by `copilot-pull-request-reviewer[bot]`, 2026-11-14T23:52:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/161#pullrequestreview-5907968394

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of the updated workflow release-proof guidance.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This text-only PR prevents `workflow-auto` from blocking on releases completed on another machine by accepting the owner’s passing release-run table on the merged PR as proof.

**Changes:**
- Defines when a published release can use the PR table instead of a local record, while preserving release and tag checks.
- Allows eligible no-paths `waits` records to stop blocking without modifying them, and specifies query-error handling.
- Updates `workflow-auto` to pass the PR into the shared rule and recognize table-based proof.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Defines table-based proof, legacy waiting-record handling, and failure behavior. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Aligns startup and publishing instructions with the shared release rule. |
</details>

<sub>Review effort: Balanced</sub>
