---
kind: "pull"
number: 293
title: "[#189] Stop a push when a change of the ticket is not committed"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T20:46:20Z"
updated_at: "2026-12-25T20:51:23Z"
closed_at: "2026-12-25T20:51:18Z"
merged_at: "2026-12-25T20:51:18Z"
merge_commit: "d911cb51ad7d55f0884544b5b27d95e5f7fde81e"
head: "bugfix/189-stop-pushing-unreviewed-work"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/293"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,71]
version_set: null
release_runs: []
---

# PR #293: [#189] Stop a push when a change of the ticket is not committed

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T20:46:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/293

## Problem

Check 4 of `workflow-pr` told the run to commit any change that was left, and then pushed that commit (#189). It came after the last review round and the last test run, so nobody saw it, and the PR could merge with it. The same check also failed on an untracked file that has nothing to do with the ticket, though a push sends only commits.

## Change

- `workflow-pr` never commits. A change that is not committed stops the push, and the report names each path. An untracked file that is not the ticket's is named, and the push goes on. When nobody can tell whose file it is, the push stops. On an export branch, each line stops it.
- `workflow-manual` Step 8 says what the caller does then. For its own work: run the checks, commit, and run a new review round before the push. For any other change: stop and ask. The PR review loop points to this rule. Under `workflow-auto` the ticket is Not done.
- The page step, the resume rule of the PR review loop and the round commit with `--allow-empty` no longer stop on an untracked file that is not the ticket's. A file in the planning folder always counts as the ticket's, because the review page can hold its text.
- Such a file still stops a commit that does not name it, a review of the working tree, and the merge, as on `main`. The report says so at the push.
- The record that an online reviewer is not available goes into the PR body with `gh pr edit`. Before, it went through `workflow-pr`, which could also push.
- When the bug test ran again only for the after-compaction hook or a merge of `main`, with the same result for each check, its committed report is put back, so that it does not stop the push.
- The commit of a review page that the skill built still pushes with no round.

What check 4 does in each state:

| State | `git status --porcelain --untracked-files=all` | Result |
| --- | --- | --- |
| A staged change | `M  code.js` | stop, named |
| An unstaged change | ` M code.js` | stop, named |
| An untracked file of the ticket | `?? <planning folder>/fix.md` | stop, named |
| An unrelated untracked file in a new folder | `?? other/deep/x.txt` | named, the push goes on |
| A committed review page | nothing | the push goes on |

Rule texts only, so this is not a release.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 732 tests, 689 pass, 0 fail, 43 skipped.
- In a throwaway repo, the output of the status command for each row of the table.

CI passed on Windows and Linux.

Not checked: a whole ticket with the new text. The macOS job is paused.

## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: check 4 of `workflow-pr` never commits; it reads `git status --porcelain --untracked-files=all`; a change of the ticket stops the push and is named; an unrelated untracked file is named and the push goes on; the caller commits the change and runs a review round first; the commit of the spec review page still pushes.
- Taken from the plan review: an unattended run holds the ticket, and does not repair it by itself (Codex); the other rules that would still stop on an unrelated untracked file get the same exception: the page step, the resume rule, the empty round commit, `workflow-commit` with a file list, and the tables of `workflow-manual` and `workflow-auto` (Codex, Copilot); the checks name `npm test` (Codex, Copilot).
- Rejected: an unrelated file that shows up while the review page is built should not stop the step (Codex): nobody can tell then whose file it is.
- Not taken: tests that look for words in rule texts. They only repeat the text.
- Plan review: 3 rounds, Codex and Copilot `needs-attention` in each. In round 3 both asked that only a page that the skill built is free of a review round; applied. The other findings are applied or rejected as above.

loop ended: no finding changed a requirement or a contract

Dropped in the review rounds: an exception at the merge for a file that is not the ticket's. The cleanup after the merge would fail on that file.

One point needed no change: `workflow-commit` step 3 lets the caller name a file as left out since #173, so the page step uses that.

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds, rounds 2 to 4 after the merge of `main`; last result Codex `needs-attention` (2 findings, 1 fixed), Copilot `needs-attention` (1 finding, rejected), `code-review` 2 findings (1 fixed), ended because no finding changed a requirement or a contract. Rejected findings: Codex: the marker of the review page can hide an edit of the owner: this rule is on `main` already, and it keeps a copy of the edit and names it. Codex: an export is pushed before `workflow-pr` looks at the tree: a push sends only commits, and `EXPORT.md` step 10 checks the tree before the merge. Codex: the round commit with `--allow-empty` should want a clean tree again: the agreed plan asks for this exception, and the caller has to name each file. Codex: a changed review page that was written by hand has no commit step: Step 6 gives `review.html` its own commit, before the new round. Copilot: a new file of the ticket that is on no list passes: a file that the ticket created fails the check, the list is only one way to know it, and a push sends only commits. code-review: no way forward when the owner wants to keep a file that is not the ticket's: the run asks, and the answer decides.
PR review: 1 round. Copilot: no open issues. CodeRabbit: not available for 6290428 (review limit reached). No finding was rejected.

## State

Nothing is left open.

Closes #189

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T20:46:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/293#issuecomment-8076057830

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 10 minutes.**
> 
> [Check out review usage here](https://app.coderabbit.ai/dashboard/review-capacity?orgId=0b20bd7d-0a87-4a0b-9360-a3dc3b53d982).
> 
> <details>
> <summary><strong>View limit details</strong></summary>
> <dl>
> <dd>
> <br>
> 
> **Limit details:** You’ve used the included review currently available.
> 
> [Learn how review limits work](https://docs.coderabbit.ai/management/rate-limits).
> 
> **Review configuration:**
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</strong></summary>
> <dl>
> <dd>
> <br>
> 
> - **Source mode**: Auto
> - **Repository**: Unavailable
> - **Branch**: Unavailable
> - **File**: No configuration file from this repository applied
> - **Commit**: Unavailable
> - **Layers**: Organization UI
> - **Review profile**: CHILL
> - **Plan**: Advanced
> - **Run ID**: `08eef560-4053-4c48-8540-71bc163b3948`
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</strong></summary>
> <dl>
> <dd>
> <br>
> 
> Reviewing files that changed from the base of the PR and between e5a6f377c70c76acf2a71c0975eaa311d8ed69d6 and 6290428608ac42c806d70fbff4ff3da2d58f8e34.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 11</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-commit/SKILL.md`
> * `.claude/skills/workflow-common/BUG-TRIAGE.md`
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/reviewers/coderabbit.md`
> * `.claude/skills/workflow-common/reviewers/copilot-github.md`
> * `.claude/skills/workflow-manual/SKILL.md`
> * `.claude/skills/workflow-manual/pr-and-merge.md`
> * `.claude/skills/workflow-pr/SKILL.md`
> 
> </dd>
> </dl>
> </details>
> 
> </dd>
> </dl>
> </details>

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=293)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

***

**Review (COMMENTED, on commit `6290428608ac42c806d70fbff4ff3da2d58f8e34`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T20:49:27Z, https://github.com/tmathura/copilot-plugin-cc/pull/293#pullrequestreview-6510283470

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The interdependent commit, review, push, and resume rules have not been exercised through a full ticket, requiring human end-to-end validation of safety gates and exception paths.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This rules-only PR prevents the ticket workflow from committing and pushing changes after the last review. Plugin runtime code is unchanged.

**Changes:**
- Stop pushes on uncommitted ticket changes while reporting unrelated untracked files.
- Define recovery through checks, commits and a new review round, preserving generated-page exceptions.
- Record unavailable reviewers without pushing and avoid report-only changes from equivalent bug-test reruns.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-pr/​SKILL.md` | Replace automatic commits with explicit push checks. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Clarify unrelated-file exceptions. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Define recovery after blocked pushes. |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-github.md` | Route unavailable-reviewer records through body edits. |
| `.claude/​skills/​workflow-common/​reviewers/​coderabbit.md` | Apply the same recording route for CodeRabbit. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Allow unrelated untracked files when resuming completed rounds. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Exclude known unrelated files from page processing. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Align review, recovery and body-edit rules. |
| `.claude/​skills/​workflow-common/​BUG-TRIAGE.md` | Restore committed reports after equivalent qualifying reruns. |
| `.claude/​skills/​workflow-commit/​SKILL.md` | Allow explicitly excluded untracked files for empty round commits. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Define unattended holds and unrelated-file exceptions. |
</details>

<sub>Review effort: Balanced</sub>
