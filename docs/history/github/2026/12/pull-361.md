---
kind: "pull"
number: 361
title: "[#123] Name every accepted option in hints and usage"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-27T02:43:46Z"
updated_at: "2026-12-27T02:56:39Z"
closed_at: "2026-12-27T02:50:15Z"
merged_at: "2026-12-27T02:50:15Z"
merge_commit: "5ee9ddddcd57cf1831e8c4fbbc6eb2f034f3929c"
head: "bugfix/123-list-every-accepted-flag"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/361"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,64]
version_set: "1.0.57"
release_runs: ["v1.0.57"]
---

# PR #361: [#123] Name every accepted option in hints and usage

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T02:43:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/361

## Problem

The hint that shows when you type a command, and the usage text of the companion, left out options that the companion takes (#123). Examples: `--model` for the two reviews, and `--poll-interval-ms` for `/copilot:status`.

## Change

- The options of each command are in one table, `COMMAND_FLAGS`, in `plugins/copilot/scripts/copilot-companion.mjs`. Each command passes its row to the parser. The parsing does not change.
- The hints of `review`, `adversarial-review`, `status`, `result`, `cancel` and `setup`, and the usage text, name every option that a user can type.
- The hint of `/copilot:rescue` stays as it is: its subagent sets the other options or does not know them. The test names each one.
- With `--cwd` or `-C`, the two reviews skip their size check, because it looks only at the current folder. Now that the hint names the option, Claude could say that there is nothing to review.
- A review with `--cwd` saves its job under that folder. Claude now names the same folder in its message on `/copilot:status`. `status`, `cancel`, `result` and `setup` name it in the `/copilot:` commands that they show, and the README says that the other commands need the same `--cwd`.
- With `--json`, `/copilot:status`, `/copilot:cancel` and `/copilot:setup` show the output as it is. Before, Claude made a table of it or gave it in its own words.
- The README names `--json`, `--cwd` and `--poll-interval-ms`, and the difference from the Codex plugin.

Release 1.0.57, a patch: no command, flag or output shape changes, only the texts of the commands.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 887 tests, 843 pass, 0 fail, 44 skipped.
- Six tests are new, and no test of `main` changed. One compares the table with the hints, one with the usage text, both ways.

CI runs the tests on Windows and Linux.

Not checked: macOS (the owner paused that CI job earlier); how the longer hints look in Claude Code; whether Claude follows the new rules in a live session (the tests check only that the texts hold them).

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the parser options of each command go into one table, the handlers read it, and a test compares it with the hints and the usage text, both ways. All three list the same missing flags.
- `/copilot:rescue`: its hint keeps its own rules, because Claude reads its flags before it calls `task`. The test names each exception.
- Copilot and Codex print the internal names in the help too. The plan leaves them out, because no user needs them.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Applied: `--cwd` and `-C` stand in the hints (both); `-m` stays out of the rescue hint, because the rescue rules know only `--model` (both); the test uses the real `--help` output and the options that each handler takes (Codex); the wait options of status stand with the job id (Codex).

loop ended: no finding changed a requirement or a contract

No option was dropped after planning. The reviews added the changes of the command texts for `--cwd` and `--json`.

## Review rounds

Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex and Copilot `needs-attention` (two findings each, all rejected), `code-review` one finding, fixed, ended because no finding changed a requirement or a contract. Rejected findings:

- Copilot: the table makes every command accept `-C`, which was plain text before: not true. On `main` every command has the short form `-C` for `--cwd` already, so the parsing does not change.
- Copilot: the changed command texts on `--cwd` and `--json` go beyond the plan: `fix.md` lists them as deviations, because the hints name these options now and the old texts did not fit them. `test.md` says that no live session was tried.
- Codex: with `--json`, the next step that setup gives names no folder: the JSON holds the same text on `main`, and with `--json` the user asks for the output as it is.
- Codex: the size check is also skipped when `--cwd` names the current folder: the size is then unclear, so Claude asks how to run the review, and the review itself still says when there is nothing to review.
- Copilot: the test compares only the option names, not their values or groups: the issue asks that each option is named, and the texts were read in the review.
PR review: 1 round, Copilot no open issues. CodeRabbit: not available for f511d17 (review limit reached).

## State

Found next to this change, and on `main` too: a `--cwd` folder that does not exist gives a wrong answer. That is #327.

Closes #123

***

**Comment** by `coderabbitai[bot]`, 2026-12-27T02:43:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/361#issuecomment-8110084472

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 23 minutes.**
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
> - **Run ID**: `5c8cab67-4f14-4e17-8c80-805da7ebed47`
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
> Reviewing files that changed from the base of the PR and between 204e487ff2a79e9e6597cc536e35594fbff5e4af and f511d179f7f10645e6e05adcae092c92f05a723e.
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
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 17</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude-plugin/marketplace.json`
> * `.specify/bugs/123-list-every-accepted-flag/assessment.md`
> * `.specify/bugs/123-list-every-accepted-flag/fix.md`
> * `.specify/bugs/123-list-every-accepted-flag/review.html`
> * `.specify/bugs/123-list-every-accepted-flag/test.md`
> * `README.md`
> * `package.json`
> * `plugins/copilot/.claude-plugin/plugin.json`
> * `plugins/copilot/CHANGELOG.md`
> * `plugins/copilot/commands/adversarial-review.md`
> * `plugins/copilot/commands/cancel.md`
> * `plugins/copilot/commands/result.md`
> * `plugins/copilot/commands/review.md`
> * `plugins/copilot/commands/setup.md`
> * `plugins/copilot/commands/status.md`
> * `plugins/copilot/scripts/copilot-companion.mjs`
> * `tests/commands.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=361)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-27T02:56:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/361#issuecomment-8110300480

Release run v1.0.57

On Windows, on the merge commit 5ee9ddd, with Copilot CLI 1.0.129.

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
| 9 CI on the merge commit | pass | [Run 52046741965](https://github.com/tmathura/copilot-plugin-cc/actions/runs/52046741965) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `f511d179f7f10645e6e05adcae092c92f05a723e`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-27T02:46:30Z, https://github.com/tmathura/copilot-plugin-cc/pull/361#pullrequestreview-6518796187

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

There are no active review issues requiring further changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Aligns the Copilot plugin’s command hints and companion usage text with accepted options, addressing #123 without changing parsing behavior.

**Changes:**
- Centralizes command flags and adds checks that hints and usage list the accepted options.
- Updates command instructions for folder-specific jobs and unchanged JSON output.
- Documents the options and prepares patch release 1.0.57.

| File | Description |
| ---- | ----------- |
| `tests/​commands.test.mjs` | Adds option-parity and command-instruction checks. |
| `README.md` | Documents shared options and polling. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Centralizes flags and completes usage text. |
| `plugins/​copilot/​commands/​status.md` | Completes hints and preserves JSON output. |
| `plugins/​copilot/​commands/​setup.md` | Clarifies JSON output and folder-aware follow-ups. |
| `plugins/​copilot/​commands/​review.md` | Completes hints and folder-specific review instructions. |
| `plugins/​copilot/​commands/​result.md` | Completes hints and preserves job-folder context. |
| `plugins/​copilot/​commands/​cancel.md` | Completes hints and clarifies output handling. |
| `plugins/​copilot/​commands/​adversarial-review.md` | Updates hints and folder-specific review instructions. |
| `plugins/​copilot/​CHANGELOG.md` | Records release changes. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version. |
| `package.json` | Updates package version. |
| `package-lock.json` | Synchronizes package version. |
| `.specify/​bugs/​123-list-every-accepted-flag/​test.md` | Records verification and limitations. |
| `.specify/​bugs/​123-list-every-accepted-flag/​review.html` | Updates the review companion. |
| `.specify/​bugs/​123-list-every-accepted-flag/​fix.md` | Records implementation and deviations. |
| `.specify/​bugs/​123-list-every-accepted-flag/​assessment.md` | Documents diagnosis and remediation plan. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions. |
</details>

<sub>Review effort: Balanced</sub>
