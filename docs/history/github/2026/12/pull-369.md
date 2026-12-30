---
kind: "pull"
number: 369
title: "[#124] Remove code that has no caller or runs twice"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T06:54:38Z"
updated_at: "2026-12-27T07:08:08Z"
closed_at: "2026-12-27T07:02:14Z"
merged_at: "2026-12-27T07:02:14Z"
merge_commit: "423eb5aa8df3a8fbd09a84c1aaee0e02e5371b08"
head: "feature/124-remove-unused-and-repeated-code"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/369"
headings: ["Problem","Change","Testing","Decisions","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,72]
version_set: "1.0.61"
release_runs: ["v1.0.61"]
---

# PR #369: [#124] Remove code that has no caller or runs twice

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T06:54:38Z, https://github.com/tmathura/copilot-plugin-cc/pull/369

## Problem

The plugin had code that nothing calls, and it asked git and Copilot for the same fact more than once in one command (#124). Each such call costs time on Windows. `/copilot:status <job> --wait --timeout-ms 0` waited 4 minutes, because 0 counted as no value.

## Change

- A review looks up the repository root and its target once, and checks the target once. `status --wait` keeps its root and does not ask git at each look.
- A background task asks Copilot for its version once, in the launcher. The request of the job names the folder of that check. The launcher names it only when the worker starts in the launcher's own folder. A worker with no such mark, or with one for another folder, still checks the version itself, because Windows can find another Copilot from another folder.
- `--timeout-ms 0` now means one look with no wait.
- `interruptPromptModeTurn`, `MODEL_ALIASES` and `findLatestTaskThread` are gone. The JSON of `cancel` keeps `turnInterruptAttempted` and `turnInterrupted`, both `false`.
- Code that upstream has too stays, each with a comment that says why.
- The README names each removed part that upstream still has.

Release 1.0.61, a patch: no command or flag goes away. `result --json` and `status --json` show one more field, `versionCheckedIn`, in the stored request of a background task.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 921 tests, 877 pass, 0 fail, 44 skipped.
- Six tests are new: the calls for the root and the target in a review, the version calls of a background task in one folder and with `--cwd` for another one, a worker that refuses an old Copilot, the calls of a status wait, and a time limit of 0.
- The test of `findLatestTaskThread` is removed with the function. One test of `main` now gives the review its target, because that function no longer looks it up; what the test checks stays.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); a real relative `PATH` entry with two different Copilots (the test counts the version calls); a live run with a real Copilot; how much time the change saves.

## Decisions

The owner gave the permission on 2026-12-25 to take the recommendations. The rule: remove what only this plugin has, keep what upstream has too.

- Removed: `interruptPromptModeTurn` (the two fields in the JSON of `cancel` stay, both `false`), the empty `MODEL_ALIASES`, the fallback to `findLatestTaskThread` with its test, the second sort in `copilot.mjs`.
- Kept, with a one-line reason: `inferLegacyJobPhase`, `looksLikeVerificationCommand` and `isProgressBlockTitle` in `job-control.mjs`, the four helpers in `fs.mjs`, the sort in `state.mjs`, `runShortCommand` with no check of its limit.
- Made single: the review target, its check and the search for the repository root; the version check of a background task (in the launcher, when the worker starts in the same folder); `git rev-parse` in `status --wait`.
- Changed for users: `--timeout-ms 0` looks once and does not wait.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the stub and the fallback go, the old phase names and `runShortCommand` stay, the target of a review and the workspace of `status --wait` are read once.
- Differences: both would remove the four helpers in `fs.mjs`; the plan keeps them, because upstream has them. Copilot would remove the two fields of `cancel`; they stay, because a script can read them. Both would make the version check in the worker only; the plan keeps the launcher's, because the user sees the error at once there.
- Taken from the plan review: the check counts only for the folder in which the worker runs (Codex); a review reads its model name as today (both); the repository root is found once too (both); each kept item gets its comment line (both); the version calls can be counted, and `status --wait` is tested over a few polls (Codex); the README and the call-site map name the removed function (Codex); a task that ends between two reads of the job list is named as a known difference (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Dropped after planning: the change of the call-site map in `.specify/specs/005-copilot-plugin-port/`. The constitution says that the spec folder of a merged feature is history, so it stays as it is. The spec was made exact after the build: the job state asks git for the root once more by itself, and that call stays, because it keeps reviews and hooks on the same job list.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Copilot approve, Codex one finding (rejected), `code-review` and the docs check nothing, `/speckit-analyze` two text points (fixed), ended because no finding changed a requirement or a contract. Round 1 also removed the second check of the target in `/copilot:review`. Rejected findings:

- Codex: a commit between the choice of the target and the reading of the diff can give an empty review: the issue asks for one lookup, `main` has the same gap after its second lookup, and only the creation of the job lies in between.
- speckit-analyze: user stories 2 and 3 have no reason for their priority and no acceptance scenarios: the requirements make them testable, and the short form is enough for two small stories.
- speckit-analyze: `runCommandChecked` has no caller in the plugin and no comment line: the issue does not list it, and a test calls it.

PR review: 1 round, Copilot no open issues. CodeRabbit: not available for 901c3fa (review limit reached).

## State

Nothing is left open.

Closes #124

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T06:54:45Z, https://github.com/tmathura/copilot-plugin-cc/pull/369#issuecomment-8114289280

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 2 minutes.**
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
> - **Run ID**: `3b49a98e-1656-41f1-b457-be83b6f2a91d`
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
> Reviewing files that changed from the base of the PR and between df0232895472be3f926763634cdd72602aefdff5 and 901c3fa76e207a001402914128050e3693ab4cd6.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 23</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/specs/124-remove-unused-and-repeated-code/plan.md`
> * `.specify/specs/124-remove-unused-and-repeated-code/review.html`
> * `.specify/specs/124-remove-unused-and-repeated-code/spec.md`
> * `.specify/specs/124-remove-unused-and-repeated-code/tasks.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/scripts/copilot-companion.mjs`
> * `plugins/copilot/scripts/lib/copilot.mjs`
> * `plugins/copilot/scripts/lib/fs.mjs`
> * `plugins/copilot/scripts/lib/git.mjs`
> * `plugins/copilot/scripts/lib/job-control.mjs`
> * `plugins/copilot/scripts/lib/prompt-mode.mjs`
> * `plugins/copilot/scripts/lib/state.mjs`
> * `tests/copilot.test.mjs`
> * `tests/fake-copilot-fixture.mjs`
> * `tests/runtime-helpers.mjs`
> * `tests/runtime-jobs.test.mjs`
> * `tests/runtime-review-safety.test.mjs`
> * `tests/runtime-review.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=369)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-27T07:08:08Z, https://github.com/tmathura/copilot-plugin-cc/pull/369#issuecomment-8114513222

Release run v1.0.61

On Windows, on the merge commit 423eb5a, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52072404542](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52072404542) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `901c3fa76e207a001402914128050e3693ab4cd6`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T06:57:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/369#pullrequestreview-6519791112

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues block approval of the Copilot cleanup and call-reuse changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

This PR streamlines the Copilot plugin by removing unused code and avoiding repeated Git and Copilot calls, while preserving upstream-compatible helpers.

**Changes:**
- Reuses review resolution, polling workspace roots, and same-folder version checks.
- Makes `--timeout-ms 0` return after one check without waiting.
- Adds regression coverage, documents retained helpers and removals, and updates release metadata to 1.0.61.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-task.test.mjs` | Tests version probes, polling, and zero timeout. |
| `tests/​runtime-review.test.mjs` | Counts review root and target lookups. |
| `tests/​runtime-review-safety.test.mjs` | Supplies the resolved review target. |
| `tests/​runtime-jobs.test.mjs` | Tests worker version-check fallback. |
| `tests/​runtime-helpers.mjs` | Adds Git-call logging. |
| `tests/​fake-copilot-fixture.mjs` | Records version-probe folders. |
| `tests/​copilot.test.mjs` | Removes the deleted helper’s test. |
| `README.md` | Documents timeout behavior and upstream differences. |
| `plugins/​copilot/​scripts/​lib/​state.mjs` | Adds a comment explaining the retained sort. |
| `plugins/​copilot/​scripts/​lib/​prompt-mode.mjs` | Adds a comment explaining caller-supplied time limits. |
| `plugins/​copilot/​scripts/​lib/​job-control.mjs` | Reuses workspace roots during polling. |
| `plugins/​copilot/​scripts/​lib/​git.mjs` | Accepts an already-resolved repository root. |
| `plugins/​copilot/​scripts/​lib/​fs.mjs` | Adds comments explaining retained upstream helpers. |
| `plugins/​copilot/​scripts/​lib/​copilot.mjs` | Reuses version checks and removes unused exports. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Removes redundant paths and fixes zero timeout. |
| `plugins/​copilot/​CHANGELOG.md` | Records patch-release changes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates the plugin version. |
| `package.json` | Updates the package version. |
| `package-lock.json` | Synchronizes version metadata. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​tasks.md` | Records completed implementation tasks. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​spec.md` | Defines requirements and decisions. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​review.html` | Provides a cited review companion. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​plan.md` | Records the implementation approach. |
| `.claude-plugin/​marketplace.json` | Updates marketplace version metadata. |
</details>

<sub>Review effort: Balanced</sub>
