---
kind: "pull"
number: 480
title: "[#204] Colour changed diagram boxes and allow alert boxes on the page"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-31T00:45:26Z"
updated_at: "2026-12-31T01:10:48Z"
closed_at: "2026-12-31T01:10:44Z"
merged_at: "2026-12-31T01:10:44Z"
merge_commit: "06483cb15a7562abdeef5de821b33992cdf2ee25"
head: "feature/204-colour-diagrams-and-alerts"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/480"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,65]
version_set: null
release_runs: []
---

# PR #480: [#204] Colour changed diagram boxes and allow alert boxes on the page

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T00:45:26Z, https://github.com/tmathura/copilot-plugin-cc/pull/480

## Problem

The diagrams of the review page showed every box in the same way, and its main point looked like the rest of the text (#204).

## Change

No release.

- The skill gives fixed colours for removed, new and changed boxes in a flowchart, and says how to write the lines.
- It allows at most two GitHub alert boxes on a page, and says which one fits where and how to write it.
- The build refuses a page with an alert box that GitHub does not draw, also one of a kind that GitHub does not know, such as `[!INFO]`. The issue says that this cannot be checked, but GitHub's answer shows it.
- The skill says that the build cannot check colours, or whether a diagram draws, and that the owner looks at them on GitHub.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1241 tests, 1200 pass, 0 fail, 41 skipped.
- Three new tests: a citation in an alert box is a link, a box that GitHub does not draw stops the build (in a list item, of an unknown kind, and with the marker not on the first line), and a marker in code is no box. GitHub's answer for a good and a broken box was tried with a neutral sample.

A sample page was built and posted as a comment on this PR, without its links, and Claude looked at it in a browser on 2026-12-31:

- Light theme: the diagram draws. The removed box is light red, the new one light green and the changed one light yellow, each with dark text that is easy to read. The boxes that stay the same have GitHub's own colour. `WARNING` shows as an amber box and `IMPORTANT` as a purple one.
- Dark theme: the three boxes keep the same light colours and dark text, so they stay easy to read on the dark page. The other boxes are dark. Both alert boxes show as in the light theme.

CI runs the tests on Windows and Linux.

Not checked: no tool checks the colours or the diagrams; they are looked at by eye only. Any text outside code that looks like a marker, also in a title or a file name, is refused too (known limit).

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: rule text in `SKILL.md` only, after #203, with the colours, the boxes and the look in GitHub's preview as the issue says.
- Difference: Copilot CLI would skip the test of a citation in a box. The plan keeps it, because the issue names it and it is small.
- Taken from the plan review: `class` and `style` lines get no `;` either (both); each changed box gets its class (Codex); the page that is looked at has all three colours and two named boxes (Codex).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 2 rounds, last result Codex `needs-attention`, Copilot CLI `approve`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rejected in round 1: Codex: a source file with an alert marker in its name stops the build: rare case: it needs a planning file whose name holds a marker, and the message names the marker; Copilot CLI: a stray closing code tag in the answer of GitHub switches the check off: wrong: GitHub removes a stray closing tag from its answer, tried with a neutral sample. Rejected findings: Codex: a misspelled box name with a digit in it, such as [!WARNING1], passes the build: rare case: it needs a typing error with a digit, and the marker then stays visible as text on the page that the owner looks at.

PR review: 2 rounds. Round 1: Copilot (GitHub) one finding, fixed (the fake GitHub answer drew a box for a marker that is not on the first line of its quote); CodeRabbit: not available for 19bf4809 (review limit reached). The fix got a local pass, last result Codex `approve`, Copilot CLI `approve`, `code-review` `approve`. Round 2: Copilot (GitHub) one finding, rejected; CodeRabbit: not available for bc1f37e6 (review limit reached). Rejected findings: Copilot (GitHub): the fake GitHub answer draws a box in a details part and after a quote line that goes on with no mark: by design: the fake gives only the few parts of GitHub that the tests use, the build looks for a leftover marker in the same way for each place, and that check has tests.

PR review round 3 (2026-12-31, head bc1f37e6): Copilot (GitHub) 1 finding (review 6568592920); CodeRabbit: skipped, review limit reached

rejected: Copilot (GitHub): the fake GitHub answer draws a box in a details part and after a quote line that goes on with no mark: by design: the fake gives only the few parts of GitHub that the tests use, the build looks for a leftover marker in the same way for each place, and that check has tests

## State

Nothing is left open.

Closes #204

***

**Comment** by `coderabbitai[bot]`, 2026-12-31T00:45:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#issuecomment-8239693062

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!WARNING]
> ## Review limit reached
> 
> You've used all free OSS reviews for now. Wait for the free limit to reset to keep reviewing this public repository.
> 
> **Next included review available in 11 minutes.**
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
> - **Run ID**: `7575bcd2-7965-42f0-9a6d-3deff769e775`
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
> Reviewing files that changed from the base of the PR and between 9e04bb84a019b45a7afb37d501871356ddf3e379 and bc1f37e68d09e89ccbca8515af642dc9b79dbc2d.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 4</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/spec-review-page/SKILL.md`
> * `.claude/skills/spec-review-page/build.py`
> * `tests/fake-gh-fixture.mjs`
> * `tests/spec-review-page.test.mjs`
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



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=480)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-31T00:45:36Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#issuecomment-8239693455

A sample of the colours and the alert boxes, to look at in the light and the dark theme. The build made the page from a sample spec; the links to its lines are left out here.

## How it works

```mermaid
flowchart LR
  A[Read the notes] --> B[Old check: removed]
  A --> C[GitHub shows the page: new]
  C --> D[List of sources: moved to the end]
  D --> E[Write the page]
  classDef removed fill:#ffebe9,stroke:#cf222e,color:#1f2328
  classDef added fill:#dafbe1,stroke:#1a7f37,color:#1f2328
  classDef changed fill:#fff8c5,stroke:#9a6700,color:#1f2328
  class B removed
  class C added
  class D changed
```

*One box is removed, one is new and one is changed. The first and the last box stay the same.*

## What breaks for someone else

> [!WARNING]
> An old page with a wrong box no longer builds.
>
> Correct the box, then build again.

| Who | What changes |
| --- | --- |
| A page with a wrong box | The build stops |

## What to check before approving

> [!IMPORTANT]
> Item 1 is the decision of this change.

1. Are two boxes on a page enough?
2. Is the list of sources easy to find at the end?

***

**Review (COMMENTED, on commit `19bf48093eed20ff9ac06f908693da6caa86fe2d`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-31T00:49:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#pullrequestreview-6568478628

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The fake GitHub fixture incorrectly removes alert markers from later blockquote lines, masking a builder failure that needs regression coverage.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Only remove alert markers at the start of blockquotes](https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104665210) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Improves the Markdown review-page workflow with diagram colours and GitHub alerts. This is a tooling-only change; no plugin release is required.

**Changes:**
- Defines colours for removed, new and changed diagram boxes, plus alert-writing rules.
- Rejects alert markers that remain visible after GitHub rendering.
- Adds alert fixtures and tests; diagram rendering and colours remain visual checks.

| File | Description |
| ---- | ----------- |
| `tests/​spec-review-page.test.mjs` | Tests alert citations, rejected alerts and markers in code. |
| `tests/​fake-gh-fixture.mjs` | Adds simulated GitHub alert rendering. |
| `.claude/​skills/​spec-review-page/​SKILL.md` | Documents colours, alerts and visual checks. |
| `.claude/​skills/​spec-review-page/​build.py` | Rejects undrawn alert markers in rendered text. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `bc1f37e68d09e89ccbca8515af642dc9b79dbc2d`)** by `tmathura`, 2026-12-31T01:01:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#pullrequestreview-6568559750

_(empty)_

***

**Review (COMMENTED, on commit `bc1f37e68d09e89ccbca8515af642dc9b79dbc2d`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-31T01:05:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#pullrequestreview-6568592920

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The fake GitHub fixture accepts alert placements that GitHub leaves unchanged, masking the builder’s rejection path and requiring boundary handling fixes and refusal tests.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Preserve alert markers inside details and across blockquote boundaries](https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104763132) · New
</details>

<details>
<summary><strong>1 resolved since last review</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Only remove alert markers at the start of blockquotes](https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104665210)
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `bc1f37e68d09e89ccbca8515af642dc9b79dbc2d`)** by `tmathura`, 2026-12-31T01:10:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#pullrequestreview-6568634356

_(empty)_

***

**Review thread on `tests/fake-gh-fixture.mjs` (resolved, outdated)** by `copilot-pull-request-reviewer`, 2026-12-31T00:49:21Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104665210

This matches an alert marker on any quote line, not just the first line of the blockquote. For example, `> Intro\n> [!NOTE]\n> Body` has its marker removed by the fake, so the builder accepts it, although GitHub leaves that misplaced marker visible. Preserve markers within an existing quote and add a regression case so the fake does not hide this failure path.

***

**Reply in the thread** by `tmathura`, 2026-12-31T01:01:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104737444

Confirmed and fixed. GitHub leaves the marker as text when it is not on the first line of its quote. The fake now does the same, and the test on boxes that GitHub does not draw has this case. The build itself was right already.

***

**Review thread on `tests/fake-gh-fixture.mjs` line 45 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-31T01:05:44Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104763132

The fake removes alert markers inside `<details>` and after unquoted continuation lines in an existing blockquote (for example, `> Intro\ncontinued introduction\n> [!NOTE]\n> Body`), although GitHub leaves those markers visible. This makes the fake accept invalid alert placements and masks the builder's rejection path. Track container and blockquote boundaries before converting alerts, and add refusal tests for both cases.

***

**Reply in the thread** by `tmathura`, 2026-12-31T01:10:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/480#discussion_r5104794743

True, but rejected by design. GitHub leaves the marker as text in both places (tried today). The fake gives only the few parts of GitHub's Markdown that the tests use, and following containers would need a small Markdown parser in it. The build does not look at the place of a box: it refuses each page where a marker stays as text, and a test with three such pages covers that check.
