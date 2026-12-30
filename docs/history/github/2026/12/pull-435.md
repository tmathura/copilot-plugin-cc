---
kind: "pull"
number: 435
title: "[#129] Correct the small mistakes the documentation review found"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T01:12:34Z"
updated_at: "2026-12-30T01:18:07Z"
closed_at: "2026-12-30T01:18:02Z"
merged_at: "2026-12-30T01:18:02Z"
merge_commit: "a1c249db7c2fdacd2f05123100e1016182633cab"
head: "feature/129-correct-small-doc-mistakes"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/435"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: null
release_runs: []
---

# PR #435: [#129] Correct the small mistakes the documentation review found

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T01:12:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/435

## Problem

The documentation review found statements in the docs that do not match the code (#129).

## Change

No release.

- `docs/configuration.md` names the three variables that the plugin removes from the environment of Copilot.
- `docs/operations.md` and the README say what `/copilot:status` shows: the queued and running jobs, the last finished one, the others among the 8 newest, and, with a job id, up to 4 progress lines for a queued, running or failed job.
- `docs/conventions.md` names `tests/fake-copilot-fixture.mjs` and this repo's own helpers.
- `UPSTREAM.md` keeps the checked commit and has no date that gets old.
- `docs/development.md` says that the quickstart of the port spec is history and not the rule for a release run.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1165 tests, 1121 pass, 0 fail, 44 skipped.
- Each statement was compared with the code: `lib/copilot.mjs`, `lib/job-control.mjs`, `lib/render.mjs` and `commands/status.md`.

CI runs the tests on Windows and Linux.

Not checked: nothing more.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: each statement is checked against the code of today, the date in `UPSTREAM.md` goes away, and the old spec folder stays as it is.
- Taken from the blind plans and the plan review: the list can show more than 8 jobs, because jobs at work and the last finished one always show; "up to 4 progress lines", and only for jobs that are queued, running or failed; `docs/operations.md` says it too.
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 1 round, last result Codex needs-attention, Copilot CLI approve, `code-review` approve, docs check approve, ended because no finding changed a requirement or a contract. Rejected findings: Codex: the docs do not say that status --json also gives the progress lines in the list without a job ID: by design: docs/companion-cli.md documents progressPreview for each job of the JSON output, and the README and docs/operations.md describe the normal display.
PR review: 1 round (Copilot (GitHub): no open issues). CodeRabbit: not available for e911aa5a (review limit reached). Rejected findings: none.

### Copilot (GitHub) closing review (2026-12-30, head e911aa5): Copilot (GitHub) no open issues (review 6553839182)

## State

Nothing is left open.

Closes #129

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T01:12:41Z, https://github.com/tmathura/copilot-plugin-cc/pull/435#issuecomment-8205776959

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 4 minutes.**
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
> - **Run ID**: `0b5af0c9-f6d4-4ca9-ab86-abb39599212e`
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
> Reviewing files that changed from the base of the PR and between 24801d1b777e9ba7971b1199b2e4badf5b0f5916 and e911aa5a57873bb7fe0af3ccc3158d1c29e838dc.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 6</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `README.md`
> * `UPSTREAM.md`
> * `docs/configuration.md`
> * `docs/conventions.md`
> * `docs/development.md`
> * `docs/operations.md`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=435)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `e911aa5a57873bb7fe0af3ccc3158d1c29e838dc`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T01:14:46Z, https://github.com/tmathura/copilot-plugin-cc/pull/435#pullrequestreview-6553839182

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are reported for this documentation-only update.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Corrects documentation inaccuracies identified in #129, aligning guidance with current plugin behavior. This is documentation-only; no release is planned.

**Changes:**
- Clarifies status job selection, progress limits, and removed environment variables.
- Points testing guidance to this repository’s fixtures and helpers.
- Removes a stale upstream date and distinguishes current release rules from historical guidance.

| File | Description |
| ---- | ----------- |
| `UPSTREAM.md` | Removes the dated claim, retaining the checked commit. |
| `README.md` | Clarifies default status selection and progress limits. |
| `docs/​operations.md` | Specifies status selection and progress-preview conditions. |
| `docs/​development.md` | Distinguishes current release rules from the historical quickstart. |
| `docs/​conventions.md` | References this repository’s fake CLI and helpers. |
| `docs/​configuration.md` | Names the three removed environment variables. |
</details>

<sub>Review effort: Balanced</sub>
