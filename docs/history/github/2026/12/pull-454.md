---
kind: "pull"
number: 454
title: "[#250] Use the singular for one in the history pages"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T07:27:10Z"
updated_at: "2026-12-30T07:34:08Z"
closed_at: "2026-12-30T07:34:01Z"
merged_at: "2026-12-30T07:34:01Z"
merge_commit: "056d59255c84d59d4922a504fa95d916169fab16"
head: "bugfix/250-singular-for-one"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/454"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,54]
version_set: null
release_runs: []
---

# PR #454: [#250] Use the singular for one in the history pages

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T07:27:10Z, https://github.com/tmathura/copilot-plugin-cc/pull/454

## Problem

The history pages and one message of the export wrote a wrong plural for a count of one: "1 release runs", "1 new sensitive finds" (#250).

## Change

No release.

A small function, `countOf` in `scripts/history.mjs`, writes a count with its noun. The index line of each month uses it for merged changes, release runs and raw copies, and the message of the export uses it for new sensitive finds. `npm run history -- build` changed one line of `docs/history/README.md`.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- Two tests are new: the function with 0, 1 and 2, and an index with one of each. Two tests of `main` now ask for the singular, as the issue wants.

CI runs the tests on Windows and Linux.

Not checked: a real export with one new find; the tests use a stand-in for GitHub.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: one small function gives the singular for 1 and the plural for each other number. It is used in the index and in the message of the export.
- Difference: Copilot CLI and Codex leave the built pages to the next export. The plan builds them in this PR, because `npm test` fails while a built page is behind.
- Two present tests ask for "1 merged changes" and "1 new sensitive finds". They change, as the issue asks.
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied, but the one that no page may be built in this PR (Copilot CLI, see above).

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `approve`, Copilot CLI `needs-attention`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Copilot CLI: the heading Open of the current-state page still has the plural for a count of one: out of scope: the issue names the index line and the message of the export, and the State part of the PR text names this heading as left out.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for bde1eeb8 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head bde1eeb): Copilot (GitHub) no open issues (review 6556857513)

## State

The heading "Open" in `current-state.md` can still say "1 issues" or "1 PRs". The issue names only the index line and the message of the export.

Closes #250

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T07:27:16Z, https://github.com/tmathura/copilot-plugin-cc/pull/454#issuecomment-8213596793

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 46 minutes.**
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
> - **Run ID**: `d6fcdfac-4b47-4729-ae12-553578c7e61b`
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
> Reviewing files that changed from the base of the PR and between cdd99886d775d5d2542b02fd1e520e0f8ed5e5dd and bde1eeb8331340223e6bf37dc32c4354c18e16b7.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 3</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `docs/history/README.md`
> * `scripts/history.mjs`
> * `tests/history.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=454)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `bde1eeb8331340223e6bf37dc32c4354c18e16b7`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T07:28:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/454#pullrequestreview-6556857513

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No unresolved review issues remain in the change to singular and plural count labels.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR fixes #250 by correcting count labels in the plugin’s history index and export message. A count of one now uses the singular; zero and larger counts still use the plural.

**Changes:**
- Uses a shared formatter for counts of merged changes, release runs, raw copies, and new sensitive finds.
- Regenerates the history index and updates tests for counts of zero, one, and two.

| File | Description |
| ---- | ----------- |
| `tests/​history.test.mjs` | Tests the formatter and checks singular wording in the index and export log. |
| `scripts/​history.mjs` | Adds the count formatter and uses it in the index and export message. |
| `docs/​history/​README.md` | Regenerates the November entry with “1 release run.” |
</details>

<sub>Review effort: Balanced</sub>
