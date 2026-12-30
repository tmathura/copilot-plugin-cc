---
kind: "pull"
number: 377
title: "[#327] Stop when the --cwd folder does not exist"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T13:16:52Z"
updated_at: "2026-12-27T13:29:47Z"
closed_at: "2026-12-27T13:23:26Z"
merged_at: "2026-12-27T13:23:26Z"
merge_commit: "3996036c010208fabaf57f4a24190a6bcd32afd0"
head: "bugfix/327-check-working-folder"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/377"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,62]
version_set: "1.0.63"
release_runs: ["v1.0.63"]
---

# PR #377: [#327] Stop when the --cwd folder does not exist

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T13:16:52Z, https://github.com/tmathura/copilot-plugin-cc/pull/377

## Problem

A mistake in the `--cwd` folder name gave a wrong answer (#327). A review said "git is not installed. Install Git and retry." A status showed no jobs. A task could run in the repo around the missing folder, and with `--write` it could change files there.

## Change

- Each command of the companion script now looks at the `--cwd` (or `-C`) folder first. When the path does not exist or is not a folder, the command stops with `The --cwd folder does not exist or is not a folder: <full path>` and exit code 1. It starts no Copilot and saves nothing.
- The worker of a background task does not make this check. If the folder is deleted after the launch, an error there would leave the job `queued` for good.
- `/copilot:status`, `/copilot:result` and `/copilot:cancel` with `--cwd` for a deleted subfolder of a repo now stop with this error too. The root of the repo still reaches its jobs. A deleted worktree next to the repo, or a deleted folder outside git, has jobs of its own that nothing else reaches. So these three commands still accept it when it has saved jobs. The README, `docs/companion-cli.md` and the changelog say so.
- An empty `--cwd=` still means the current folder.

Release 1.0.63, a patch: it is a fix, and no command, flag or output shape changes.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 956 tests, 912 pass, 0 fail, 44 skipped.
- Seven tests are new, one of them with 20 cases. All 20 cases and the test with a missing prompt file failed on the old code. Three tests on a deleted folder failed on an earlier version of the fix. The other two keep today's behaviour. No test of `main` changed.

CI runs the tests on Windows and Linux.

Not checked: a folder that cannot be read, a live run with a real Copilot, and macOS (the owner paused that CI job earlier).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one check in `resolveCommandCwd`, only when `--cwd` is given, and one table of tests for each command with a missing folder and with a file.
- Copilot has two error texts, one for a missing path and one for a file. Codex and Claude have one, because the repair is the same.
- Codex's test of `setup --enable-review-gate`, which must save nothing, is taken.
- Claude adds `result`, `cancel` and the background task to the tests, and says what changes for a folder that was deleted.
- Taken from the plan review, round 1: a path below a file on Linux (Copilot); the worker does not make the check, so that its job cannot stay `queued` (both); tests for `-C` and `--prompt-file`, and the line in `docs/companion-cli.md` (both).
- Rejected: the check before the other checks of the options (Codex; they stop with an error too), a saved job in the test of `cancel` (Codex; the command stops before it reads any job).
- Taken from round 2: an empty value stays as it is, because the issue does not ask for a change (Copilot; round 1 had added a rule for it); the plan names how the worker leaves out the check (both); `task-resume-candidate` is in the tests (Codex).
- Rejected in round 2: the same text for each other error of the system (Copilot; that error names the path already).
- Taken from round 3: the exact form of the worker test (both) and a test of the empty value (Copilot).
- Rejected in round 3: again the order of the checks in `setup` (Codex), and one look at the folder in place of two in `setup` and `task` (Codex; the second look costs nothing).
- Plan review: 3 rounds, last result Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot): 1 round, last result Codex `needs-attention`, Copilot `needs-attention`, `code-review` nothing, ended because no finding changed a requirement or a contract. Rejected findings: Codex: `cancel` without a job id can stop the wrong job when a mistyped path is exactly that of a deleted folder with one active job: `main` does the same, and the path must match letter by letter. Copilot: the worker does not resolve an empty or a relative `--cwd` any more: only the launcher starts it, with an absolute path.
PR review: 1 round (Copilot: no open issues). CodeRabbit: not available for bc85bae (review limit reached). Rejected findings: none.

## State

Known limit, as on `main`: the jobs of a deleted worktree that lay inside its repo cannot be reached. The jobs of a deleted folder are found only by its real path.

Closes #327

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T13:17:01Z, https://github.com/tmathura/copilot-plugin-cc/pull/377#issuecomment-8121223756

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 43 minutes.**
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
> - **Run ID**: `549a3ab1-de07-464f-bdd7-ddb196b7134a`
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
> Reviewing files that changed from the base of the PR and between 7ea2b16c47b3c9478925b87ecb338b2917336760 and bc85baeedfd353879abf9405939d46383986fce3.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 12</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/327-check-working-folder/assessment.md`
> * `.specify/bugs/327-check-working-folder/fix.md`
> * `.specify/bugs/327-check-working-folder/review.html`
> * `.specify/bugs/327-check-working-folder/test.md`
> * `README.md`
> * `docs/companion-cli.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/copilot-companion.mjs`
> * `tests/runtime-cwd.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=377)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-27T13:29:47Z, https://github.com/tmathura/copilot-plugin-cc/pull/377#issuecomment-8121470421

Release run v1.0.63

On Windows, on the merge commit 3996036, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 52115051034](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52115051034) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `bc85baeedfd353879abf9405939d46383986fce3`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T13:19:28Z, https://github.com/tmathura/copilot-plugin-cc/pull/377#pullrequestreview-6521498867

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the working-folder validation change.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Fixes #327 by rejecting invalid working folders before companion commands can run in the wrong repository. Preserves background-worker handling and access to saved jobs for supported deleted-folder cases.

**Changes:**
- Adds shared `--cwd`/`-C` validation with a clear error.
- Adds regression tests and documents compatibility exceptions.
- Updates release records and versions to 1.0.63.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-cwd.test.mjs` | Tests invalid paths, compatibility, and deleted-folder jobs. |
| `README.md` | Explains folder requirements and job recovery. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Adds validation and targeted exceptions. |
| `plugins/​copilot/​CHANGELOG.md` | Records the fix and behavior changes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes lockfile versions. |
| `docs/​companion-cli.md` | Documents validation and deleted-folder exceptions. |
| `.specify/​bugs/​327-check-working-folder/​test.md` | Records verification results and limitations. |
| `.specify/​bugs/​327-check-working-folder/​review.html` | Updates the review companion. |
| `.specify/​bugs/​327-check-working-folder/​fix.md` | Records implementation and deviations. |
| `.specify/​bugs/​327-check-working-folder/​assessment.md` | Records diagnosis and remediation plan. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
