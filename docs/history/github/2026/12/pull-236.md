---
kind: "pull"
number: 236
title: "[#188] Keep the reviewers in one list with one file per reviewer"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-23T09:18:02Z"
updated_at: "2026-12-23T09:30:43Z"
closed_at: "2026-12-23T09:30:36Z"
merged_at: "2026-12-23T09:30:36Z"
merge_commit: "40bdf4e23099da7172cd1ddbac5790390bfc3294"
head: "feature/188-keep-reviewers-in-one-list"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/236"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,100]
version_set: null
release_runs: []
---

# PR #236: [#188] Keep the reviewers in one list with one file per reviewer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T09:18:02Z, https://github.com/tmathura/copilot-plugin-cc/pull/236

## Problem
The local reviewers were named in many places: `REVIEW-LOOP.md`, `REFERENCE.md`, `workflow-auto`,
`workflow-manual`, `EXPORT.md` and `docs/development.md`. To add, change or remove a reviewer, you had to
find and edit all of them. The PR review loop had steps for one reviewer in its shared text, and nothing
said how to remove a reviewer.

## Change
- `REFERENCE.md` has a new section "Reviewers": a table of local reviewers (Codex, Copilot CLI), a table
  of online reviewers (Copilot on GitHub, CodeRabbit), the steps to add or remove one, and the list
  "Removed reviewers" (none). The record names stay `Codex`, `Copilot`, `Copilot` and `CodeRabbit`.
- Each reviewer has a file in `.claude/skills/workflow-common/reviewers/` with fixed sections. "Outside
  this file" lists the scripts, tests and docs that name it.
- `REVIEW-LOOP.md` and `PR-REVIEW-LOOP.md` hold only shared rules. The PR review loop now has a step each
  for request, wait and read (1, 2, 3), so its later steps go up by one, and each pointer follows.
- `workflow-auto`, `workflow-manual`, `workflow-pr`, `EXPORT.md`, `BUG-TRIAGE.md` and
  `docs/development.md` say "local reviewer" or "online reviewer". The constitution still says "bot
  reviewer"; the new section says that this is the same thing.
- New text: how to recover a local review that hits the Bash time limit.
- The after-compaction hook names the reviewer files. New test `tests/reviewers.test.mjs`: each row has
  a file, each file has a row, its sections in order, and the paths it names exist.
- `poll-reviews.mjs`: only comments change.

No reviewer is added or removed. No plugin file changes, so this is not a release. More than 3
hand-written files change; the issue lists them.

## Testing
Ran locally on Windows:
- `npm test`: 625 tests, 583 passed, 42 skipped, 0 failed.
- `npm run build`, `npm run check-version` and `claude plugin validate .`: passed.
- A script listed the words of the old files that no workflow file holds any more, after the move and
  before the review rounds: only names, step numbers and pointers.
- Time limit check, with a limit of 10 or 12 seconds in place of 600: a `task` call and an
  `adversarial-review` call of each local reviewer. The Bash tool moved each call to the background, the
  job went on and completed, and `status <job-id> --wait` and `result <job-id>` gave the whole answer. So
  the job survives the limit.
- `grep -rniE 'codex|copilot|coderabbit'` over `.claude/skills/workflow-*`, `docs/development.md` and
  `CLAUDE.md`, without the "Reviewers" section, the reviewer files and the scripts. No hit names a
  reviewer as the one a step runs. What is left:

```text
all files                     names of this repo and of upstream: copilot-plugin-cc, codex-plugin-cc
BUG-TRIAGE.md, development.md README section "Differences from the Codex plugin"
REFERENCE.md "Repo"           the ruleset name "Protect main + Copilot review" (also development.md)
REFERENCE.md "Naming"         example titles: "[#12] Poll for the Copilot review"
REFERENCE.md "Release"        the path plugins/copilot/ (also RELEASE.md, development.md, CLAUDE.md)
RELEASE.md                    the plugin under test: /copilot:setup, copilot-companion.mjs, its variables
REVIEW-LOOP.md                COPILOT_COMPANION_PLUGIN_DATA in a release run example
development.md                a spec folder name, codex.mjs to copilot.mjs, "Copilot plugin" changelog
CLAUDE.md                     the description of the plugin and its files
```

CI runs the tests on Ubuntu, macOS and Windows.

Not checked:
- No new `workflow-auto` session was started with the new files.
- The real limit of 600 seconds, and the `cancel` of a job that is still active after 30 minutes.

## Plan comparison

- Planned blind: Codex. Copilot's plan is missing: both calls stopped on its `rg` search tool (#215).
- Both plans agree on: two tables and the add and remove steps in `REFERENCE.md`; four files in
  `workflow-common/reviewers/`; the record names of today; `collect-rejected.mjs` with no change; one
  shared call of `poll-reviews.mjs` that waits for all online reviewers, so that nothing is pushed while
  one still works; the after-compaction hook and its test name the reviewer files.
- Taken from Codex: update the numbered steps in `EXPORT.md`; test the recovery of a call at the time
  limit for a review call too, not only for `task`.
- Different: Codex would test the full 600000 ms limit. Claude tests with a short limit, because the
  same step of the Bash tool acts at any limit.
- Plan review (Codex and Copilot): 1 round, 12 findings, 11 applied. The steps of the PR review loop get
  new numbers (request, wait, read are 1, 2, 3), and each pointer to a step follows. The tables give the
  different stop rules of each reviewer. Fixed counts ("both", "all three") go. Each file lists the
  scripts, tests and docs that name its reviewer. The recovery steps cover a job that is still active,
  missing or failed, and the hook asks for recovery before a new call. Rejected: Copilot: match nested
  paths in the hook path test: the hook names the folder `reviewers/`, not a file in it.

loop ended: no finding changed a requirement or a contract


Dropped after planning: a check of the job's process id in the recovery steps (added in review round 1,
removed in round 2). It could throw away a review that had just completed, and it did not see a reviewer
process that was still running. The 30-minute limit covers the case.

## Review rounds
Review round (`code-review`, Codex, Copilot): 4 rounds, last result `code-review` 4 findings, fixed; Codex needs-attention, 2 findings, fixed; Copilot needs-attention, 2 findings, 1 fixed and 1 rejected; ended because no finding changed a requirement or a contract. Rejected findings: Copilot: the PR body rule still names three sources: these are the three places that hold findings (round commits, PR loop commits, the PR body), not reviewers.
PR review: 2 rounds, Copilot: 1 issue in round 1, fixed, no open issues in round 2; CodeRabbit: not available (review limit reached). The local round on the fix: Codex approve, Copilot 1 wording finding, fixed, `code-review` no findings. Rejected findings: none.

## State
The change is complete. #198 and #199 can work on the new reviewer files, and #180 can write its record
names into the tables. A read-only Copilot CLI run still stops when it searches text (#215).

Closes #188

***

**Comment** by `coderabbitai[bot]`, 2026-12-23T09:18:11Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#issuecomment-7986946434

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 1 minute.**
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
> - **Run ID**: `05839bbb-d64a-4e7d-ad07-9b56c54fd345`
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
> Reviewing files that changed from the base of the PR and between 25df86c72fa78e92d967ab8cfeac1e614f9ee8fb and f576e1ffe5c5c15c8683f338223eb00d774479c0.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 18</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/settings.json`
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-common/BUG-TRIAGE.md`
> * `.claude/skills/workflow-common/EXPORT.md`
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/poll-reviews.mjs`
> * `.claude/skills/workflow-common/reviewers/coderabbit.md`
> * `.claude/skills/workflow-common/reviewers/codex.md`
> * `.claude/skills/workflow-common/reviewers/copilot-cli.md`
> * `.claude/skills/workflow-common/reviewers/copilot-github.md`
> * `.claude/skills/workflow-manual/SKILL.md`
> * `.claude/skills/workflow-manual/pr-and-merge.md`
> * `.claude/skills/workflow-pr/SKILL.md`
> * `docs/development.md`
> * `tests/reviewers.test.mjs`
> * `tests/shared-settings.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=236)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `00fc6795306c9196d89d4c0cc31da743bf1536d0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T09:22:05Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#pullrequestreview-6476486834

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The Copilot and Codex reviewer instructions allow 40 minutes normally but cancel after 30 minutes during recovery, making the deadline inconsistent.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Start the timer using the remaining 30-minute deadline](https://github.com/tmathura/copilot-plugin-cc/pull/236#discussion_r5030361419) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Centralizes reviewer configuration and instructions without changing which reviewers run or modifying plugin behavior.

**Changes:**
- Adds reviewer tables, individual reviewer files, and add/remove procedures.
- Updates workflows to use shared reviewer references.
- Adds timeout-recovery guidance and registry validation tests.

| File | Description |
| ---- | ----------- |
| `tests/​shared-settings.test.mjs` | Checks updated hook guidance. |
| `tests/​reviewers.test.mjs` | Validates reviewer files, sections, and paths. |
| `docs/​development.md` | Aligns documentation with the reviewer registry. |
| `.claude/​skills/​workflow-pr/​SKILL.md` | Updates reviewer terminology. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Uses shared local-reviewer references. |
| `.claude/​skills/​workflow-manual/​pr-and-merge.md` | Updates online-reviewer references. |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-github.md` | Defines GitHub Copilot review handling. |
| `.claude/​skills/​workflow-common/​reviewers/​copilot-cli.md` | Defines local Copilot calls and recovery. |
| `.claude/​skills/​workflow-common/​reviewers/​codex.md` | Defines local Codex calls and recovery. |
| `.claude/​skills/​workflow-common/​reviewers/​coderabbit.md` | Defines CodeRabbit review handling. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Delegates reviewer-specific instructions. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Adds reviewer tables and lifecycle procedures. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | Separates shared request, wait, and read steps. |
| `.claude/​skills/​workflow-common/​poll-reviews.mjs` | Updates comments only. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Updates terminology and step references. |
| `.claude/​skills/​workflow-common/​BUG-TRIAGE.md` | Points assessment reviews to reviewer files. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | Uses centralized readiness rules. |
| `.claude/​settings.json` | Adds reviewer reread and recovery guidance. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `f576e1ffe5c5c15c8683f338223eb00d774479c0`)** by `tmathura`, 2026-12-23T09:26:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#pullrequestreview-6476547425

_(empty)_

***

**Review (COMMENTED, on commit `f576e1ffe5c5c15c8683f338223eb00d774479c0`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-23T09:29:29Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#pullrequestreview-6476586091

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues remain for the reviewer-configuration consolidation.

**No open issues** 🎉

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/low-v2-light.png" alt="Low severity" width="62" height="18" align="texttop"></picture> [Start the timer using the remaining 30-minute deadline](https://github.com/tmathura/copilot-plugin-cc/pull/236#discussion_r5030361419)
</details>

<sub>Review effort: Balanced</sub>

***

**Review thread on `.claude/skills/workflow-common/reviewers/copilot-cli.md` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-23T09:22:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#discussion_r5030361419

Starting the 30-minute timer after the 10-minute foreground limit permits 40 minutes total, while recovery step 2 cancels the job 30 minutes after `startedAt`; losing the output during compaction therefore changes the deadline. Start the timer with only the time remaining until the same 30-minute deadline. Apply the same change in `reviewers/codex.md:47`.

***

**Reply in the thread** by `tmathura`, 2026-12-23T09:26:39Z, https://github.com/tmathura/copilot-plugin-cc/pull/236#discussion_r5030410840

Fixed in both files: a call that moves to the background now starts a 20-minute timer in place of the 30-minute one, so it has 30 minutes in all, the same limit as the recovery steps.
