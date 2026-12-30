---
kind: "pull"
number: 379
title: "[#354] Stop a test when a git command of its setup fails"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T13:51:45Z"
updated_at: "2026-12-27T13:56:45Z"
closed_at: "2026-12-27T13:56:41Z"
merged_at: "2026-12-27T13:56:41Z"
merge_commit: "17bf73c6218f0b1ecfbeef263b8e54c36cabfbf0"
head: "bugfix/354-stop-on-failed-test-setup"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/379"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: null
release_runs: []
---

# PR #379: [#354] Stop a test when a git command of its setup fails

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T13:51:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/379

## Problem

The Windows CI job of PR #353 failed once in `tests/git.test.mjs`, "a junction or folder link to a git-ignored folder in the repo leaks no name or text" (#354). That PR changes only history files. A `git add` in the setup of the test had not worked, but the test dropped its result, went on, and failed later in a check on something else. The log does not say why git failed.

## Change

Only files in `tests/` change, so this is not a release.

- `tests/git.test.mjs`: 94 setup calls of git use the helper `git()`, which checks the exit code. The arguments, the folder and the order are the same.
- `tests/helpers.mjs`: the seven calls in `initGitRepo` do the same. `git()` shows git's error text. When that is empty, it shows the normal output, and when git did not start, that error.
- `tests/helpers.test.mjs`: one new test for the error text.
- A call stays as it is when the test reads its result, when it needs input or variables, or when it can fail by design.

This makes the cause visible the next time. It does not explain the failed `git add` in CI.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 957 tests, 913 pass, 0 fail, 44 skipped.
- In a copy, with a wrong file name in the first `git add` of the test above: the test stops at that line and shows `fatal: pathspec '.gitignore-wrong' did not match any files`.

CI runs the tests on Windows and Linux.

Not checked: the cause of the failed `git add`; macOS (the owner paused that CI job earlier); `git()` when git does not start.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `run` returns the result and checks nothing, so a failed `git add` or `git commit` of a set-up goes unseen. Each set-up call becomes a call of the helper `git(repo, ...args)`, which exists, also the seven calls in `initGitRepo`. Calls whose result is read, or that may fail by design, stay. No retry and no wait.
- Different: Claude first wanted `run` to check git itself. The change is smaller, but each call that fails by design then needs an option, and the issue asks for the helper that exists. Not taken; Copilot rejects it too.
- Taken from Codex: a regression test in `tests/helpers.test.mjs` that `git()` throws with git's text.
- Taken from Copilot: the list of calls that stay, each with its reason.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Applied: `git()` also shows git's normal output or the start error when there is no error text; the calls that may fail by design get no check; the new test looks for the file name only; the search command; the calls with `shell: false`; both CI jobs as a check. Rejected: none.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` nothing. Rejected findings: none.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 1fbfa4c (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #354

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T13:51:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/379#issuecomment-8121913461

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 8 minutes.**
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
> - **Run ID**: `df2d32ed-f3f6-439e-89a5-bc7a4fa24742`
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
> Reviewing files that changed from the base of the PR and between ad8b615cf3eafe98cbbcb8e78bf619d11fe42eb6 and 1fbfa4c7a328f4f201ccadd1f840889dcec2c254.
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
> * `tests/git.test.mjs`
> * `tests/helpers.mjs`
> * `tests/helpers.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=379)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `1fbfa4c7a328f4f201ccadd1f840889dcec2c254`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T13:53:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/379#pullrequestreview-6521664538

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the changes that make Git test setup fail promptly with clearer diagnostics.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Makes test setup fail immediately when a Git command fails, exposing the cause rather than a later assertion failure. This improves diagnostics without attempting to fix the underlying intermittent Windows CI failure.

**Changes:**
- Routes unchecked Git setup calls through the existing checked helper.
- Improves failure messages with output and startup-error fallbacks.
- Adds a regression test for error reporting.

| File | Description |
| ---- | ----------- |
| `tests/​helpers.test.mjs` | Verifies failed Git commands report error text. |
| `tests/​helpers.mjs` | Checks repository initialization commands and improves diagnostics. |
| `tests/​git.test.mjs` | Converts 94 unchecked setup calls to the checked helper. |
</details>

<sub>Review effort: Balanced</sub>
