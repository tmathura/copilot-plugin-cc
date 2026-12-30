---
kind: "pull"
number: 399
title: "[#192] Find the remote branch of a ticket on resume, and catch up first"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T23:51:08Z"
updated_at: "2026-12-27T23:57:48Z"
closed_at: "2026-12-27T23:57:42Z"
merged_at: "2026-12-27T23:57:42Z"
merge_commit: "0f8b29ff1f15c17c1c91735feb2ea7811ffd1768"
head: "feature/192-find-remote-branch-on-resume"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/399"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: null
release_runs: []
---

# PR #399: [#192] Find the remote branch of a ticket on resume, and catch up first

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T23:51:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/399

## Problem

A resume looked for the branch of a ticket only on this computer (#192). Work that was pushed from another computer was planned again. A worktree that was behind its branch on GitHub was found only when the push failed.

## Change

No release. Rule texts only.

- `resume.md` finds the branch by the ticket number, here and on GitHub, whatever its slug. A branch that is merged already, here and on GitHub, does not count. More than one name: stop and ask. It then always calls `workflow-branch`, which catches up, copies `.env` when it is missing, and installs the packages again.
- `workflow-branch` has the new section "Catch up with the remote". Commits that are only on GitHub are taken over with a fast-forward, which stops when it would replace an ignored file such as `.env`. Commits that are only here stay. When both sides have commits of their own, the run stops and asks.
- `workflow-auto` has a row for the last case: Not done.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1010 tests, 966 pass, 0 fail, 44 skipped. No test changed.
- Tried in a throwaway repo with a second clone: a branch that is only on the remote is found; behind (`0 1`) is fast-forwarded to `0 0`; ahead gives `1 0`; both gives `1 1`, and Git refuses the fast-forward. An ignored `.env` here, and a commit on GitHub that adds one: with the new option Git stops with exit 1 and keeps the file; without it Git replaces the file with no message.

CI runs the tests on Windows and Linux.

Not checked: a real resume from a second computer.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: look for the branch by its number, local and remote; the same name counts once; fast-forward when only the remote has commits; keep local commits; stop when both have some.
- They differ on tests. Copilot adds tests for words in the rule texts. The plan has none, as in the earlier workflow tickets.
- Taken from the plan review: a resumed worktree does the same step (both); every command runs in the ticket's worktree (both); the step comes before planning files are moved (both); a name that was found is taken as it is (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied. Rejected: the limit of 3 files (Codex): `workflow-auto` has no such limit, and the owner is asked in a run by hand.

loop ended: no finding changed a requirement or a contract

Dropped after planning: a resume that enters an existing worktree first and catches up there. It could read an old copy of the rules, and it skipped the install (early review, `code-review`).

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` no important findings, ended because no finding changed a requirement or a contract. Rejected findings: Copilot: the worktree can have another branch checked out than the one that is compared: `git worktree list` gives the path by the branch that is checked out there; Codex: a push or a deletion on GitHub in the seconds between the fetch and the lookup: a later push from here fails then and overwrites nothing; Codex: the fetch and the lookup of `workflow-branch` name no second try: as on `main`, and `workflow-auto` repeats a failed step skill once; Copilot: the catch-up names no fetch command: step 3 of the same skill is that fetch; Copilot: a fast-forward that fails for another reason is not covered: the last line of the section covers each failed command; Copilot: `workflow-branch` does not look for another slug: its callers look by the number first; Copilot: the quotes of the lookup pattern: the finding asks for no change.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for f56d594 (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #192

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T23:51:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/399#issuecomment-8133619626

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 3 minutes.**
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
> - **Run ID**: `a977dd1d-7572-46ca-aba9-c45a338fa0c4`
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
> Reviewing files that changed from the base of the PR and between 1a02d3c9712e1dc47a5651c41b34a89a9076f876 and f56d594f55f1b2e6f42cd76692acdba204047203.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 4</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-branch/SKILL.md`
> * `.claude/skills/workflow-manual/SKILL.md`
> * `.claude/skills/workflow-manual/resume.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=399)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `f56d594f55f1b2e6f42cd76692acdba204047203`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T23:53:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/399#pullrequestreview-6524522708

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the ticket-resume workflow rule updates.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates ticket-resume workflow rules to reuse work pushed from another computer and catch up before continuing. No plugin runtime or release changes.

**Changes:**
- Finds ticket branches locally and on `origin`, regardless of slug.
- Fast-forwards behind branches, preserves local commits, and stops on divergence.
- Routes resumes through branch setup and records blocked automatic runs as Not done.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Clarifies remote discovery and merged-branch filtering. |
| `.claude/​skills/​workflow-manual/​resume.md` | Finds local and remote branches and always invokes branch setup. |
| `.claude/​skills/​workflow-branch/​SKILL.md` | Adds catch-up rules and refreshes resumed worktree dependencies. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Marks divergent or ambiguous branch cases as Not done. |
</details>

<sub>Review effort: Balanced</sub>
