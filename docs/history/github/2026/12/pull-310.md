---
kind: "pull"
number: 310
title: "[#248] Hold the run while a release waits"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-26T02:41:39Z"
updated_at: "2026-12-26T03:23:50Z"
closed_at: "2026-12-26T03:23:46Z"
merged_at: "2026-12-26T03:23:46Z"
merge_commit: "229f69713a4f74e0f08d9d660be851490abd2b1d"
head: "feature/248-hold-run-while-release-waits"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/310"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,72]
version_set: null
release_runs: []
---

# PR #310: [#248] Hold the run while a release waits

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T02:41:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/310

## Problem

A release that waits for the owner must stop a backlog run, because later releases depend on it (#248). Three cases did not: the answer **Not now**, a fix ticket that could not be created, and a publish that a summary of the conversation cut off. A release of an older version could also take the "latest" mark from a newer one.

## Change

Rule texts only, no release:

- `RELEASE-RECORD.md`: a record has the new result `ready` (the run allows publishing, and the publish has not ended) and a `publish answer` line that holds the hash of the approved notes file. The hash is taken before the notes are shown. It is compared before a tag is made and right before the create, so other notes are never published. With these, the same session goes on with a publish that was cut off. It reads the release first, so nothing is published twice.
- `RELEASE.md`: **Not now**, and each failed step of the publish, set the record to `waits`. After the create, a read of the release and of its tag decide. The new step **Latest** compares the versions, and adds `--latest=false` when a newer version is published.
- `workflow-auto`: **Not now**, any other stop of "Publishing", and a fix ticket that could not be created stop the run. `workflow-ticket` does not run again for such a ticket, because GitHub can have made the issue although the answer was lost.
- `workflow-manual` writes the answer to the record. `docs/development.md` names the step **Latest** for a publish by hand.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 769 tests, 726 pass, 0 fail, 43 skipped. No test changed.

CI runs the tests on Windows and Linux.

Not checked: a real publish that is cut off, and a real release of an older version.
## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the release record gets the state `ready` and the owner's answer, so a session can go on after a summary. **Not now**, and a fix ticket that could not be made, stop a backlog run. An older version is published with `--latest=false`.
- Difference: Copilot kept `ready` after **Not now**. The plan sets `waits` at once, so that nothing publishes it later without a question.
- Taken from the plan review (Codex): a record with `checked by owner` is finished before the new rule is read; the releases are read with their drafts, because a draft can have the same tag; the check after the create decides, whatever its exit code was; a red CI run whose fix ticket is still being made gets no second ticket; a failed list sets `waits`; the manual steps point to the same list check.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Changed after planning: the answer line also holds the hash of the approved notes file (Codex, `code-review`).

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` no findings, ended because no finding changed a requirement or a contract. Rejected findings:

- Copilot: a resume can publish twice after a create whose answer was lost: GitHub refuses a second published release for the same tag, and the check after the create decides.
- Copilot: a record can go from `waits` back to `ready` and use an old answer: only the run that claimed the version writes `ready`, and no rule sets it again after `waits`.
- Copilot: the filter of **Latest** keeps drafts: tried with `gh`, it does not.
- Copilot: a release of another commit, or a draft with the same tag, can pass the check after the create: the tag check in the same step must show the merge commit, and GitHub allows one published release for a tag.
- Codex: the start of a run can stop on a waiting release before its history export: it is so on `main`, and the next export writes the history of every ticket.
- Codex: a mention of the version does not prove that the record is this session's own: it is so on `main`.
- Codex: a lost notes file voids the answer: the answer holds only for the text that was shown.
- Copilot: the hash of the notes file is not in the plan: without it, an answer can publish other notes (found by Codex and `code-review` in round 3).
- Copilot: a resume skips the tag check, and a `ready` record with no posted table is stuck: the tag steps follow **Latest**, and a table that is not posted gives `waits`.

PR review: 3 rounds. Round 1: Copilot 4 findings (3 fixed, 1 rejected); CodeRabbit: not available for 71c14c8 (review limit reached). Round 2: Copilot 3 findings (1 fixed, 2 rejected), CodeRabbit 1 finding (rejected). Round 3: Copilot no open issues; CodeRabbit: not available for 36aecfe (review limit reached). 4 and 1 local rounds on the fixes, each loop ended because no finding changed a requirement or a contract. Rejected findings:

- Copilot: two sessions that publish at the same time can both take the latest mark: on `main` each older release always becomes the latest one, and the issue does not ask for a lock between sessions.
- Copilot: the `awk` command finds a changelog entry by a prefix of the version: `main` has the same command, and the notes are checked and shown before they are published.
- Copilot: an export is missed when a summary comes right after **Not now**: the next export writes the history of every ticket.
- Copilot (local round): the compare steps do not name the hash command: the record says how its hash is made, and a wrong command only leads to one more question.
- CodeRabbit: an answer that is lost between the reply and its record is asked again: that is intended, because an answer counts only with the recorded hash of the text that was shown.

## State

Known limit: two sessions that publish in the same seconds can still leave the older version as the latest one.

Closes #248

***

**Comment** by `coderabbitai[bot]`, 2026-12-26T02:41:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#issuecomment-8082695507

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-normal-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Moderate</strong> · up to <code>d70d3</code>

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🟡 Moderate** · up to `d70d3`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"d70d3c826b13ea2f09b1cde9ddd8086864eae25f","coveredCommitId":"d70d3c826b13ea2f09b1cde9ddd8086864eae25f","kind":"reviewed"} -->

The release workflow now saves approval state, resumes publishing, and protects newer releases from losing latest status. One bounded interruption window can still cause a repeated approval question. The remaining functional issue is minor, but changes to automated publishing warrant moderate merge caution.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

Release workflow instructions now record publish answers and checked-notes hashes, resume eligible publishing, verify release creation, and prevent older releases from taking the latest mark. Automation rules also stop backlog runs when a release waits or a fix ticket cannot be created.

**Changes: Release flow**

|Layer / File(s)|Summary|
|:---|:---|
|**Record state and resume** <br> `.claude/skills/workflow-common/RELEASE-RECORD.md`|The record adds the `ready` result, a publish answer, and a checked-notes hash. Pre-run instructions use these values to resume publishing or set the result to `waits`.|
|**Publishing state and release checks** <br> `.claude/skills/workflow-common/RELEASE.md`|Publishing instructions define release results, compare versions before creation, check the notes hash, and verify the created release and tag.|
|**Workflow stop and manual publish rules** <br> `.claude/skills/workflow-auto/SKILL.md`, `.claude/skills/workflow-manual/pr-and-merge.md`, `docs/development.md`|Automation stops the run for waiting releases and incomplete fix-ticket creation. Manual publishing records the owner's answer. Development instructions include the Latest check.|

<!-- change_assessment_start -->






**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"d70d3c826b13ea2f09b1cde9ddd8086864eae25f" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  Owner->>Workflow manual: Choose Publish or Not now
  Workflow manual->>Release record: Record publish answer
  alt Owner chooses Not now
    Workflow manual->>Release record: Set result to waits
    Workflow auto->>Backlog run: Stop early and list release under For you
  else Owner chooses Publish
    Workflow->>GitHub Releases: Check releases and compare versions
    Workflow->>GitHub Releases: Create release with applicable latest setting
    Workflow->>GitHub Releases: Read created release
    Workflow->>Git tag: Verify tag points to merge commit
  end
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
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#248`] Hold the run while a release waits" matches the main change. The PR makes a waiting release stop the backlog run (Not now answers and failed fix-ticket creation stop the run, and wai… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#248`] Hold the run while a release waits" matches the main change. The PR makes a waiting release stop the backlog run (Not now answers and failed fix-ticket creation stop the run, and waiting releases are listed under "For you"), which the title describes. It is specific and concise, and it names the issue number. It does not mention the ready result, publish answer hash, or --latest=false change, but the task allows a title to cover only the primary change.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=310)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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


<!-- [left out: 10748 characters of encoded text] -->

<!-- internal state end -->

***

**Review (COMMENTED, on commit `71c14c8011ea955aa7124fc7d2324e3140084836`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T02:46:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6511945237

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The release workflow can publish notes the owner never approved and let an older concurrent release displace a newer one as Latest.

<details open>
<summary><strong>4 open issues</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Bind approval to the previewed notes hash](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446941) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Serialize release checks and creation to prevent stale Latest](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446953) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Stop and report when fix ticket creation is pending](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446968) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Honor recorded refusal after compaction](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446983) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

This documentation-only PR updates the Copilot plugin’s release workflow so a release waiting for the owner holds the backlog (#248). It does not change plugin runtime code.

**Changes:**
- Stop the backlog when the owner defers publishing or a release fix ticket cannot be confirmed.
- Record when a release is ready and save the approved notes hash so publishing can resume after a conversation summary.
- Check for newer published versions before deciding whether to mark a release as **Latest**.

| File | Description |
| ---- | ----------- |
| `docs/​development.md` | Adds the **Latest** check to hand publishing. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Records publish approval or marks the release as waiting. |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Defines publish outcomes, version checks, and post-publish verification. |
| `.claude/​skills/​workflow-common/​RELEASE-RECORD.md` | Adds the `ready` state, notes hash, and recovery steps. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Stops the backlog on waiting releases and avoids retrying uncertain fix-ticket creation. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `tmathura`, 2026-12-26T03:08:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512032513

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `tmathura`, 2026-12-26T03:08:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512032662

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `tmathura`, 2026-12-26T03:08:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512032794

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `tmathura`, 2026-12-26T03:08:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512032927

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `coderabbitai[bot]`, 2026-12-26T03:11:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512046142

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /><img width="37" height="16" alt="Minor" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/minor.svg" /></picture></sub> · 1</summary>

<dl><dd>

<ol>
<li>Preserve an approved answer across compaction before the record write.<!-- actionable-inline:ceb2b7c2404efd8a9412514781bd40bf3a0a174f7feb7a10188c7f0f1b8ba068 --></li>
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
- **Run ID**: `16965da6-fd5f-4146-9dd0-c041d423d6c7`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 04984c37bb68d3d3aa68ea4f3f88279693615ec0 and d70d3c826b13ea2f09b1cde9ddd8086864eae25f.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 5</summary>
<dl>
<dd>
<br>

* `.claude/skills/workflow-auto/SKILL.md`
* `.claude/skills/workflow-common/RELEASE-RECORD.md`
* `.claude/skills/workflow-common/RELEASE.md`
* `.claude/skills/workflow-manual/pr-and-merge.md`
* `docs/development.md`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=d778efbc-aed4-4004-9bc0-56e01e29159b attempt=58157312-ebe1-4eaa-8010-b0b5c5291dc7 batch=1/1 -->

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `tmathura`, 2026-12-26T03:13:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512050712

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `coderabbitai[bot]`, 2026-12-26T03:13:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512051488

_(empty)_

***

**Review (COMMENTED, on commit `d70d3c826b13ea2f09b1cde9ddd8086864eae25f`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T03:13:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512052125

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

Git’s line-ending normalization can let release notes pass verification even when the bytes sent for publishing differ from the approved preview.

<details open>
<summary><strong>3 open issues</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Hash release notes without Git line-ending filters](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539160) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Match the full version heading when extracting changelog notes](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539186) · New
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Complete pending export and report before stopping on resume](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539199) · New
</details>

<details>
<summary><strong>4 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Serialize release checks and creation to prevent stale Latest](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446953)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Bind approval to the previewed notes hash](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446941)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Honor recorded refusal after compaction](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446983)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Stop and report when fix ticket creation is pending](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446968)
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `36aecfe0f4415d5676776ac51a8d9a56fd02e825`)** by `tmathura`, 2026-12-26T03:17:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512069538

_(empty)_

***

**Review (COMMENTED, on commit `36aecfe0f4415d5676776ac51a8d9a56fd02e825`)** by `tmathura`, 2026-12-26T03:17:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512069654

_(empty)_

***

**Review (COMMENTED, on commit `36aecfe0f4415d5676776ac51a8d9a56fd02e825`)** by `tmathura`, 2026-12-26T03:17:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512069776

_(empty)_

***

**Review (COMMENTED, on commit `36aecfe0f4415d5676776ac51a8d9a56fd02e825`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-26T03:22:40Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#pullrequestreview-6512087984

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Human review is needed to assess whether manual, resumed, and hand-published releases handle verification and recovery consistently without blocking the backlog.

**No open issues** 🎉

<details>
<summary><strong>3 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/high-v2-light.png" alt="High severity" width="62" height="18" align="texttop"></picture> [Hash release notes without Git line-ending filters](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539160)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Complete pending export and report before stopping on resume](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539199)
- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Match the full version heading when extracting changelog notes](https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539186)
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-26T02:46:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446941

If the notes change while the owner is reading the preview, hashing them after **Publish** can bind the approval to text the owner never saw. Hash the checked notes before showing them and save that hash with the answer. Require the file to match immediately before `gh release create` in `RELEASE.md:238`, on both the initial and resumed paths.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:08:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058522353

Fixed. The hash is taken before the text is shown. It is compared before a tag is made and once more right before the create, also on a resume.

***

**Review thread on `.claude/skills/workflow-common/RELEASE.md` line 176 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-26T02:46:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446953

The release claim is per version, so two publishers can overlap. If the older publisher runs **Latest**, then the newer publisher finishes while the older one is checking or pushing its tag, the older create still omits `--latest=false`. [GitHub defaults `make_latest` to true](https://docs.github.com/en/rest/releases/releases#create-a-release), so it can move Latest backward even though the newer release already exists at create time. Serialize the list-through-create sequence across the manual and automatic publish paths so the decision cannot go stale between those steps.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:08:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058522467

Rejected. On `main` every older release becomes the latest one, always. This change narrows that to two releases that are published in the same seconds. The issue does not ask for a lock between sessions.

***

**Review thread on `.claude/skills/workflow-auto/SKILL.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-26T02:46:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446968

When the release record says `fix ticket: creating` with no issue number, this paragraph still tells the backlog to run that ticket or a one-ticket run to create it again. Report the pending fix under “For you” and stop without creating or scheduling a ticket. Report red CI on the history export separately; the pending marker only covers the release merge.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:08:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058522607

Fixed. A record that says `fix ticket: creating` with no number gives no second ticket: the row "Publish the release" stops the run and lists the release under "For you".

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-26T02:46:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058446983

If compaction happens after the owner answers **Not now** but before `waits` is written, the record is still `ready` with no answer line. This branch asks again even when the summary clearly records the refusal for this release. Honor a refusal that matches this version and merge commit, set `waits`, and take the existing export-and-stop path.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:08:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058522703

Fixed. **Not now** in the summary is looked at first. It removes the answer line and sets `waits`, with no question.

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` line 62 (resolved)** by `coderabbitai`, 2026-12-26T03:11:58Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058533881

<!-- coderabbit-ai-generated:v1 -->

**<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/amber-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Minor** · **Functional Correctness** · **Low value**

**Preserve an approved answer across compaction before the record write.**

If compaction occurs after the owner answers **Publish** but before `publish answer` is written, this path rebuilds the notes and asks again—even when the summary retains the explicit answer. Publishing remains gated, but this misses the stated resume-without-reasking goal.

Make recording the answer the first record action after the reply. Coordinate the resume rules here and in `RELEASE.md` so a retained explicit **Publish** answer can substitute for the missing line only when the notes still match the hash shown for approval; otherwise, ask again. Keep `publish answer` itself conditional on receiving approval.

<!-- fingerprinting:phantom:triton:okapi -->

<!-- cr-indicator-types:potential_issue -->

<!-- cr-comment:v1:d1096611efcf1fe0d623b6bf -->

<!-- This is an auto-generated comment by CodeRabbit -->

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:13:09Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058537889

Rejected. When a summary comes between the answer and its line in the record, the workflow asks once more, and nothing is published without an answer. That is intended: a publish answer counts only with the recorded hash of the text that was shown. A summary is not a safe place to take the answer from.

***

**Reply in the thread** by `coderabbitai`, 2026-12-26T03:13:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058538569

<!-- coderabbit-ai-generated:v1 -->

@tmathura Understood. The recorded hash links the owner’s answer to the notes shown. A summary is not a safe substitute, so asking again is intentional. I withdraw the finding.

<!-- <review_comment_withdrawn> -->

Review thread resolved.

<sub><i>You are interacting with an AI system.</i></sub>

<!-- This is an auto-generated reply by CodeRabbit -->

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-26T03:13:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539160

With Git’s line-ending conversion enabled, `git hash-object` can give the checked notes and a file with different line endings the same hash, even though `gh release create --notes-file` reads the file as supplied. Use `git hash-object --no-filters` for the preview hash, the resume check, and both checks before publishing.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:17:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058554305

Fixed. The hash is taken with `--no-filters`, so a change of the line ends changes it too.

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` line 61 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-26T03:13:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539186

If the changelog now contains `1.0.130` above `1.0.13`, rebuilding notes for `1.0.13` can pick up the newer entry because the extractor matches a prefix. In `RELEASE.md:229`, match the entire literal `### X.Y.Z` heading instead.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:17:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058554413

Rejected. The command is the same on `main`. It needs an older version that is published after ten or more newer ones, and the notes are checked and shown before they are published. The issue does not ask for a change of it.

***

**Review thread on `.claude/skills/workflow-common/RELEASE-RECORD.md` line 67 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-26T03:13:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058539199

If the conversation is summarized after **Not now** is saved as `waits` but before the history export, `workflow-auto` can take the generic stop path and skip the export. On resume, finish the current release’s pending export and report before stopping. Later sessions should still stop on that record before taking another ticket.

***

**Reply in the thread** by `tmathura`, 2026-12-26T03:17:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/310#discussion_r5058554529

Rejected. An export that is missed after a stop is not lost: the next export writes the history of every ticket. `main` has the same case for each release that waits.
