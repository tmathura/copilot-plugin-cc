---
kind: "pull"
number: 442
title: "[#439] Wait for the end of the worker in the GH_TOKEN test"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T03:24:23Z"
updated_at: "2026-12-30T03:32:10Z"
closed_at: "2026-12-30T03:32:05Z"
merged_at: "2026-12-30T03:32:05Z"
merge_commit: "281767e234a0fc5ab4fd2eff822055a66ad8a104"
head: "bugfix/439-wait-for-worker-lock"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/442"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,58]
version_set: null
release_runs: []
---

# PR #442: [#439] Wait for the end of the worker in the GH_TOKEN test

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T03:24:23Z, https://github.com/tmathura/copilot-plugin-cc/pull/442

## Problem

The test "no state, job or log file holds the value of GH_TOKEN" in `tests/runtime-task.test.mjs` failed once in a full local run, with `ENOENT` on `state.json.lock` (#439). The worker saves `completed` before it removes its lock file, and then it takes the lock once more. The test read the data folder as soon as the status was `completed`. So it could list a lock file that was gone at the read.

## Change

Only `tests/runtime-task.test.mjs` changes, so this is not a release.

- The test queues the background job with the start code of the plugin, then runs the worker itself. It goes on when the worker has ended, so nothing writes in the folder any more.
- It now checks the token in the environment of both Copilot runs, not only of the first.
- The list of files and the check of each file are as before. There is no poll, no sleep and no retry.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1165 tests, 1121 pass, 0 fail, 44 skipped.
- The test alone, 20 times: each run passed.
- In a copy, with the token in a file of the data folder, and with the environment in the request of the job: the test fails and names the file.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); the failure itself was seen once and was not made to happen again.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: the worker saves `completed` before it removes its lock file, so the test must wait before it reads the folder. Only `tests/runtime-task.test.mjs` changes, and `snapshot` stays as it is.
- All three first waited with `waitFor` until the lock file is gone. Not taken after plan review round 1 (Codex): the worker takes the lock a second time, so the test now runs the worker itself and waits for its end.
- Taken from both: a check by hand with a file that holds the token.
- Taken from plan review round 2 (Copilot CLI): the check of the worker's exit shows its error text.
- Rejected: the test runs the worker with no time limit, so a worker that never ends blocks the test: by design: the helper companion has no limit in any test that uses it, and the CI job has one of 10 minutes (Codex). Rejected: the test makes the request itself, so it no longer sees a token that the task command would put in the request: by design: the issue's scope names this way, the real request has a fixed list of fields with no environment, and the plan names the loss (Codex, Copilot CLI).

Plan review: 2 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex `approve`, Copilot CLI `approve`, `code-review` `approve`. Rejected findings: none.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for 2f0a1372 (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head 2f0a137): Copilot (GitHub) no open issues (review 6554884285)

## State

Nothing is left open.

Closes #439

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T03:24:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/442#issuecomment-8208563523

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 20 minutes.**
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
> - **Run ID**: `56586afc-a3d3-47a5-b145-fdccfd3c56c1`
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
> Reviewing files that changed from the base of the PR and between 9afbb2efc7d6b4660ed3b055206914058166a1af and 2f0a137202c7133364fea94ac9930b4a1f00980a.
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
> * `tests/runtime-task.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=442)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `2f0a137202c7133364fea94ac9930b4a1f00980a`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T03:25:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/442#pullrequestreview-6554884285

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the GH_TOKEN test change addressing the file-reading race.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes the GH_TOKEN test’s file-reading race by waiting for the background worker to exit before inspecting persisted files. Plugin behavior is unchanged.

**Changes:**
- Replaces status polling with direct worker execution and an exit check.
- Checks token propagation in both Copilot runs.
- Preserves the existing file snapshot and token-leak checks.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Waits for worker exit and strengthens token assertions. |
</details>

<sub>Review effort: Balanced</sub>
