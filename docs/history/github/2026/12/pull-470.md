---
kind: "pull"
number: 470
title: "[#314] Read the release again when GitHub's list does not show it yet"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T12:21:33Z"
updated_at: "2026-12-30T12:29:29Z"
closed_at: "2026-12-30T12:29:24Z"
merged_at: "2026-12-30T12:29:24Z"
merge_commit: "61f14f12917ac59f6e04878e781b1b84e874e9bd"
head: "bugfix/314-read-late-release-again"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/470"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,55]
version_set: null
release_runs: []
---

# PR #470: [#314] Read the release again when GitHub's list does not show it yet

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T12:21:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/470

## Problem

Right after `gh release create`, the run reads the release from a call that lists all releases (#314). At v1.0.40 that call worked and printed nothing, although the release was there. By the rule, a good release then waits for the owner, and `/workflow-auto` stops.

## Change

No release.

- `RELEASE.md` "Result": after a create that ended with exit 0, an empty read is repeated, up to 6 reads with 10 seconds between them.
- After a create that failed, or whose end the run did not see, one empty read is the answer, as before. A draft, a tag on another commit and a call that fails twice keep their rules.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- Each case of the rule was read once by hand.

CI runs the tests on Windows and Linux.

Not checked: a real list that is late again; macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: one bullet in "Result" of `RELEASE.md` changes, only after a create that worked, with a fixed limit of reads, and `RELEASE-RECORD.md` stays as it is.
- Difference: the limit. Codex: 3 reads, 2 seconds apart. Copilot CLI: 3 reads, 5 seconds apart. The plan takes 6 reads, 10 seconds apart, because a release that waits stops a whole backlog run, and a minute costs little.
- Taken from the plan review: a read that fails does not count as one of the six (both); the tag check comes after the last read (Codex); only a create whose end this run saw counts (Copilot CLI).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex, Copilot CLI and `code-review` needs-attention, docs check approve, ended because no finding changed a requirement or a contract. Fixed: only the output of a call that works counts (Codex); two failures in a row end the reads, and the second try runs at once (Copilot CLI). Rejected findings: code-review: a session that is cut off in the wait can run the create again, and the release then waits for the owner: rare case: the wait is less than a minute long, the issue asks that the new reads hold only after a create that ended with success, and a release that waits for the owner loses nothing.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for 0678ee9 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 0678ee9): Copilot (GitHub) no open issues (review 6560101476)

## State

Nothing is left open.

Closes #314

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T12:21:42Z, https://github.com/tmathura/copilot-plugin-cc/pull/470#issuecomment-8220691849

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 27 seconds.**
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
> - **Run ID**: `f79b4b98-ef68-4dc5-bc9c-c15bd3c4c936`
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
> Reviewing files that changed from the base of the PR and between 8898eea7933b4688239611e72e93953bb6d3dab6 and 0678ee9a09c1cc424ee5ce82b74d02431f315b13.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 1</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-common/RELEASE.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=470)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `0678ee9a09c1cc424ee5ce82b74d02431f315b13`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T12:23:13Z, https://github.com/tmathura/copilot-plugin-cc/pull/470#pullrequestreview-6560101476

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the release-visibility retry documentation update.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Updates the release workflow to tolerate GitHub’s release list briefly lagging after a successful create, avoiding unnecessary owner intervention.

**Changes:**
- Allows up to six successful reads, waiting 10 seconds between empty results, after an observed successful create.
- Preserves existing rules for drafts, tag mismatches, failed calls, and failed or unobserved creates.

| File | Description |
| ---- | ----------- |
| `.claude/​skills/​workflow-common/​RELEASE.md` | Documents bounded retries for delayed release visibility. |
</details>

<sub>Review effort: Balanced</sub>
