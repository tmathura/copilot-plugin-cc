---
kind: "pull"
number: 393
title: "[#179] Do not stop every later round on one malformed rejected entry"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T20:29:37Z"
updated_at: "2026-12-27T20:35:28Z"
closed_at: "2026-12-27T20:35:23Z"
merged_at: "2026-12-27T20:35:23Z"
merge_commit: "da971c3bdebb8b0ad84523fe9a34dd5961791680"
head: "feature/179-keep-malformed-rejected-entry"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/393"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: null
release_runs: []
---

# PR #393: [#179] Do not stop every later round on one malformed rejected entry

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T20:29:37Z, https://github.com/tmathura/copilot-plugin-cc/pull/393

## Problem

`collect-rejected.mjs` failed when one rejected finding was written with a list mark or an indent in front of it (#179). Round commits are never amended, so each later review round of that ticket failed too.

## Change

No release.

- `collect-rejected.mjs` sets such an entry into the right form and prints the whole list. It names the commit and the line, and ends with exit 3, which is not a failure. Nothing ends with exit 1 any more. After such an entry, any list item or record line (`not applied:` and the like) also ends it, so an open finding there is not printed as rejected. A nested list in its reason is cut for the same cause.
- `REVIEW-LOOP.md`, `REFERENCE.md` and `workflow-auto` say what the exit codes mean.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1010 tests, 966 pass, 0 fail, 44 skipped. One test is split in two, and eight are new for a list with other items in it. The tests that expected exit 1 now expect exit 3 with the full list, as the issue asks.

CI runs the tests on Windows and Linux.

Not checked: nothing more.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the collector repairs the form of a malformed entry, prints the whole list, names the lines on stderr and ends with exit 3. Exit 2 stays for bad arguments and git failures. The present tests on exit 1 change, as the issue asks.
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied: a `Rejected:` with no mark in front stays plain text (both); the PR body also takes the list on exit 3 (Codex).

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 4 rounds, last result Codex `needs-attention` (one repeat, rejected), Copilot `approve`, `code-review` one finding, rejected, ended because no finding changed a requirement or a contract. Rejected findings:

- code-review: a wrapped line of another item that starts with the word `rejected:` becomes an entry of its own: the issue asks to set an indented line right, and exit 3 names each such line with its commit.
- Codex: a correct entry right after a repaired one can lose a part of its reason at a list item: on purpose, because an open item right after it would be printed as rejected.
- Copilot, Codex: a line of only spaces, or plain text with no blank line before it, does not end an entry; the other record lines have no test of their own: git removes such spaces from a commit message, plain text continues an entry on `main` too, and the record lines are one pattern.
- code-review: an indent with tabs is counted by characters: the rule on the indent is gone since round 3.
- Copilot, code-review: a nested list in the reason of a repaired entry is cut: each rule on the indent let another open item through, and a shorter reason is safer than an open finding printed as rejected.
- code-review: a wrapped line of a reason that starts with a number or a dash by chance cuts the reason: rare, and exit 3 names the entry with its commit and line.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 738bf32 (review limit reached). Rejected findings: none.

## State

Known limit: only the mark, the indent and the case of `rejected:` are set right. The text after it is not checked. An item with no space after its mark, such as `-fixed:`, does not end the entry before it. Plain text with no blank line before it continues the entry, as on `main`.

Closes #179

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T20:29:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/393#issuecomment-8129769464

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 14 minutes.**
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
> - **Run ID**: `d82bcf8b-3944-4028-bc28-3c868e5e5030`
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
> Reviewing files that changed from the base of the PR and between 6ce8bd37dc6ce7ba046a569caa8cf49009ea904f and 738bf32b0880c08ebb95812ab882e5a016084812.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 5</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/collect-rejected.mjs`
> * `tests/collect-rejected.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=393)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `738bf32b0880c08ebb95812ab882e5a016084812`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T20:31:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/393#pullrequestreview-6523590912

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block the change to malformed rejected-entry handling.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Prevents malformed rejected entries from blocking later review rounds, addressing #179 without changing plugin runtime code or requiring a release.

**Changes:**
- Normalizes malformed entries, prints the collected list, and reports diagnostics with advisory exit 3.
- Documents continuing with stdout on exit 3 while retaining exit 2 for failures.
- Updates tests for normalization, complete output, and entry boundaries.

| File | Description |
| ---- | ----------- |
| `tests/​collect-rejected.test.mjs` | Tests repaired entries, output completeness, and boundaries. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Documents nonblocking exit 3 handling. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Clarifies collection for PR bodies. |
| `.claude/​skills/​workflow-common/​collect-rejected.mjs` | Repairs malformed entries and returns advisory exit 3. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Documents reporting diagnostics without holding the workflow. |
</details>

<sub>Review effort: Balanced</sub>
