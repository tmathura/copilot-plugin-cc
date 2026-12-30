---
kind: "pull"
number: 459
title: "[#457] Accept a slow git in the SessionEnd tests with core.worktree"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T09:03:03Z"
updated_at: "2026-12-30T09:09:42Z"
closed_at: "2026-12-30T09:09:37Z"
merged_at: "2026-12-30T09:09:37Z"
merge_commit: "be1bc195798c8205311d9e367817647f413fbb61"
head: "bugfix/457-accept-slow-git-in-tests"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/459"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: null
release_runs: []
---

# PR #459: [#457] Accept a slow git in the SessionEnd tests with core.worktree

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T09:03:03Z, https://github.com/tmathura/copilot-plugin-cc/pull/459

## Problem

A SessionEnd test with `core.worktree` in `tests/runtime-hooks.test.mjs` failed once in the Windows CI job of PR #456, which does not touch it (#457). The hook gives its two git calls 1 second together. When the second answer is late, the hook takes the nearest folder with a `.git`, as designed. The test expects the folder that git names, so a slow computer could make it fail.

## Change

Only `tests/runtime-hooks.test.mjs` changes, so this is not a release.

- The stand-in for git now runs the real git to its end before it gives the answer to the hook, and takes that time off the clock of the hook. So the speed of the real git no longer decides the result.
- This holds for each mode that gives a real answer. The modes for a git that blocks, is missing or cannot start are as before.
- The expected folder and the count of git starts are as before, so a hook that uses the first answer still fails. There is no sleep and no retry.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1178 tests, 1134 pass, 0 fail, 44 skipped.
- In a copy, with the second git call slowed to 1.5 seconds: the test that failed in CI fails in the same way before the change, and passes after it. The same holds for the test with a git that starts slowly.
- In a copy, with a hook that uses the first answer: 9 of the 23 SessionEnd tests fail, among them all 7 that expect two git calls and use this check.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier). Known limit: the test ends the hook after 5 seconds of real time, so a computer that is slower than that can still fail these tests.
## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree on the cause: the two git calls share 1 second, and after a late second answer the hook takes the folder `plain`. Only the stand-in for git in `tests/runtime-hooks.test.mjs` changes. The limit of 1 second stays, and the expected folder and count of starts stay as they are.
- Difference: Codex replays prepared answers of git. Copilot CLI stops the clock, makes the timer of the limit longer and waits 1.2 seconds in each test. Claude runs the real git to its end inside the stand-in and takes its time off the clock of the hook. Taken: Claude's way. The answers stay the ones of a real git, no timer is changed, and the tests do not get slower.
- Taken from Codex: the tests with one real answer and then a git that blocks, and the test with a table of git answers, need the same change. They get it, because they use the same stand-in.
- Not taken: accept both folders in the check. It would hide a hook that uses the first answer.
- Taken from the plan review: the mode that starts slowly needs a real answer in time too, so it gets the same change; the check by hand slows only the second call; the limit of 5 seconds also covers the stop of the programs.
- Rejected in the plan review (Codex): more real time for the clean-up when git is slow (rare case, named as a limit); a test with a job file that cannot be written (it needs no answer of git).

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `needs-attention`, Copilot CLI `needs-attention`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the finished child hides a hook that gives the second git call a limit that is too short: by design: the issue asks that the length of time does not decide these tests, and they check the folder, not the length of the limit; Copilot CLI: the change of the clock can disturb a comparison with a file time or a process start: wrong: the hook compares no value of its own clock with such a time in these tests, because their jobs have no saved start; Copilot CLI: a git call with spawnSync still counts the speed of the real git: wrong: the hook makes no such call in these tests, because the stand-in logs it as a start and the count of starts would fail.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for a3b95b0f (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head a3b95b0): Copilot (GitHub) no open issues (review 6557806088)

## State

Nothing is left open.

Closes #457

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T09:03:11Z, https://github.com/tmathura/copilot-plugin-cc/pull/459#issuecomment-8215822459

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 17 minutes.**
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
> - **Run ID**: `b2ddc7c8-59a2-4c07-b21d-f3b2f415c2b5`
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
> Reviewing files that changed from the base of the PR and between c91da2d3ac7fff0dddc9d8b2bc7c502077f385ec and a3b95b0f2c0cc49f246b758d60ceeb15ca433a52.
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
> * `tests/runtime-hooks.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=459)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `a3b95b0f2c0cc49f246b758d60ceeb15ca433a52`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T09:05:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/459#pullrequestreview-6557806088

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the test-only change that isolates workspace-resolution tests from real Git latency.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses the intermittent Windows CI failure from #457 by making SessionEnd workspace-resolution tests independent of real Git latency. Production hook behavior is unchanged.

**Changes:**
- Runs real Git to completion in the test stand-in and excludes that elapsed time from the hook’s clock.
- Preserves workspace assertions, Git-start counts, and blocked or unavailable Git scenarios.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-hooks.test.mjs` | Adjusts the Git stand-in so slow Git does not exhaust workspace-resolution deadlines. |
</details>

<sub>Review effort: Balanced</sub>
