---
kind: "pull"
number: 495
title: "[#492] Check types against the oldest supported Node version"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-31T10:35:43Z"
updated_at: "2026-12-31T10:43:09Z"
closed_at: "2026-12-31T10:43:01Z"
merged_at: "2026-12-31T10:43:01Z"
merge_commit: "130628b4aa51b54e928e7b11eadaee0afe0542a8"
head: "bugfix/492-node-types-oldest-supported"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/495"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: null
release_runs: []
---

# PR #495: [#492] Check types against the oldest supported Node version

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T10:35:43Z, https://github.com/tmathura/copilot-plugin-cc/pull/495

## Problem

The type check used the types of Node 25 (`@types/node` 25.9.13), but the plugin supports Node 22 and later, and CI runs on Node 22. So the type check accepted an API that Node 22 does not have.

## Change

`@types/node` goes to `^22.20.8`, the newest version for Node 22. `undici-types`, which it needs, goes to 6.21.0. npm wrote the change in `package-lock.json`. No other package changes, and no code changes.

This is not a plain revert of #469, because the version before it (25.9.9) is too new as well. Whether to raise the minimum Node version is a decision for #491.

Not a release: no file under `plugins/copilot/` changes.

## Testing

Run locally on Windows with Node 24:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files: 1248 tests, 1205 pass, 0 fail, 43 skipped.
- `npm ls`: `@types/node` 22.20.8, `undici-types` 6.21.0, `typescript` 7.1.2, which `main` has too.
- In throwaway copies: a planted file that imports `URLPattern` from `node:url`, which Node 22 lacks, passes the type check with the old types and fails it with the new ones.

CI runs the build and all tests with Node 22 on Ubuntu and Windows.

Not checked: the type check reads only the files that `tsconfig.prompt-mode.json` names and the files that they import. For the others, only a test on Node 22 can show a missing API.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: only `package.json` and `package-lock.json`, changed by npm, and the normal commands and CI as the proof.
- Added by Claude: a test of the effect in throwaway copies. A planted file that imports `URLPattern` from `node:url`, which Node 22 lacks, passes the type check with the types 25.9.13 and fails it with 22.20.8.
- Dropped: a plain revert of #469. It gives the types 25.9.9, which are too new as well.
- Taken from the plan review: the exact reach of the type check, what to do when it fails, and the checks of CI apart from the local ones.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result approve from all, no finding. Rejected findings: none.
PR review: 1 round (Copilot (GitHub): no open issues; CodeRabbit: not available for 4a686460 (review limit reached)). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-31, head 4a68646): Copilot (GitHub) no open issues (review 6573166351)

## State

Nothing is left open here. No test checks that the types match the oldest supported Node version. The `ignore` rule for Dependabot and `docs/development.md` hold that rule.

Closes #492

***

**Comment** by `coderabbitai[bot]`, 2026-12-31T10:35:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/495#issuecomment-8251554564

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 1 minute.**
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
> - **Run ID**: `95ea7abf-02dc-474a-a279-91bc589ab09b`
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
> Reviewing files that changed from the base of the PR and between 75115502e06bebb851583604b7b1d69ec046abe5 and 4a68646045f0b10e5db436a4c4278d08d0d77bd1.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `package-lock.json` is excluded by `!**/package-lock.json`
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
> * `package.json`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=495)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `4a68646045f0b10e5db436a4c4278d08d0d77bd1`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-31T10:37:24Z, https://github.com/tmathura/copilot-plugin-cc/pull/495#pullrequestreview-6573166351

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

There are no active review issues with the Node 22 typings and lockfile update.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Aligns type checking with Node 22, the plugin’s oldest supported Node version, addressing #492 without changing runtime code.

**Changes:**
- Changes `@types/node` to `^22.20.8`.
- Updates the lockfile to use `undici-types` 6.21.0; other package versions remain unchanged.

| File | Description |
| ---- | ----------- |
| `package.json` | Selects Node 22 typings. |
| `package-lock.json` | Locks the matching typings and `undici-types` dependency. |
</details>

<sub>Review effort: Balanced</sub>
