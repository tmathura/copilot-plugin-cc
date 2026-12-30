---
kind: "pull"
number: 289
title: "[#286] Skip a rate-limited CodeRabbit in the review poll"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T18:40:20Z"
updated_at: "2026-12-25T18:45:40Z"
closed_at: "2026-12-25T18:45:36Z"
merged_at: "2026-12-25T18:45:36Z"
merge_commit: "f59613b688fd835d293206717bdae5746ae384ff"
head: "feature/286-skip-rate-limited-coderabbit"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/289"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,53]
version_set: null
release_runs: []
---

# PR #289: [#286] Skip a rate-limited CodeRabbit in the review poll

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T18:40:20Z, https://github.com/tmathura/copilot-plugin-cc/pull/289

## Problem

CodeRabbit gives this repo one free review an hour, and each ticket needs at least two. When the reviews are used up, CodeRabbit does not review the head, but the workflow waited for it: the poll had no option to leave it out, and the rule said to wait for the time that CodeRabbit gives (#286). On PR #285 that was 44 minutes, while CI had passed and Copilot had no open issue.

## Change

- `poll-reviews.mjs` ends with the new exit code 5 when CodeRabbit has reached its review limit on the head: its check run is completed, neutral, and has the title "Review rate limited". It does not do so while a new CodeRabbit review runs.
- The new option `--no-coderabbit` waits for Copilot only. The check for a dropped Copilot request stays on. Both `--no-` options together are bad arguments (exit 2).
- `reviewers/coderabbit.md` holds the rule: a limited CodeRabbit is skipped for that head, and the PR body names it as not available. When Copilot is not available for the head either, the workflow waits for the limit to end, so that an online reviewer still reads each head. The other workflow files point to that rule.
- The merge check accepts a `CodeRabbit` check that shows `skipping` only when its run has the title of the limit and the PR body has the record for it.

No file of the plugin changes, so this is not a release. The new exit code and option are for the workflow only.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files of `npm test`, run in parallel: 732 tests, 689 pass, 0 fail, 43 skipped.
- The poll on the head of PR #285, where CodeRabbit was limited: exit 5, and exit 0 with `--no-coderabbit`. On this PR, where CodeRabbit was limited too: exit 5 at once.

CI runs the tests on Ubuntu and Windows.

Not checked: a limit that ends while the poll runs, and the wait for CodeRabbit when Copilot is not available, on a real PR. The macOS job is paused.

## Plan comparison

- **Agree:** Codex, Copilot and Claude all add `--no-coderabbit` next to `--no-copilot`, refuse both together, keep the check for a dropped Copilot request, and put the full rule in `reviewers/coderabbit.md`.
- **Differ:** Codex and Copilot read the check run before the poll, and again for a limit that shows later. The merged plan lets the poll report the limit itself, with a new exit code 5, so both cases have one answer and no wait for the timeout. Copilot names a simpler option, a poll that skips a limited CodeRabbit by itself. It is not taken, because the skip would then not be visible in the record.
- **Taken from the plan review (3 rounds, ended because no finding changed a requirement or a contract):** with the option, no read that only CodeRabbit needs; exit 5 for a limit that shows during the poll; no exit 5 while a new review runs; the rule for a limit when Copilot is not available; the merge check accepts the `skipping` check of a limited CodeRabbit.
- **Rejected:** Codex: the owner can still treat the last online reviewer as unavailable after timeouts: that is the owner's decision, as on `main`. Codex: check the limit before `@coderabbitai review` on a paused PR: the poll finds it at its first check, and the comment does no harm. Codex: a first limit in the middle of a poll with `--no-copilot` costs up to 30 minutes: a rare case, stated as a limit. Codex: an old "Currently processing" comment can hide the limit: the present done rule reads the same comments. Copilot: exit 5 also for the older commit status: the issue names the check run as the sign.

Dropped after planning: nothing.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex needs-attention, Copilot needs-attention, `code-review` 2 findings, ended because no finding changed a requirement or a contract. Fixed: three gaps in the rule texts in round 1; in round 2 the check for the limit by hand, which could take an old limit for a missing review, and a needless check before a poll. Rejected findings: Copilot: an old limited run wins over a newer completed run: the default list of GitHub holds only the newest run of a head (checked on 9 heads). `code-review`: a head that CodeRabbit reviewed after the limit still shows `skipping`: the new run replaces the limited one in that list (checked on 7 heads).
PR review: 1 round. Copilot: no open issues. CodeRabbit: not available for 7b8592a (review limit reached). No finding was rejected.

## State

Ready to merge. Known limit: the older form of the limit, only a commit status, gives no exit 5. The poll then ends with its timeout, and the rule says to look for the limit first.

Closes #286

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T18:40:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/289#issuecomment-8073682233

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 11 minutes.**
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
> - **Run ID**: `c87cd776-f689-4234-a8fa-efdcec4c36d0`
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
> Reviewing files that changed from the base of the PR and between 397e420f25a9a2e894bfcac67516ee0c68bccd8d and 7b8592a7eb796f5eb879d9c33d025049c93c17c3.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 9</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-common/EXPORT.md`
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/poll-reviews.mjs`
> * `.claude/skills/workflow-common/reviewers/coderabbit.md`
> * `.claude/skills/workflow-common/reviewers/copilot-github.md`
> * `.claude/skills/workflow-manual/pr-and-merge.md`
> * `tests/poll-reviews.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=289)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `7b8592a7eb796f5eb879d9c33d025049c93c17c3`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T18:42:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/289#pullrequestreview-6509719639

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the workflow update for handling CodeRabbit rate limits.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates the review workflow so a rate-limited CodeRabbit does not block a head reviewed by Copilot. Plugin runtime files are unchanged.

**Changes:**
- Adds exit code 5 for CodeRabbit rate limits and `--no-coderabbit` for Copilot-only polling.
- Aligns skip, retry, recording, and merge rules across workflows.
- Adds tests for limit detection, skip behavior, and invalid option combinations.

| File | Description |
| ---- | ----------- |
| `tests/​poll-reviews.test.mjs` | Tests rate-limit and skip behavior. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Allows documented rate-limit checks at merge. |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-github.md` | Handles Copilot unavailability after a CodeRabbit skip. |
| `.claude/​skills/​workflow-common/​reviewers/​coderabbit.md` | Defines rate-limit skip and retry rules. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates CodeRabbit availability guidance. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Routes exit 5 to rate-limit handling. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Adds limit reporting and Copilot-only polling. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Aligns export review handling. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Aligns automatic workflow with the skip policy. |
</details>

<sub>Review effort: Balanced</sub>
