---
kind: "pull"
number: 478
title: "[#203] Build the spec review page as Markdown that GitHub shows"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-30T23:37:41Z"
updated_at: "2026-12-30T23:46:16Z"
closed_at: "2026-12-30T23:46:11Z"
merged_at: "2026-12-30T23:46:11Z"
merge_commit: "dbed54dd7c38484607eca2fa3331314298ee19d2"
head: "feature/203-review-page-as-markdown"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/478"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,67]
version_set: null
release_runs: []
---

# PR #478: [#203] Build the spec review page as Markdown that GitHub shows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-30T23:37:41Z, https://github.com/tmathura/copilot-plugin-cc/pull/478

## Problem

The spec review page was an HTML file (#203). GitHub shows such a file as source text, so a reviewer had to download it to read it.

## Change

No release.

- `spec-review-page` now builds `review.md`. GitHub shows it with its tables, diagrams and collapsed parts.
- In a worktree, the build starts no `git`, so a `git` that lies in the main checkout cannot run.
- Before the page is written, the build checks its text for secrets, and asks GitHub's renderer to show it. Each citation must be a link there.
- `review-rounds.mjs`, the workflow rules and the constitution (3.5.1) name the new file. An old `review.html` still counts as the previous page.
- `--out` and the HTML template are gone.
- The 46 old pages are now `review.md` pages. A throwaway script moved their text to the new form, and the new builder made each page. The old files are removed. Seven of them (tickets 110, 112, 114, 126, 149, 151 and 156) lose the section "What moved", because git no longer has the commit of the page before. Each of the seven says so.

## Testing

Run locally on Windows:

- `npm ci --include=dev`, `npm run build`, `npm run check-version` and `claude plugin validate .`: exit 0.
- All test files, run in parallel: 1238 tests, 1197 pass, 0 fail, 41 skipped.
- The page tests are written again for the new form, with a fake `gh`. The build also ran once against the real GitHub, on a copy of a bug folder.

All 46 pages were opened on GitHub, on this branch: each citation is a link, each list of sources is there, and GitHub draws every diagram, also those in a closed part.

CI runs the tests on Windows and Linux.

Known small losses in the old pages: the small line above each title, and one citation in the page of ticket 227.

Not checked: a build on Linux or macOS by hand; CI runs the page tests on Linux.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: Markdown for GitHub, checked citation tokens, a Sources list, a check through `gh api markdown`, the guards of the old builder, and `review.md` left out of each rule on Markdown files.
- Decision on #135 to #139: they are done first on the HTML builder, because they are small. Their rules move to the new builder. Codex and Copilot CLI would fold them into this ticket.
- Difference: Copilot CLI builds each old page new from its notes. The plan changes the old text with a script, looks at each result, and builds a page new only when it does not come out well.
- Taken from the plan review: the builder itself checks the whole page for sensitive text before the first request (both); `review.html_url` in `scripts/history.mjs` stays (both); each citation is followed one by one (Codex); a page written by hand is never removed (Codex); the snapshot and the changes since leave the page out (Codex); no `gh` from the checkout (Codex); a citation in a code block stops the build (Copilot CLI); a link that leads into the folder is refused as the content file (Copilot CLI).
- Plan review: 1 round, Codex and Copilot CLI `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

No option was dropped after planning.

## Review rounds

Review round (`code-review`, Codex, Copilot CLI): 3 rounds, last result Codex `needs-attention`, Copilot CLI `needs-attention`, `code-review` `approve`, ended because no finding changed a requirement or a contract. Rounds 1 and 2 fixed: a page that a person saves while GitHub renders is no longer overwritten (Codex); the skip in a review, the page step and its recovery test the marker of `review.md` and of `review.html` each on its own, so a page written by hand is not skipped, committed or deleted (Codex, code-review); an old page on the disk leads to a new build (code-review); a `PATH` folder that may not be read is passed over (code-review). Rejected in round 1: Codex: a refresh must also stop when a page with the marker changed in the meantime: by design: the marker says that the page is not edited by hand, and a build replaces such a page at any time. Rejected findings: Codex: a hand-written review.md hides a built review.html from the removal for an invalid assessment: rare case: no review.html is left in the repo and the build makes none, so it needs an old branch, a page by hand and an upstream port that turns invalid; Codex: a hand-written page that is saved between two tries of the rename on Windows is overwritten: rare case: the build tests the page right before it writes, and only a save by hand within the 2 seconds in which another program locks the file is left; Codex: Step 6 lists the review page as a bug note: wrong: the line in the issue holds only the folder, and the next sentence of Step 6 gives the page its own commit; Copilot CLI: a review.md or review.html that is a link is no longer refused: wrong: the walk of the folder refuses each link before it skips a name, and two tests cover both names.

PR review: 1 round. Copilot (GitHub): one finding, rejected. CodeRabbit: not available for 15cde38f (it reviews at most 100 files, and this PR has 110). Rejected findings: Copilot (GitHub): the fake `gh` of the tests removes a comment marker that stands inside a code block: by design: the fake answers only the parts of GitHub's Markdown that the tests use, and a real build asks GitHub itself.

PR review round 1 (2026-12-31, head 15cde38f): Copilot (GitHub) 1 open issue, 1 findings (review 6567928274); CodeRabbit: skipped, more files than its free plan reviews

rejected: Copilot (GitHub): the fake gh of the tests removes a comment marker that stands inside a code block: by design: the fake answers only the parts of GitHub's Markdown that the tests use, and a real build asks GitHub itself

## State

Nothing is left open.

Closes #203

***

**Comment** by `coderabbitai[bot]`, 2026-12-30T23:37:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/478#issuecomment-8238206861

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!IMPORTANT]
> ## Review skipped
> 
> Too many files!
> 
> This PR contains 110 files, which is 10 over the limit of 100.
> 
> To get a review, reduce the PR to 100 files or fewer by splitting it into smaller PRs or changing its base branch.
> 
> Upgrade to a paid plan to raise the limit.
> 
> This organization's CodeRabbit subscription is cancelled. Resubscribe in [Billing](https://app.coderabbit.ai/settings/billing?orgId=0b20bd7d-0a87-4a0b-9360-a3dc3b53d982) to continue reviews beyond the free-tier limit.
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
> - **Run ID**: `6d8a734b-d884-46ee-a183-3b6854c57001`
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
> Reviewing files that changed from the base of the PR and between 6935cf508c07115cdf034ee64c0ff18c1fe78a20 and 15cde38f0c9c12c4ba4e2a12694a259c213cb5d8.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 110</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/skills/spec-review-page/SKILL.md`
> * `.claude/skills/spec-review-page/build.py`
> * `.claude/skills/spec-review-page/template.html`
> * `.claude/skills/workflow-common/BUG-TRIAGE.md`
> * `.claude/skills/workflow-common/EXPORT.md`
> * `.claude/skills/workflow-common/RECOVERY.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/review-rounds.mjs`
> * `.claude/skills/workflow-manual/SKILL.md`
> * `.claude/skills/workflow-manual/resume.md`
> * `.gitattributes`
> * `.specify/bugs/061-show-review-context/review.html`
> * `.specify/bugs/061-show-review-context/review.md`
> * `.specify/bugs/098-stop-kept-gate-copilot/review.html`
> * `.specify/bugs/098-stop-kept-gate-copilot/review.md`
> * `.specify/bugs/107-split-events-at-lf-only/review.html`
> * `.specify/bugs/107-split-events-at-lf-only/review.md`
> * `.specify/bugs/110-skip-files-behind-junction/review.html`
> * `.specify/bugs/110-skip-files-behind-junction/review.md`
> * `.specify/bugs/111-keep-typed-text-unchanged/review.html`
> * `.specify/bugs/111-keep-typed-text-unchanged/review.md`
> * `.specify/bugs/112-use-remote-default-branch/review.html`
> * `.specify/bugs/112-use-remote-default-branch/review.md`
> * `.specify/bugs/113-list-untracked-from-root/review.html`
> * `.specify/bugs/113-list-untracked-from-root/review.md`
> * `.specify/bugs/114-check-stored-pid-belongs/review.html`
> * `.specify/bugs/114-check-stored-pid-belongs/review.md`
> * `.specify/bugs/116-limit-git-in-session-end/review.html`
> * `.specify/bugs/116-limit-git-in-session-end/review.md`
> * `.specify/bugs/117-free-dead-reclaim-lock/review.html`
> * `.specify/bugs/117-free-dead-reclaim-lock/review.md`
> * `.specify/bugs/118-leave-closed-job-queued/review.html`
> * `.specify/bugs/118-leave-closed-job-queued/review.md`
> * `.specify/bugs/119-remove-files-of-failed-launch/review.html`
> * `.specify/bugs/119-remove-files-of-failed-launch/review.md`
> * `.specify/bugs/120-keep-finished-answer/review.html`
> * `.specify/bugs/120-keep-finished-answer/review.md`
> * `.specify/bugs/123-list-every-accepted-flag/review.html`
> * `.specify/bugs/123-list-every-accepted-flag/review.md`
> * `.specify/bugs/125-name-volume-without-links/review.html`
> * `.specify/bugs/125-name-volume-without-links/review.md`
> * `.specify/bugs/126-state-folder-owner-only/review.html`
> * `.specify/bugs/126-state-folder-owner-only/review.md`
> * `.specify/bugs/149-skip-files-through-links/review.html`
> * `.specify/bugs/149-skip-files-through-links/review.md`
> * `.specify/bugs/151-safe-session-name/review.html`
> * `.specify/bugs/151-safe-session-name/review.md`
> * `.specify/bugs/153-keep-tools-out-of-git-folder/review.html`
> * `.specify/bugs/153-keep-tools-out-of-git-folder/review.md`
> * `.specify/bugs/156-copy-logged-in-accounts/review.html`
> * `.specify/bugs/156-copy-logged-in-accounts/review.md`
> * `.specify/bugs/159-verdict-after-empty-turn/review.html`
> * `.specify/bugs/159-verdict-after-empty-turn/review.md`
> * `.specify/bugs/215-allow-rg-search-tool/review.html`
> * `.specify/bugs/215-allow-rg-search-tool/review.md`
> * `.specify/bugs/217-keep-run-going-on-log-error/review.html`
> * `.specify/bugs/217-keep-run-going-on-log-error/review.md`
> * `.specify/bugs/218-show-jobs-with-bad-log/review.html`
> * `.specify/bugs/218-show-jobs-with-bad-log/review.md`
> * `.specify/bugs/219-save-final-job-status/review.html`
> * `.specify/bugs/219-save-final-job-status/review.md`
> * `.specify/bugs/220-accept-ended-process/review.html`
> * `.specify/bugs/220-accept-ended-process/review.md`
> * `.specify/bugs/221-pick-right-review-target/review.html`
> * `.specify/bugs/221-pick-right-review-target/review.md`
> * `.specify/bugs/222-review-against-default-branch/review.html`
> * `.specify/bugs/222-review-against-default-branch/review.md`
> * `.specify/bugs/223-limit-untracked-file-text/review.html`
> * `.specify/bugs/223-limit-untracked-file-text/review.md`
> * `.specify/bugs/224-free-busy-state-lock/review.html`
> * `.specify/bugs/224-free-busy-state-lock/review.md`
> * `.specify/bugs/225-one-job-list-per-workspace/review.html`
> * `.specify/bugs/225-one-job-list-per-workspace/review.md`
> * `.specify/bugs/226-delete-locked-files-later/review.html`
> * `.specify/bugs/226-delete-locked-files-later/review.md`
> * `.specify/bugs/227-fix-draft-security-advisory/review.html`
> * `.specify/bugs/227-fix-draft-security-advisory/review.md`
> * `.specify/bugs/268-keep-review-result/review.html`
> * `.specify/bugs/268-keep-review-result/review.md`
> * `.specify/bugs/283-stop-job-on-file-error/review.html`
> * `.specify/bugs/283-stop-job-on-file-error/review.md`
> * `.specify/bugs/297-fence-new-file-text/review.html`
> * `.specify/bugs/297-fence-new-file-text/review.md`
> * `.specify/bugs/298-split-new-file-text/review.html`
> * `.specify/bugs/298-split-new-file-text/review.md`
> * `.specify/bugs/305-end-run-with-open-output/review.html`
> * `.specify/bugs/305-end-run-with-open-output/review.md`
> * `.specify/bugs/317-use-absolute-work-tree/review.html`
> * `.specify/bugs/317-use-absolute-work-tree/review.md`
> * `.specify/bugs/327-check-working-folder/review.html`
> * `.specify/bugs/327-check-working-folder/review.md`
> * `.specify/bugs/335-fix-second-security-advisory/review.html`
> * `.specify/bugs/335-fix-second-security-advisory/review.md`
> * `.specify/bugs/337-fix-third-security-advisory/review.html`
> * `.specify/bugs/337-fix-third-security-advisory/review.md`
> * `.specify/memory/constitution.md`
> * `.specify/specs/108-copilot-reviews-whole-diff/review.html`
> * `.specify/specs/108-copilot-reviews-whole-diff/review.md`
> * `.specify/specs/115-typed-text-stays-text/review.html`
> * `.specify/specs/115-typed-text-stays-text/review.md`
> * `.specify/specs/124-remove-unused-and-repeated-code/review.html`
> * `.specify/specs/124-remove-unused-and-repeated-code/review.md`
> * `.specify/specs/127-remove-patches-after-cancel/review.html`
> * `.specify/specs/127-remove-patches-after-cancel/review.md`
> * `CLAUDE.md`
> * `docs/development.md`
> * `tests/fake-gh-fixture.mjs`
> * `tests/review-rounds.test.mjs`
> * `tests/spec-review-page.test.mjs`
> 
> </dd>
> </dl>
> </details>
> 
> You can disable this status message by setting the `reviews.review_status` to `false` in the CodeRabbit configuration file.

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=478)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Review (COMMENTED, on commit `15cde38f0c9c12c4ba4e2a12694a259c213cb5d8`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-30T23:43:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/478#pullrequestreview-6567928274

<!-- ccr-overview-v2 -->

### 🟡 Changes recommended

The fake Markdown validator mishandles literal HTML-comment markers inside fenced code, deleting subsequent content and rejecting valid Markdown.

<details open>
<summary><strong>1 open issue</strong></summary>

- <picture><source media="(prefers-color-scheme: dark)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-dark.svg"><source media="(prefers-color-scheme: light)" srcset="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.svg"><img src="https://github.githubassets.com/static/images/icons/copilot-code-review/medium-v2-light.png" alt="Medium severity" width="62" height="18" align="texttop"></picture> [Preserve HTML-comment-like text inside fenced code blocks](https://github.com/tmathura/copilot-plugin-cc/pull/478#discussion_r5104251956) · New
</details>

<details>
<summary><strong>What changed in this PR</strong></summary>

Moves planning review pages from HTML to Markdown so reviewers can read them directly on GitHub. This changes development tooling and documentation, not the plugin runtime; no release is planned.

**Changes:**
- Generates Markdown pages with citation checks and GitHub rendering validation.
- Updates workflow rules for Markdown pages while preserving legacy-page handling.
- Migrates existing pages and adds offline renderer fixtures and workflow tests.

| File | Description |
| ---- | ----------- |
| `tests/​review-rounds.test.mjs` | Tests Markdown freshness and legacy fallback. |
| `tests/​fake-gh-fixture.mjs` | Adds offline renderer and executable fixtures. |
| `docs/​development.md` | Updates review-page workflow documentation. |
| `CLAUDE.md` | Updates the generated-page filename. |
| `.specify/​memory/​constitution.md` | Updates page terminology and constitution version. |
| `.specify/​bugs/​335-fix-second-security-advisory/​review.md` | Migrates ticket 335’s page to Markdown. |
| `.specify/​bugs/​327-check-working-folder/​review.md` | Migrates ticket 327’s page to Markdown. |
| `.specify/​bugs/​297-fence-new-file-text/​review.md` | Migrates ticket 297’s page to Markdown. |
| `.specify/​bugs/​283-stop-job-on-file-error/​review.md` | Migrates ticket 283’s page to Markdown. |
| `.specify/​bugs/​268-keep-review-result/​review.md` | Migrates ticket 268’s page to Markdown. |
| `.specify/​bugs/​227-fix-draft-security-advisory/​review.md` | Migrates ticket 227’s page to Markdown. |
| `.specify/​bugs/​223-limit-untracked-file-text/​review.md` | Migrates ticket 223’s page to Markdown. |
| `.specify/​bugs/​222-review-against-default-branch/​review.md` | Migrates ticket 222’s page to Markdown. |
| `.specify/​bugs/​221-pick-right-review-target/​review.md` | Migrates ticket 221’s page to Markdown. |
| `.specify/​bugs/​220-accept-ended-process/​review.md` | Migrates ticket 220’s page to Markdown. |
| `.specify/​bugs/​219-save-final-job-status/​review.md` | Migrates ticket 219’s page to Markdown. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​review.md` | Migrates ticket 218’s page to Markdown. |
| `.specify/​bugs/​217-keep-run-going-on-log-error/​review.md` | Migrates ticket 217’s page to Markdown. |
| `.specify/​bugs/​215-allow-rg-search-tool/​review.md` | Migrates ticket 215’s page to Markdown. |
| `.specify/​bugs/​156-copy-logged-in-accounts/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​review.md` | Migrates ticket 153’s page to Markdown. |
| `.specify/​bugs/​151-safe-session-name/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​149-skip-files-through-links/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​126-state-folder-owner-only/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​125-name-volume-without-links/​review.md` | Migrates ticket 125’s page to Markdown. |
| `.specify/​bugs/​123-list-every-accepted-flag/​review.md` | Migrates ticket 123’s page to Markdown. |
| `.specify/​bugs/​118-leave-closed-job-queued/​review.md` | Migrates ticket 118’s page to Markdown. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​review.md` | Migrates ticket 117’s page to Markdown. |
| `.specify/​bugs/​113-list-untracked-from-root/​review.md` | Migrates ticket 113’s page to Markdown. |
| `.specify/​bugs/​112-use-remote-default-branch/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​110-skip-files-behind-junction/​review.md` | Migrates page; explains missing baseline. |
| `.specify/​bugs/​107-split-events-at-lf-only/​review.md` | Migrates ticket 107’s page to Markdown. |
| `.specify/​bugs/​061-show-review-context/​review.md` | Migrates ticket 61’s page to Markdown. |
| `.gitattributes` | Marks Markdown review pages as generated. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | Updates separate page-commit instructions. |
| `.claude/​skills/​workflow-manual/​resume.md` | Recognizes interrupted Markdown page steps. |
| `.claude/​skills/​workflow-common/​review-rounds.mjs` | Excludes generated Markdown from freshness checks. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Handles exclusions for both page formats. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | Updates page building and validation instructions. |
| `.claude/​skills/​workflow-common/​RECOVERY.md` | Protects handwritten pages during recovery. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | Covers sensitive-text checks for both formats. |
| `.claude/​skills/​workflow-common/​BUG-TRIAGE.md` | Updates page handling for invalid assessments. |
| `tests/​spec-review-page.test.mjs` | This file's changes may not have been reviewed. |
| `.specify/​specs/​127-remove-patches-after-cancel/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​specs/​127-remove-patches-after-cancel/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​specs/​124-remove-unused-and-repeated-code/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​specs/​115-typed-text-stays-text/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​specs/​115-typed-text-stays-text/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​specs/​108-copilot-reviews-whole-diff/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​specs/​108-copilot-reviews-whole-diff/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​337-fix-third-security-advisory/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​337-fix-third-security-advisory/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​335-fix-second-security-advisory/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​327-check-working-folder/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​317-use-absolute-work-tree/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​317-use-absolute-work-tree/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​305-end-run-with-open-output/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​305-end-run-with-open-output/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​298-split-new-file-text/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​298-split-new-file-text/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​297-fence-new-file-text/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​283-stop-job-on-file-error/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​268-keep-review-result/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​227-fix-draft-security-advisory/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​226-delete-locked-files-later/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​226-delete-locked-files-later/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​225-one-job-list-per-workspace/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​225-one-job-list-per-workspace/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​224-free-busy-state-lock/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​224-free-busy-state-lock/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​223-limit-untracked-file-text/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​222-review-against-default-branch/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​221-pick-right-review-target/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​220-accept-ended-process/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​219-save-final-job-status/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​218-show-jobs-with-bad-log/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​217-keep-run-going-on-log-error/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​215-allow-rg-search-tool/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​159-verdict-after-empty-turn/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​156-copy-logged-in-accounts/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​153-keep-tools-out-of-git-folder/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​151-safe-session-name/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​149-skip-files-through-links/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​126-state-folder-owner-only/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​125-name-volume-without-links/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​123-list-every-accepted-flag/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​120-keep-finished-answer/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​120-keep-finished-answer/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​119-remove-files-of-failed-launch/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​119-remove-files-of-failed-launch/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​118-leave-closed-job-queued/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​117-free-dead-reclaim-lock/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​116-limit-git-in-session-end/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​116-limit-git-in-session-end/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​114-check-stored-pid-belongs/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​114-check-stored-pid-belongs/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​113-list-untracked-from-root/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​112-use-remote-default-branch/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​111-keep-typed-text-unchanged/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​111-keep-typed-text-unchanged/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​110-skip-files-behind-junction/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​107-split-events-at-lf-only/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​098-stop-kept-gate-copilot/​review.md` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​098-stop-kept-gate-copilot/​review.html` | This file's changes may not have been reviewed. |
| `.specify/​bugs/​061-show-review-context/​review.html` | This file's changes may not have been reviewed. |
| `.claude/​skills/​spec-review-page/​template.html` | This file's changes may not have been reviewed. |
| `.claude/​skills/​spec-review-page/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​spec-review-page/​build.py` | This file's changes may not have been reviewed. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `15cde38f0c9c12c4ba4e2a12694a259c213cb5d8`)** by `tmathura`, 2026-12-30T23:45:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/478#pullrequestreview-6567945287

_(empty)_

***

**Review thread on `tests/fake-gh-fixture.mjs` line 35 (resolved)** by `copilot-pull-request-reviewer`, 2026-12-30T23:43:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/478#discussion_r5104251956

Removing HTML comments before protecting code blocks makes the fake reject valid Markdown. A closed fenced block containing the literal `<!-- example` deletes the rest of the page, including Sources, although GitHub displays that text as code. Distinguish code from HTML comments before removing comments, and add a regression case for this input.

***

**Reply in the thread** by `tmathura`, 2026-12-30T23:45:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/478#discussion_r5104267007

Not changed. The fake answers only the parts of GitHub's Markdown that the tests use, as the comment at its top says. No test has a comment marker inside a code block, so no result is wrong. A real build asks GitHub itself, which shows such text as code.
