---
kind: "pull"
number: 437
title: "[#132] Say which scripts Principle V covers"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T01:54:31Z"
updated_at: "2026-12-30T02:01:58Z"
closed_at: "2026-12-30T02:01:51Z"
merged_at: "2026-12-30T02:01:51Z"
merge_commit: "caaf9e556f4d43643e1a74180f0002eba3d146ad"
head: "feature/132-name-allowed-script-runtimes"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/437"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,56]
version_set: null
release_runs: []
---

# PR #437: [#132] Say which scripts Principle V covers

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T01:54:31Z, https://github.com/tmathura/copilot-plugin-cc/pull/437

## Problem

Principle V of the constitution allowed only bash for repo scripts, but the repo has Node tools and one Python tool (#132). So a reviewer could not tell if a new tool is allowed.

## Change

No release.

- Principle V says what repo tooling is, and which runtimes it can use: bash for shell commands, Node for programs, and Python for a tool that builds on Python's own libraries. PowerShell and fixed paths stay forbidden. The rule is for scripts that this repo writes, not for the managed scripts of Spec Kit.
- The constitution goes to 3.5.0, a minor step, because it now allows runtimes that it did not allow.
- `docs/conventions.md` points to Principle V. "Shell and paths" in `REFERENCE.md` agrees already, so it did not change.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1165 tests, 1121 pass, 0 fail, 44 skipped.
- Each script that this repo writes outside the plugin, each `run:` line of CI and each npm script was compared with the new text. All comply.

CI runs the tests on Windows and Linux.

Not checked: nothing more.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: bash for shell commands, Node for tools, Python only for a special need, no PowerShell and no fixed paths. The version goes to the next MINOR.
- Difference: Copilot CLI repeats the rule in `docs/conventions.md`. The plan points to the constitution, so the rule stands once.
- Taken from the plan review (Codex): the text says that it is for repo tooling and not for the code of the plugin, which calls `powershell.exe` on Windows; it covers the commands of the workflow and of CI too; it is two sentences; no sync report.
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: the words `it runs with uv`, because the tests run the page builder without `uv` on purpose. From an early review (`code-review`).

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex needs-attention, Copilot CLI approve, `code-review` approve, docs check approve, ended because no finding changed a requirement or a contract. Fixed in round 1: the date of the last amendment (Codex, Copilot CLI). Rejected findings: Codex: Principle V does not say if the shell that npm itself starts for a package script is allowed: by design: each package script of the repo starts one Node program and has no shell syntax, so it falls under Node for programs and runs the same in every shell; Codex: Principle V also covers a sh script that a test writes for its own run (tests/git.test.mjs:1014): by design: such a file is input of the test in a temp folder, not a script of the repo and not repo tooling.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for ecc8aba8 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head ecc8aba): Copilot (GitHub) no open issues (review 6554138702)

## State

Nothing is left open.

Closes #132

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T01:54:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/437#issuecomment-8206668006

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 38 minutes.**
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
> - **Run ID**: `6f418123-fd49-478e-97a4-466d06bcbda2`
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
> Reviewing files that changed from the base of the PR and between eb73665c146409f416eef3bd18ea31fe1bdbad05 and ecc8aba86b5ffb26f511db18562a09c2334644d1.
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
> * `.specify/memory/constitution.md`
> * `docs/conventions.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=437)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `ecc8aba86b5ffb26f511db18562a09c2334644d1`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T01:56:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/437#pullrequestreview-6554138702

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

There are no active review issues for the tooling-runtime documentation changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Clarifies which runtimes repository tooling may use, resolving #132 without changing plugin behavior or creating a release.

**Changes:**
- Defines tooling scope and permits Bash, Node, and narrowly scoped Python use.
- Preserves the ban on PowerShell and fixed paths; excludes managed Spec Kit scripts.
- Updates the constitution to 3.5.0 and aligns contributor guidance.

| File | Description |
| ---- | ----------- |
| `docs/​development.md` | Clarifies Bash wording in Spec Kit setup guidance. |
| `docs/​conventions.md` | Points to Principle V for tooling runtime rules. |
| `.specify/​memory/​constitution.md` | Defines scope and allowed runtimes; updates version and amendment date. |
</details>

<sub>Review effort: Balanced</sub>
