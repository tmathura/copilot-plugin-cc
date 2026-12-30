---
kind: "pull"
number: 355
title: "[#351] Ask Node, not a process number, if a program has ended"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T00:30:51Z"
updated_at: "2026-12-27T00:36:46Z"
closed_at: "2026-12-27T00:36:41Z"
merged_at: "2026-12-27T00:36:41Z"
merge_commit: "25ef0315130393d2b51814ac2a3951dea71a0c24"
head: "bugfix/351-ask-node-for-program-end"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/355"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: null
release_runs: []
---

# PR #355: [#351] Ask Node, not a process number, if a program has ended

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T00:30:51Z, https://github.com/tmathura/copilot-plugin-cc/pull/355

## Problem

The Windows CI job of PR #350 failed once in `tests/prompt-mode.test.mjs`, "a hanging Copilot that is stopped at its time limit ends the run while its child holds the output open" (#351). That PR changes only history files, and the rerun passed. The test asked by process number whether the stopped program had ended, more than a second after its end. Windows can give the number of an ended program to a new one. The log does not prove that this happened.

## Change

Only the test file changes, so this is not a release.

- A small helper, `hasEnded`, reads the exit code and the signal that Node reports for the program.
- Three tests use it in place of the process number: "close kills a running process tree", "a run that passes its time limit is stopped with an error" and the one above. `stopIfRunning` uses it too.
- The checks on the child of the program still use its number, because the tests have no process object for it.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 864 tests, 820 pass, 0 fail, 44 skipped.
- In a copy, with a stand-in that makes the number of the ended program answer: the three old tests fail, the new ones pass.
- In the same copy, with a program that still runs in place of the ended one: the three new tests fail at the new line.

CI runs the tests on Windows and Linux.

Not checked: a real reuse of a process number; macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: Windows can reuse a process number, so the three tests ask Node (`exitCode` or `signalCode`) and not the number. Only `tests/prompt-mode.test.mjs` changes, and the checks on children stay.
- Different: Codex prefers three checks written in place. Copilot and Claude add one small helper, `hasEnded`, that `stopIfRunning` uses too, so the check exists once.
- Taken from Copilot: the helper, and the look at whether the end of a run can come before the exit of the program.
- Not taken: a wait before the check (Copilot, only if needed). It is not needed: a run ends at `close` or after `exit`, and Node sets the values before both. A run that ends because the stop failed has no value set, and the test must fail then.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Applied, both on the checks by hand: a stop that does nothing makes the tests hang, as on `main`, so the check looks at the new line itself, with a program that still runs, and it has a time limit; and the check says which line failed.
- Rejected: a limited wait in the three tests (Codex): a stop that does nothing hangs them on `main` too, and the issue asks only for another way to see the end.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `approve`, Copilot `approve`, `code-review` nothing. Rejected findings: none.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for 00a608c (review limit reached). Rejected findings: none.

## State

Nothing is left open.

Closes #351

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T00:30:57Z, https://github.com/tmathura/copilot-plugin-cc/pull/355#issuecomment-8107546379

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 16 minutes.**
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
> - **Run ID**: `9f59a0f3-8558-4c8c-827b-b83a6b0d9985`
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
> Reviewing files that changed from the base of the PR and between 15d0a507077a642950fbf300700099da704bdfcb and 00a608c1297067e2e6c69acf3fe512712e3558c0.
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
> * `tests/prompt-mode.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=355)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `00a608c1297067e2e6c69acf3fe512712e3558c0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T00:32:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/355#pullrequestreview-6518219257

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues were identified for the process-exit assertion changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #351 by making process-exit assertions independent of possible Windows process ID reuse. Plugin behavior is unchanged.

**Changes:**
- Adds `hasEnded` using Node’s `exitCode` and `signalCode`.
- Uses it in three tests and `stopIfRunning`.
- Preserves child-process checks by process ID.

| File | Description |
| ---- | ----------- |
| `tests/​prompt-mode.test.mjs` | Replaces parent-process ID checks with Node-reported exit state. |
</details>

<sub>Review effort: Balanced</sub>
