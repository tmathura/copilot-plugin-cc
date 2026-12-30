---
kind: "pull"
number: 245
title: "[#244] Pause the macOS job in CI"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-23T20:03:44Z"
updated_at: "2026-12-23T20:17:37Z"
closed_at: "2026-12-23T20:17:31Z"
merged_at: "2026-12-23T20:17:31Z"
merge_commit: "4405a7a3fa67a62722eded20c32461959b4c0c3e"
head: "feature/244-pause-macos-ci-job"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/245"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,39]
version_set: null
release_runs: []
---

# PR #245: [#244] Pause the macOS job in CI

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:03:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/245

## Problem
GitHub often gives the job `CI (macos-latest)` no runner. The job then waits 15 minutes and is cancelled. It is a required check on `main`, so on 2026-12-23 it blocked #237, #238, #239, #240 and #242, which had no fault (#244).

## Change
- **`.github/workflows/pull-request-ci.yml`:** `macos-latest` is out of the matrix. CI runs on Ubuntu and Windows.
- **Ruleset on `main`:** `CI (macos-latest)` leaves the required checks when this PR merges. The other rules stay.
- **Texts that said CI runs on macOS:** the constitution (3.3.0 to 3.3.1), `README.md`, `docs/development.md` and the workflow `REFERENCE.md`. `docs/development.md`, step 10, says how to turn the job on again.

The plugin still has to work on macOS (constitution, Principle V), and its code and tests for macOS stay. No file under `plugins/copilot/` changes, so this is not a release. The constitution goes up as PATCH, because no principle is added, removed or changes meaning.

## Testing
On Windows: `npm ci --include=dev`, `npm run build`, `npm run test:short`, `npm run check-version` and `claude plugin validate .` ended with exit 0 on the final text. CI on this PR ran the two jobs of the new matrix, and no macOS job.

Not checked: macOS. From this change on, a defect that shows only on macOS is not found by CI.

## Plan comparison
There is no plan comparison. The owner asked for this small change directly, so no blind plans were written.

No option was dropped after planning.

## Review rounds
Review round (Codex, Copilot): 2 rounds, last result Codex `needs-attention` with one finding that was fixed (require the macOS check only after its job is on `main`), Copilot `approve`, ended because no finding changed a requirement or a contract. `code-review` did not run, because the change is five small text edits. Rejected findings:
- Copilot: `plan.md` and `tasks.md` of spec 005 still name the macOS job: the constitution says a merged spec folder is history and later work does not update it.

PR review: 3 rounds. Copilot: one finding in the first round (a ticket id in a code comment), fixed, and no open issues after it. CodeRabbit: not available (review rate limited). Rejected findings: none.

## State
The macOS job is off until someone turns it on again.

Closes #244

***

**Comment** by `coderabbitai[bot]`, 2026-12-23T20:03:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#issuecomment-8006968825

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 21 minutes.**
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
> - **Run ID**: `89dfa395-1852-4ca4-92bd-d1cca245a4b1`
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
> Reviewing files that changed from the base of the PR and between 3f1b8828ba3cf328cd51d0131e4bbb82574d5418 and 28c4d0942b95220b0eb51217da85a8f393f63b28.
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
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.github/workflows/pull-request-ci.yml`
> * `.specify/memory/constitution.md`
> * `README.md`
> * `docs/development.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=245)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `1fa5fac9c453766adc5c1bbd53788ae346540ce2`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T20:06:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#pullrequestreview-6486167514

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The workflow comment still includes `(#244)`, contrary to repository conventions reserving ticket IDs for commits and PRs rather than code comments.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Remove ticket ID from code comment](https://github.com/tmathura/copilot-plugin-cc/pull/245#discussion_r5038001001) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Pauses macOS CI to avoid runner shortages blocking merges, while preserving the plugin’s macOS support requirement.

**Changes:**
- Limits CI to Ubuntu and Windows.
- Aligns documentation and workflow guidance with the pause.
- Documents how to restore macOS CI.

| File | Description |
| ---- | ----------- |
| `README.md` | Updates current CI coverage. |
| `docs/​development.md` | Updates required checks and restoration instructions. |
| `.specify/​memory/​constitution.md` | Records the pause and bumps the constitution version. |
| `.github/​workflows/​pull-request-ci.yml` | Removes macOS from the CI matrix. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Aligns workflow guidance with remaining checks. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `1fa5fac9c453766adc5c1bbd53788ae346540ce2`)** by `tmathura`, 2026-12-23T20:08:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#pullrequestreview-6486190753

_(empty)_

***

**Review (COMMENTED, on commit `d086fc531762e3c61a6ba7657e3335490ec868bb`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T20:10:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#pullrequestreview-6486217515

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The main-branch ruleset change cannot be verified with available tools, so a maintainer must confirm that only CI (macos-latest) is removed from required checks and all other protections remain unchanged.

**No open issues** 🎉

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Remove ticket ID from code comment](https://github.com/tmathura/copilot-plugin-cc/pull/245#discussion_r5038001001)
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `28c4d0942b95220b0eb51217da85a8f393f63b28`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T20:15:42Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#pullrequestreview-6486279683

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The external main-branch ruleset change cannot be verified, requiring maintainer confirmation that only CI (macos-latest) is removed and all other required checks and protections remain unchanged.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>

***

**Review thread on `.github/workflows/pull-request-ci.yml` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-23T20:06:50Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#discussion_r5038001001

Please remove `(#244)` from this comment. `docs/conventions.md:31–33` explicitly keeps ticket IDs in commits and PRs rather than code comments; the explanation and restoration pointer can stay.

***

**Reply in the thread** by `tmathura`, 2026-12-23T20:08:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/245#discussion_r5038020876

Fixed in d086fc5: the ticket id is out of the comment.
