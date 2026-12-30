---
kind: "pull"
number: 461
title: "[#131] Run claude plugin validate in CI"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T09:42:44Z"
updated_at: "2026-12-30T09:58:32Z"
closed_at: "2026-12-30T09:58:27Z"
merged_at: "2026-12-30T09:58:27Z"
merge_commit: "f9e8a79b32c1110ea9075933dda5f7e915d0c3fb"
head: "feature/131-validate-plugin-in-ci"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/461"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,59]
version_set: null
release_runs: []
---

# PR #461: [#131] Run claude plugin validate in CI

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T09:42:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/461

## Problem

Constitution Principle VI asks that `claude plugin validate .` passes before a merge, but CI did not run it (#131). A person had to remember it.

## Change

No release.

- Each CI job runs `npx --yes @anthropic-ai/claude-code@2.1.358 plugin validate .` as its last step. It needs no login and gets no secret. The job keeps `contents: read`.
- The version is fixed. Dependabot does not read it, so a person must raise it. A comment in the workflow file says so.
- `docs/development.md` and the workflow reference say that CI runs it and where the version is set.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- The exact command ran with an empty home folder and no key: exit 0, 12 seconds with the download and 2 seconds without it.
- With a number as the name of the author in the plugin's manifest, the command fails and `npm run check-version` still passes.
- Trial in this PR: one commit put a number as the name of the author in the plugin's manifest, on purpose. In [its CI run](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52723608571), only the step "Validate plugin" failed, in both jobs, and it named `author.name`. The next commit took it back, and [the run after it](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52724889915) passed in both jobs. In that run the Windows job took 7 minutes 4 seconds and the Ubuntu job 2 minutes 13 seconds, with a limit of 10 minutes.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier). An outage of npm makes this step fail; that is a known limit.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: the check goes into the two required jobs, with a fixed version of Claude Code and no login. macOS stays off (#244), and the issue says why.
- Difference: both install the package for the whole machine. The plan runs it with `npx`, which needs one line less.
- Taken from the blind plans: the check of the plugin's own manifest (Codex); the sentence in `README.md` (Copilot CLI), now in "CI" in `docs/development.md`, because #128 moved that text there.
- Taken from the plan review: the broken manifest must fail this step and no earlier one, and its red commit is on purpose (Codex); the exact command is tried with no login (Codex); the reason for macOS stands in the issue (both).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `needs-attention`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the command for the root does not check the manifest of the plugin: wrong: with version 2.1.358 and a number as the name of the author it fails with exit 1 and names plugin.json, and a second call for the plugin folder gave the same result in each case that was tried; Copilot CLI: the command for the root does not check the manifest of the plugin: wrong: with version 2.1.358 and a number as the name of the author it fails with exit 1 and names plugin.json, and a second call for the plugin folder gave the same result in each case that was tried; Copilot CLI: nothing proves that the step needs no login, and the docs do not say that it needs npm: other: the PR text has the trial with an empty home folder and no key, the job gets no secret, and it names an outage of npm as a known limit; Copilot CLI: the step has no time limit of its own, and the reason for macOS and the time of the job are not recorded: by design: the job has a limit of 10 minutes, the issue has the reason for macOS, and the PR text gets the time from the trial.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for 6c11d926 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 6c11d92): Copilot (GitHub) no open issues (review 6558394432)

## State

Nothing is left open.

Closes #131

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T09:42:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/461#issuecomment-8216798937

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 36 minutes.**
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
> - **Run ID**: `8133deb5-becf-4446-8d1f-dd0331b868cb`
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
> Reviewing files that changed from the base of the PR and between 3bc5030f074c1ce4ede65b88c14fdf51bd5bee4b and 6c11d926453b3d83afbfe8612c3e05c87037259b.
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
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.github/workflows/pull-request-ci.yml`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=461)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `6c11d926453b3d83afbfe8612c3e05c87037259b`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T09:52:15Z, https://github.com/tmathura/copilot-plugin-cc/pull/461#pullrequestreview-6558394432

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for the CI plugin-validation change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Adds plugin validation to the existing CI jobs, enforcing the pre-merge check requested by #131. No release or runtime changes.

**Changes:**
- Runs Claude Code validation pinned to `2.1.358` on Ubuntu and Windows without login or secrets.
- Documents CI validation and manual version updates.
- Keeps macOS paused per #244.

| File | Description |
| ---- | ----------- |
| `docs/​development.md` | Documents CI validation and version maintenance. |
| `.github/​workflows/​pull-request-ci.yml` | Adds the pinned validation command as the final step. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates validation guidance to include CI. |
</details>

<sub>Review effort: Balanced</sub>
