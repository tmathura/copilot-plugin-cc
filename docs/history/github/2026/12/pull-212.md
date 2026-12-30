---
kind: "pull"
number: 212
title: "[#162] Keep the history of each change in the repo, and backfill it"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-21T16:47:33Z"
updated_at: "2026-12-21T20:19:15Z"
closed_at: "2026-12-21T20:19:09Z"
merged_at: "2026-12-21T20:19:09Z"
merge_commit: "c6eb234fa5059350472e12bf9c100390df785c9b"
head: "feature/162-keep-change-history-in-repo"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/212"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,139]
version_set: null
release_runs: []
---

# PR #212: [#162] Keep the history of each change in the repo, and backfill it

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-21T16:47:33Z, https://github.com/tmathura/copilot-plugin-cc/pull/212

## Problem

Much of the history of this project was stored only on GitHub: the issue text, the PR bodies (`## Change`, `## Testing`), the plans of tickets made in Claude plan mode, the release run tables, and decisions that never became a ticket. The squash commit on `main` held the branch commit messages, not the PR body (`squash_merge_commit_message=COMMIT_MESSAGES`). If the issues were lost, or the project moved away from GitHub, that history would be gone. See #162.

## Change

A port of claude-runway #24 (its PR #26), with the fixes that #162's own plan review found in it.

- **Decision records** in `docs/decisions/` (MADR, one file each): 0001 to 0007 give the form of the record with the compared standards and their sources, the split by year and month, the text files as the source, why `main` is not rewritten, the history of a ticket written once in the PR body, and the export as its own PR at the end of the workflow.
- **`scripts/history.mjs`** (`npm run history -- export|build|check|scan`):
  - `export` copies every issue, PR and release from GitHub to `docs/history/github/<yyyy>/<mm>/`, one file each, and checks each text for secrets and private details before it writes (a private detail becomes `[removed: <kind>]`; a public secret stops the export with exit 4, before any file is written).
  - `build` writes one entry per ticket (`docs/history/<yyyy>/<mm>/ticket-NNN.md`), one per release run, the month indexes, `current-state.md`, `open.md` and `gaps.md`. Writes are staged and finished after a crash.
  - `check` finds a stale or hand-edited built page, a dead link, and sensitive text; `npm test` runs it.
  - `scan` is the pattern check for any text before a commit, a PR body, a comment or a reviewer prompt.
- **Backfill:** 65 ticket entries (one for each of the 65 merged PRs), 14 release run entries, and the raw copies of 105 issues, 72 PRs and 26 releases, as GitHub held them on 2026-12-09. Each entry is marked backfilled, with its sources; a fact that no source gives says `not recorded` (4 gaps, listed in `docs/history/gaps.md`).
- **The workflow from now on** (`.claude/skills/workflow-*`, `EXPORT.md`, `docs/development.md`): the PR body is the record of a ticket; after each merge, the ticket's export PR (`export/<n>-history`) copies the new items, merges with CI and the bot reviewers but without the Codex and Copilot loop, and is not exported itself. The sensitive-text checks run before each commit, each text written to GitHub, each read of GitHub text, and each reviewer call.
- **Constitution** 3.1.1 to 3.2.0 (minor): the "Development workflow" section allows the export PR, with its limits (one more branch and PR per ticket, after its merge; only files the export command wrote; tests, CI and the bot reviewers still run; a hand-written change makes it a normal PR). No principle changes, so the level is minor.
- **Repo setting:** `squash_merge_commit_title` `COMMIT_OR_PR_TITLE` to `PR_TITLE`, and `squash_merge_commit_message` `COMMIT_MESSAGES` to `PR_BODY`, set just before this PR's merge. The workflow also passes the checked title and body to `gh pr merge`.
- `CLAUDE.md` tells a new session to read `docs/history/current-state.md` first.

No file under `plugins/copilot/` or `.claude-plugin/marketplace.json` changes: this is not a release.

## Testing

Ran locally on Windows, on the last head of the code review loop:

- `npm run build`: passed.
- `npm test`: 621 tests, 579 passed, 0 failed, 42 skipped (`tests/history.test.mjs` covers the export, build, check and scan paths, the crash recovery, the link guards and the sensitive-text patterns).
- `npm run check-version`: "All version metadata matches 1.0.26."
- `claude plugin validate .`: passed.
- `npm run history -- build`, then `npm run history -- check` with the private-word list: passed, no change.
- Each merged PR has a ticket entry (a script compared the 65 merged PRs with the entries' PR links: none missing).
- The sensitive-text checks (the patterns in `scripts/history.mjs` and a read) ran on the export, the backfill, each commit, each reviewer prompt and each text written to GitHub. Finds, reported to the owner: in the export, 20 private terms, replaced with `[removed: private term]`; in this PC's run, 1 home folder path and 1 password or key value (made-up test samples, stopped before a commit) and 7 email addresses (the owner's own, already public); in the second PC's run, finds of 6 kinds (email address, password or key value, private term, home folder path, cookie, private key), whose counts that run did not record. No secret is public.

CI runs the same build and tests on Ubuntu, macOS and Windows.

Not checked:

- Part 5 (the first PC's memory files and session transcripts). By the owner's decision of 2026-12-10 it is not a gate for this merge; it is left for #163.
- The ticket's own export PR runs after this merge, as the workflow's last step; its result is in its own PR.
- Reading the record with the network off was not tried by a person; the record links only to files in the repo.

## Plan comparison

- Codex and Copilot wrote blind plans for #162 on 2026-12-07. All three plans agreed on MADR records in `docs/decisions/`, one file per entry in month folders, a raw copy of GitHub, built pages with a stale check in `npm test`, `PR_BODY`, a sensitive-text scan, and the export PR as the last step. Runway's design has each of these.
- Where the blind plans differed: the constitution version (Codex 4.0.0, Copilot and Claude 3.2.0; taken 3.2.0, because the amendment adds one bounded case to the workflow section, not a changed principle); the folder shape (Copilot `YYYY-MM/`, Claude `YYYY/MM/`; taken `YYYY/MM/`, as runway); a separate scanner script (Copilot; not taken, runway's `scan` in `scripts/history.mjs` does it); the export PR's branch name (Copilot: a name the ticket checks accept; not taken, the port keeps runway's `export/<n>-history` and its exceptions); an export PR that falls behind is rebuilt from the latest `main`, not merged by hand (Codex; taken in runway's form: step 11 merges `origin/main`, takes `main`'s side of each conflict, and runs the export again).
- #162's own plan then ran 102 plan review rounds without approval from both reviewers. The owner chose the port instead on 2026-12-09, and folded #163 in as Part 5. The 102-round plan found five defects in runway (the plan's section 3, items 1 to 5), which this port fixes; the port plan review added items 6 to 13 and the export PR scan in item 2. The plan is in the comments of this issue.
- Not taken from #162's own plan: the separate scanner script, the allow and redact list (runway's `--terms` and `--acknowledged` lists do the same job), one entry per issue (runway gives each later PR of a ticket its own `pr-NNN.md`), citations of the squash commit body, and the many guards on the export PR's recovery. #177 makes the export read only changed items.

Dropped after planning, in the review rounds: `git diff --text` for the check before a working-tree review (it put binary bytes in the scanned text; replaced by plain diffs and a full check of each changed text file); `git cat-file -e` to tell whether the last commit holds a path (its exit code is the same for a missing path and a failure; replaced by `git ls-tree`); a path check in step 10 that only the branch's own script ran (replaced by a git-only check before any branch code runs).

## Review rounds

Review round (`code-review`, Codex, Copilot): 103 rounds, last result: Copilot approve; `code-review` no findings; Codex needs-attention with one finding only, two exports at the same time, rejected before (one export runs at a time). Round 101's commit (`6805c79`) carries the round 100 message by mistake; its change is the round 101 fix (step 8 of the export: after a failed `gh pr create`, only a PR from this repo at the pushed commit counts, with no base filter and exactly one match; each `gh` and `git` command of `scripts/history.mjs` has a time limit, code-review and Codex). Round 102's commit (`1a3e094`) went in with three tests failing in the fake git of the tests; `9c7624f` fixes the fake, and the suite passes on the head. Round 88's commit (`2bd2e2c`) carries the round 87 message by mistake; its change is the round 88 fix (step 7 of the export: a first push with no status line for the branch is checked with `git ls-remote`, Codex). Rejected findings:

- Codex: scan prints a file name as it is in its finds and read errors, so a sensitive file name reaches the session log: rejected in round 50 for the same reason; the output stays in the local session, and the names that reach a commit or GitHub are checked as text before that
- Copilot: two history runs in one checkout at the same time can delete each other's pending files, as no lock is taken: the workflow runs one export at a time, each in its own worktree, and runs at the same time were rejected before for the same reason
- Codex: an export from a shallow clone stops when a merge commit or its first parent lies past the shallow boundary: the export runs from the owner's main checkout, which is a full clone, and the stop comes before any history file is written
- Codex: a branch review sends the lines that the branch removes, which no commit check reads, so a word added to the private list later can reach the reviewer: the diff of a branch review runs from the merge base, so its removed lines are text of origin/main, which is public on GitHub already; text that the branch added and removed again is not in that diff
- Codex: Copilot's file tools can read a .env file that the workflow copies into a worktree, which no check sees: no checkout of this repo has a .env, and the reviewers' file access is how the plugin works on main; limiting it is a plugin change outside this ticket
- Codex: an edit between the check and the reviewer call (an editor autosave, staging in another tool) can send text that no check saw: the check runs right before the call and no workflow step changes the checkout in between; a change made outside the workflow at that moment is the same kind of case as the concurrent runs rejected before
- Copilot: the patterns miss vendor tokens such as Stripe, npm, SendGrid and Twilio when no key name is before them: the issue names the providers to cover (GitHub, Copilot, OpenAI, Anthropic, a cloud provider), and GitHub push protection, on for this repo, blocks a push with those vendors' token forms, which stops the export
- Codex: the scan cannot read a diff of a UTF-16 file and stops with exit 2: the repo has no UTF-16 file, and the stop comes before the reviewer call, so nothing is sent unchecked; the diffs are plain now, where git shows a UTF-16 file as binary, and the file itself is checked in full
- Codex: a branch review sends commits that no check saw when a resumed branch has commits from before these checks: each commit made under this ticket's rules is checked before it is made (its files, path names and message); the branches from before the rules (#103, #153) are pushed, so their text is on GitHub already, and the merge check and the export check it
- Codex: an item that is deleted on GitHub between the export (step 3) and the proof (step 10) makes step 10 fail, and the next export no longer has its copy: only the owner deletes an issue, and does it on purpose, so the record then matches GitHub; the failed export is reported, and the copied text is still on GitHub in the commits of the closed export PR (refs/pull/<n>/head)
- Codex: the commit checks do not read the author and committer email of a commit, so a personal address can be published: the address is the owner's own git identity, which is in every commit on main since the start; the checks of this ticket read the text that a commit adds, and a check of the identity would stop every commit until the owner changes that setting, which is the owner's decision; it is reported to the owner with a recommendation
- Copilot: the old disk copy of an item that GitHub still has is checked again when it differs from the new copy, so a value that is in both is listed twice, the second time at the item's place with a line: the old copy is in the history of main, a second public place, and its find has its own key, which the owner acknowledges once; there is no loop
- Codex: a gitlink added on an export branch passes --export-base, because no file is there to read: only this run pushes to the export branch, and its commit step scans each staged path; a gitlink stages as a folder path, and scan of a folder exits 2, so the commit stops
- Copilot: a listed word that is part of a commit SHA or another fixed value of a top block is found there, so a kept copy gets a marker in that value or --export-base stops: a false find, which design rule 5 accepts; it is reported with its kind and place, the owner chooses the words of the list, and history check passes with the current list
- code-review: an indented copy of the own PR's pointer loses its indent in the build: it is generated text, and the build writes the same pointer, so no fact is lost; the test comment now says so
- Copilot: a listed word added later that matches an exported live item is reported twice, once at its place on GitHub and once in the old raw copy: the old copy in main is a public place of its own, so both finds are right
- Copilot: check with --export-base refuses an export that adds an id to a release copy written before ids were stored: no such copy exists, on main or on the branch (all 26 release copies have an id, and main has no history files), and every copy that export writes has one
- Codex: a hand edit of the open export PR's title before step 10 makes the export copy its own PR, and each review changes that copy again: the workflow never edits an export PR's title, so only a hand edit causes it, and EXPORT.md step 11 names the repair (remove the copy, export again)
- Copilot: exportHistory never calls dropLeftovers, so a retry after a stopped export deadlocks and a stopped build can lose an entry: exportHistory calls dropLeftovers at scripts/history.mjs:2480, before it lists the files on disk, so no .pending or .partial file is left when it reads them
- Codex: a fence indented by up to three spaces that holds a line at the left margin puts the rest of a PR text in doubt: that only makes sections look emptier, which the design rule accepts (a gap that a person checks in gaps.md); no current raw copy changes
- Codex: Part 5 must run before the merge: the owner said in chat on 2026-12-10 to go on until green and merged, so the hold for Part 5 is lifted; the PR names Part 5 under "Not checked", and the backfill notes say which sources were not read
- code-review: a heading tag in a code span puts the rest of a PR or issue text in doubt (round 33): that only makes sections look emptier, which the design rule accepts; round 33 applied it, and rounds 34 and 35 showed that the exception lets a real heading tag count as text, so it is taken back out
- code-review: a merged export PR whose title is edited after the merge and set back keeps a copy and an entry, which step 11 cannot remove: only a hand edit of a merged export PR's title causes it, nothing is lost, and check passes, so the record only holds one more PR
- Codex: a line that is only an autolink puts the rest of a PR text in doubt: that only makes sections look emptier, which the design rule accepts (a gap that a person checks in gaps.md); no current raw copy has such a line
- Codex: workflow setup prints the release notes with gh release view before any check: that step is older than this ticket (RELEASE.md on main has it), the export reads and checks every release body, and the output stays in the local session; listed under Watch
- Codex: a public secret on GitHub stops the export before the stored copies are scanned, so a second export holds again at the copy: the copy in main is a public place of its own, so the second hold is right; it errs toward a hold, not toward a missed secret
- Codex: an export without --terms brings back a private word that an earlier export removed: EXPORT.md "Sensitive text" names this limit; a machine without the list copies the word again, and the lasting fix is the owner's edit of the text on GitHub, which the report lists
- code-review: a level-one heading does not end an in-doubt comment block: the section then counts as empty and shows as a gap in gaps.md, where a person checks it, so no gap is hidden
- code-review: a tab before a comment opener counts as one column: the block then stays hidden, so the section shows as a gap in gaps.md, where a person checks it
- code-review: a setext level-two heading starts no section: its field then shows as a gap in gaps.md, where a person checks it, so no gap is hidden
- code-review: the Latin-1 fallback garbles a private word with letters outside ASCII in a copy that is not UTF-8: the export still stops with exit 2 on that file, and the owner checks it by hand, as docs/development.md says
- Codex: a release table recovered at the start of workflow-auto is not exported at once: the next export reads all items and copies it, so nothing is lost; the plan review rejected the same point (Codex r5 and r9)
- Copilot: an exit 2 or 4 before the kept copies are checked (a file name clash, a finds-file error, a public secret on GitHub) hides a secret in a kept copy: nothing is written and the owner is told of the failed export; the kept copy is already in the history of main, and the next export checks it
- Copilot: a read or delete error in writeAll gives exit 1 with a stack trace: EXPORT.md handles any code but 0 and 4 as a failed export, and the trace stays in the local session
- Codex: a folder link in docs/history can send writes outside the checkout: check reports a link in the history folders, and a folder link made by hand on the local disk is outside what these commands guard, as for any script in the repo
- Codex: a pending inline review comment is scanned as public: that errs toward a hold, not toward a missed secret; the workflow never leaves a pending review, so only a review the owner started by hand can cause it
- Codex: a read failure that repeats on every run hides a public secret that was fetched before it: each failed export is reported to the owner, a failure that repeats is a defect of the export that gets its own ticket, and the next export after that fix reports the secret; the workflow also scans the issue and PR text it reads
- code-review: check passes a UTF-16 page that build writes again as UTF-8: the decoded text is the same, and build only writes it back as UTF-8, so no text is lost or hidden
- code-review: the skill-file test checks headings of levels 1 and 2 only: a level-3 heading such as Example can repeat in a correct file, and a pasted copy repeats the level-1 and level-2 headings and the frontmatter too
- Codex: databaseId cannot hold review and comment ids above 32 bits: GitHub returns the full ids in databaseId today (PR #174, review 5956270798), and the reply step that uses it is older than this ticket
- code-review: an indented code line after a list, a thematic break or a heading is read as text of a list item, so its comment is hidden: only a full CommonMark parser tells code from a list line; when in doubt the section counts as empty and shows as a gap in gaps.md, where a person checks it, so no gap is hidden
- Codex: a finds-file write error stops the export before the kept copies are checked: on exit 2 nothing is written and the owner is told of the failed export; once the file can be written, the next export checks the kept copies
- code-review: a broken marker of an earlier run stops the export before the kept copies are checked: on exit 2 nothing is written and the owner is told of the failed export; once the marker is repaired, the next export checks the kept copies
- Codex: the bot summary comments and the GraphQL reviews and threads are read without pagination: the page limits are older than this ticket, which only added the url field to those reads; listed under Watch for a ticket of its own
- Copilot: main prints the text of a Failure without cleaning it: that output stays in the local session, as the names that scan prints do
- Copilot: a find in the old text of a copy is placed at the item URL, not the comment URL, so an acknowledged secret stops the next run again: the first run lists both places in its finds file, so acknowledging that file covers the next run; the old copy in main is a public copy of its own
- Copilot: scan prints the file names it was given without cleaning them: the names are the ones the caller typed, and the output stays in the local session
- Copilot: a stop message prints a release file name, which holds a lowercased tag: that name is already in every clone of main and the log stays in the local session; a tag is checked before its copy is first written, and a value that only matches after lowercasing cannot be found by any check
- Codex: workflow-commit shows the staged diff before the scan: that output stays in the local session, is never sent out or committed, and the scan still stops the commit
- Codex: a retry after an interrupted build can drop an edit made between the two runs: the retry finishes the write that was cut off, no workflow step edits an entry between a failed run and its retry, and the old text is in git
- Codex: a read failure after a secret was fetched hides the secret: on exit 2 the export writes nothing and the owner is told of the failed export; the secret is only on GitHub, and the next export that reads it reports it
- Codex: cleanup can delete an export branch that another clone made after the close: no workflow runs two exports of one ticket at once
- code-review: an unclosed fence in an entry field hides the later fields with an unclear error: CommonMark reads an unclosed fence to the end of the text, so the fields are really not there, and the build names the entry
- code-review: the export writes the raw copies before the build, so any build error leaves written files: the written raw copies are what GitHub holds and git keeps the old ones; the stray raw copy case now stops before the write
- code-review: a lone fence line inside another kind of block is not counted as text: such a line holds no text, so dropping it changes no field
- Codex: a stalled gh or git call can hang the export: the export runs in a Bash call with its own time limit, and all reads end before the first write, so a stopped run leaves the record as it was (later fixed in round 101, with a time limit on each command)
- Copilot: the merge hold must choose its path from the PR state after gh pr merge prints a secret: Step 9 point 3 reads the state, and "A public secret" says what each state does
- Copilot: git/ref/tags returns a list of prefix matches and the export crashes: GitHub returns 404 for a prefix on the singular git/ref call (tried with v1.0 on this repo)
- Codex: two history commands at once in one checkout can delete the pending copy of the other: no workflow runs two history commands in one checkout at once, and the hand-written fields are in git, so they can be restored
- Codex: an unreadable base blob gives null in gitShow and hides a change: only a corrupt object store gives that, and the merge-base step already stops on a missing ref (later fixed in round 102, when the time limit made the case reachable)
- Codex: Part 5 is still a gate for the merge: the owner's decision holds the ticket for Part 5 before the merge, so the gate is intended (later lifted by the owner's decision of 2026-12-10)
- code-review: a bare token or secret name with a value is no pattern: a probe found 39 matches in ordinary tracked code, so the pattern would stop normal commits; the Bearer form is now a pattern
- code-review: an apostrophe in the title breaks --subject '<title> (#<n>)': REFERENCE.md "Shell and paths" says to write each ' as '\'' in a single-quoted text

PR review: 4 rounds, ended on 10ef897 with no new finding from the Copilot bot and no open thread. Round 1, on 9c7624f: the Copilot bot had no findings; CodeQL raised 5 high alerts, 2 in tests/history.test.mjs fixed in f15d00b, 3 rejected (below). Round 2, on f15d00b: the Copilot bot found that a quoted password value that is only a marker the script wrote is found again by the next check; fixed in 7722f75 and 41a67e8 (with Codex and code-review points on the fix). Round 3, on 41a67e8: the Copilot bot found that an AWS secret access key with no key id next to it was missed; fixed in 10ef897, with the secret_key name (code-review). Round 4, on 10ef897: the Copilot bot asked for a person to check the export run after the merge and the repo settings, which the Testing section names under Not checked. CodeRabbit: not available (it skipped the PR: more than 100 files, and its comment says the subscription is cancelled; taken as the recommended choice of the workflow-auto run). From round 2 on, by the owner's rule of 2026-12-21, a finding that is a rare edge case outside the normal path (a rare failure order, crafted input, a network race, a person acting during a run, runs at the same time) is rejected with that reason, and only bugs on the normal path are fixed. Rejected findings:

- CodeQL: three HTML filter alerts in scripts/history.mjs (lines 460, 667, 680): the script never writes the text out as HTML, and the fix that repeats the removal made empty sections look filled (Codex) and slow on crafted text (code-review); dismissed on GitHub as false positives
- Codex: an AWS secret key name set from an environment lookup in Python (os.environ) is now a find: a false find, which design rule 5 accepts; the plain secret name with the same lookup is found the same way already
- code-review: the space form of the aws configure set command with the secret access key name is missed: an edge case outside the normal path (the owner's rule of 2026-12-21); the = and : forms of the name are found

## State

Merged code and docs are complete for Parts 1 to 4. Left open: Part 5 (the first PC's memory and transcripts), for #163, which is reopened after this merge; #177 (read only the changed items in an export). The four `not recorded` gaps are in `docs/history/gaps.md`.

Closes #162

***

**Comment** by `coderabbitai[bot]`, 2026-12-21T16:47:49Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#issuecomment-7919598600

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<!-- This is an auto-generated comment: rate limited by coderabbit.ai -->

> [!IMPORTANT]
> ## Review skipped
> 
> Too many files!
> 
> This PR contains 300 files, which is 200 over the limit of 100.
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
> - **Run ID**: `410b42e4-126b-45a5-ad52-e8c1b7d8d214`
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
> Reviewing files that changed from the base of the PR and between 5fef77a4a24506682e969518bd4cea6de2d603ed and 41a67e869dbacdbc0481475ad17160508c22c27e.
> 
> </dd>
> </dl>
> </details>
> 
> <details>
> <summary><strong><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 300</strong></summary>
> <dl>
> <dd>
> <br>
> 
> * `.claude/settings.json`
> * `.claude/skills/workflow-auto/SKILL.md`
> * `.claude/skills/workflow-branch/SKILL.md`
> * `.claude/skills/workflow-commit/SKILL.md`
> * `.claude/skills/workflow-common/BUG-TRIAGE.md`
> * `.claude/skills/workflow-common/EXPORT.md`
> * `.claude/skills/workflow-common/PR-REVIEW-LOOP.md`
> * `.claude/skills/workflow-common/REFERENCE.md`
> * `.claude/skills/workflow-common/RELEASE.md`
> * `.claude/skills/workflow-common/REVIEW-LOOP.md`
> * `.claude/skills/workflow-manual/SKILL.md`
> * `.claude/skills/workflow-pr/SKILL.md`
> * `.claude/skills/workflow-ticket/SKILL.md`
> * `.specify/memory/constitution.md`
> * `CLAUDE.md`
> * `docs/decisions/0001-keep-the-history-of-each-change-in-the-repo.md`
> * `docs/decisions/0002-the-form-of-the-history-record.md`
> * `docs/decisions/0003-split-the-entries-by-year-and-month.md`
> * `docs/decisions/0004-the-text-files-are-the-source.md`
> * `docs/decisions/0005-do-not-rewrite-main.md`
> * `docs/decisions/0006-write-the-history-of-a-ticket-once-in-the-pr-body.md`
> * `docs/decisions/0007-export-in-its-own-pr-as-the-last-step.md`
> * `docs/decisions/README.md`
> * `docs/development.md`
> * `docs/history/2026/10/README.md`
> * `docs/history/2026/10/release-run-v1.0.13.md`
> * `docs/history/2026/10/release-run-v1.0.14.md`
> * `docs/history/2026/10/release-run-v1.0.15.md`
> * `docs/history/2026/10/release-run-v1.0.16.md`
> * `docs/history/2026/10/release-run-v1.0.17.md`
> * `docs/history/2026/10/release-run-v1.0.18.md`
> * `docs/history/2026/10/release-run-v1.0.19.md`
> * `docs/history/2026/10/release-run-v1.0.20.md`
> * `docs/history/2026/10/release-run-v1.0.21.md`
> * `docs/history/2026/10/release-run-v1.0.22.md`
> * `docs/history/2026/10/release-run-v1.0.23.md`
> * `docs/history/2026/10/release-run-v1.0.24.md`
> * `docs/history/2026/10/release-run-v1.0.25.md`
> * `docs/history/2026/10/ticket-001.md`
> * `docs/history/2026/10/ticket-003.md`
> * `docs/history/2026/10/ticket-005.md`
> * `docs/history/2026/10/ticket-006.md`
> * `docs/history/2026/10/ticket-007.md`
> * `docs/history/2026/10/ticket-008.md`
> * `docs/history/2026/10/ticket-009.md`
> * `docs/history/2026/10/ticket-010.md`
> * `docs/history/2026/10/ticket-011.md`
> * `docs/history/2026/10/ticket-012.md`
> * `docs/history/2026/10/ticket-016.md`
> * `docs/history/2026/10/ticket-017.md`
> * `docs/history/2026/10/ticket-018.md`
> * `docs/history/2026/10/ticket-022.md`
> * `docs/history/2026/10/ticket-025.md`
> * `docs/history/2026/10/ticket-026.md`
> * `docs/history/2026/10/ticket-028.md`
> * `docs/history/2026/10/ticket-030.md`
> * `docs/history/2026/10/ticket-031.md`
> * `docs/history/2026/10/ticket-033.md`
> * `docs/history/2026/10/ticket-034.md`
> * `docs/history/2026/10/ticket-040.md`
> * `docs/history/2026/10/ticket-044.md`
> * `docs/history/2026/10/ticket-045.md`
> * `docs/history/2026/10/ticket-051.md`
> * `docs/history/2026/10/ticket-053.md`
> * `docs/history/2026/10/ticket-055.md`
> * `docs/history/2026/10/ticket-057.md`
> * `docs/history/2026/10/ticket-059.md`
> * `docs/history/2026/10/ticket-060.md`
> * `docs/history/2026/10/ticket-063.md`
> * `docs/history/2026/10/ticket-064.md`
> * `docs/history/2026/10/ticket-066.md`
> * `docs/history/2026/10/ticket-068.md`
> * `docs/history/2026/10/ticket-069.md`
> * `docs/history/2026/10/ticket-072.md`
> * `docs/history/2026/10/ticket-073.md`
> * `docs/history/2026/10/ticket-076.md`
> * `docs/history/2026/10/ticket-078.md`
> * `docs/history/2026/10/ticket-080.md`
> * `docs/history/2026/10/ticket-081.md`
> * `docs/history/2026/10/ticket-082.md`
> * `docs/history/2026/10/ticket-084.md`
> * `docs/history/2026/10/ticket-086.md`
> * `docs/history/2026/10/ticket-093.md`
> * `docs/history/2026/10/ticket-095.md`
> * `docs/history/2026/10/ticket-099.md`
> * `docs/history/2026/10/ticket-105.md`
> * `docs/history/2026/10/ticket-107.md`
> * `docs/history/2026/10/ticket-108.md`
> * `docs/history/2026/10/ticket-110.md`
> * `docs/history/2026/10/ticket-112.md`
> * `docs/history/2026/10/ticket-117.md`
> * `docs/history/2026/10/ticket-122.md`
> * `docs/history/2026/10/ticket-126.md`
> * `docs/history/2026/10/ticket-140.md`
> * `docs/history/2026/10/ticket-141.md`
> * `docs/history/2026/10/ticket-149.md`
> * `docs/history/2026/10/ticket-151.md`
> * `docs/history/2026/11/README.md`
> * `docs/history/2026/11/release-run-v1.0.26.md`
> * `docs/history/2026/11/ticket-156.md`
> * `docs/history/2026/11/ticket-158.md`
> * `docs/history/2026/11/ticket-160.md`
> * `docs/history/2026/11/ticket-166.md`
> * `docs/history/2026/11/ticket-167.md`
> * `docs/history/2026/11/ticket-168.md`
> * `docs/history/README.md`
> * `docs/history/current-state.md`
> * `docs/history/gaps.md`
> * `docs/history/github/2026/10/README.md`
> * `docs/history/github/2026/10/issue-001.md`
> * `docs/history/github/2026/10/issue-003.md`
> * `docs/history/github/2026/10/issue-005.md`
> * `docs/history/github/2026/10/issue-006.md`
> * `docs/history/github/2026/10/issue-007.md`
> * `docs/history/github/2026/10/issue-008.md`
> * `docs/history/github/2026/10/issue-009.md`
> * `docs/history/github/2026/10/issue-010.md`
> * `docs/history/github/2026/10/issue-011.md`
> * `docs/history/github/2026/10/issue-012.md`
> * `docs/history/github/2026/10/issue-016.md`
> * `docs/history/github/2026/10/issue-017.md`
> * `docs/history/github/2026/10/issue-018.md`
> * `docs/history/github/2026/10/issue-022.md`
> * `docs/history/github/2026/10/issue-025.md`
> * `docs/history/github/2026/10/issue-026.md`
> * `docs/history/github/2026/10/issue-028.md`
> * `docs/history/github/2026/10/issue-029.md`
> * `docs/history/github/2026/10/issue-030.md`
> * `docs/history/github/2026/10/issue-031.md`
> * `docs/history/github/2026/10/issue-033.md`
> * `docs/history/github/2026/10/issue-034.md`
> * `docs/history/github/2026/10/issue-035.md`
> * `docs/history/github/2026/10/issue-040.md`
> * `docs/history/github/2026/10/issue-044.md`
> * `docs/history/github/2026/10/issue-045.md`
> * `docs/history/github/2026/10/issue-051.md`
> * `docs/history/github/2026/10/issue-053.md`
> * `docs/history/github/2026/10/issue-055.md`
> * `docs/history/github/2026/10/issue-057.md`
> * `docs/history/github/2026/10/issue-059.md`
> * `docs/history/github/2026/10/issue-060.md`
> * `docs/history/github/2026/10/issue-061.md`
> * `docs/history/github/2026/10/issue-063.md`
> * `docs/history/github/2026/10/issue-064.md`
> * `docs/history/github/2026/10/issue-066.md`
> * `docs/history/github/2026/10/issue-068.md`
> * `docs/history/github/2026/10/issue-069.md`
> * `docs/history/github/2026/10/issue-072.md`
> * `docs/history/github/2026/10/issue-073.md`
> * `docs/history/github/2026/10/issue-076.md`
> * `docs/history/github/2026/10/issue-078.md`
> * `docs/history/github/2026/10/issue-080.md`
> * `docs/history/github/2026/10/issue-081.md`
> * `docs/history/github/2026/10/issue-082.md`
> * `docs/history/github/2026/10/issue-084.md`
> * `docs/history/github/2026/10/issue-086.md`
> * `docs/history/github/2026/10/issue-093.md`
> * `docs/history/github/2026/10/issue-094.md`
> * `docs/history/github/2026/10/issue-095.md`
> * `docs/history/github/2026/10/issue-098.md`
> * `docs/history/github/2026/10/issue-099.md`
> * `docs/history/github/2026/10/issue-103.md`
> * `docs/history/github/2026/10/issue-105.md`
> * `docs/history/github/2026/10/issue-107.md`
> * `docs/history/github/2026/10/issue-108.md`
> * `docs/history/github/2026/10/issue-109.md`
> * `docs/history/github/2026/10/issue-110.md`
> * `docs/history/github/2026/10/issue-111.md`
> * `docs/history/github/2026/10/issue-112.md`
> * `docs/history/github/2026/10/issue-113.md`
> * `docs/history/github/2026/10/issue-114.md`
> * `docs/history/github/2026/10/issue-115.md`
> * `docs/history/github/2026/10/issue-116.md`
> * `docs/history/github/2026/10/issue-117.md`
> * `docs/history/github/2026/10/issue-118.md`
> * `docs/history/github/2026/10/issue-119.md`
> * `docs/history/github/2026/10/issue-120.md`
> * `docs/history/github/2026/10/issue-121.md`
> * `docs/history/github/2026/10/issue-122.md`
> * `docs/history/github/2026/10/issue-123.md`
> * `docs/history/github/2026/10/issue-124.md`
> * `docs/history/github/2026/10/issue-125.md`
> * `docs/history/github/2026/10/issue-126.md`
> * `docs/history/github/2026/10/issue-127.md`
> * `docs/history/github/2026/10/issue-128.md`
> * `docs/history/github/2026/10/issue-129.md`
> * `docs/history/github/2026/10/issue-130.md`
> * `docs/history/github/2026/10/issue-131.md`
> * `docs/history/github/2026/10/issue-132.md`
> * `docs/history/github/2026/10/issue-133.md`
> * `docs/history/github/2026/10/issue-135.md`
> * `docs/history/github/2026/10/issue-136.md`
> * `docs/history/github/2026/10/issue-137.md`
> * `docs/history/github/2026/10/issue-138.md`
> * `docs/history/github/2026/10/issue-139.md`
> * `docs/history/github/2026/10/issue-140.md`
> * `docs/history/github/2026/10/issue-141.md`
> * `docs/history/github/2026/10/issue-149.md`
> * `docs/history/github/2026/10/issue-151.md`
> * `docs/history/github/2026/10/issue-153.md`
> * `docs/history/github/2026/10/pull-002.md`
> * `docs/history/github/2026/10/pull-004.md`
> * `docs/history/github/2026/10/pull-013.md`
> * `docs/history/github/2026/10/pull-014.md`
> * `docs/history/github/2026/10/pull-015.md`
> * `docs/history/github/2026/10/pull-019.md`
> * `docs/history/github/2026/10/pull-020.md`
> * `docs/history/github/2026/10/pull-021.md`
> * `docs/history/github/2026/10/pull-023.md`
> * `docs/history/github/2026/10/pull-024.md`
> * `docs/history/github/2026/10/pull-027.md`
> * `docs/history/github/2026/10/pull-032.md`
> * `docs/history/github/2026/10/pull-036.md`
> * `docs/history/github/2026/10/pull-037.md`
> * `docs/history/github/2026/10/pull-038.md`
> * `docs/history/github/2026/10/pull-039.md`
> * `docs/history/github/2026/10/pull-041.md`
> * `docs/history/github/2026/10/pull-042.md`
> * `docs/history/github/2026/10/pull-043.md`
> * `docs/history/github/2026/10/pull-046.md`
> * `docs/history/github/2026/10/pull-047.md`
> * `docs/history/github/2026/10/pull-048.md`
> * `docs/history/github/2026/10/pull-049.md`
> * `docs/history/github/2026/10/pull-050.md`
> * `docs/history/github/2026/10/pull-052.md`
> * `docs/history/github/2026/10/pull-054.md`
> * `docs/history/github/2026/10/pull-056.md`
> * `docs/history/github/2026/10/pull-058.md`
> * `docs/history/github/2026/10/pull-062.md`
> * `docs/history/github/2026/10/pull-065.md`
> * `docs/history/github/2026/10/pull-067.md`
> * `docs/history/github/2026/10/pull-070.md`
> * `docs/history/github/2026/10/pull-071.md`
> * `docs/history/github/2026/10/pull-074.md`
> * `docs/history/github/2026/10/pull-075.md`
> * `docs/history/github/2026/10/pull-077.md`
> * `docs/history/github/2026/10/pull-079.md`
> * `docs/history/github/2026/10/pull-083.md`
> * `docs/history/github/2026/10/pull-085.md`
> * `docs/history/github/2026/10/pull-087.md`
> * `docs/history/github/2026/10/pull-088.md`
> * `docs/history/github/2026/10/pull-089.md`
> * `docs/history/github/2026/10/pull-090.md`
> * `docs/history/github/2026/10/pull-091.md`
> * `docs/history/github/2026/10/pull-092.md`
> * `docs/history/github/2026/10/pull-096.md`
> * `docs/history/github/2026/10/pull-097.md`
> * `docs/history/github/2026/10/pull-100.md`
> * `docs/history/github/2026/10/pull-101.md`
> * `docs/history/github/2026/10/pull-102.md`
> * `docs/history/github/2026/10/pull-104.md`
> * `docs/history/github/2026/10/pull-106.md`
> * `docs/history/github/2026/10/pull-134.md`
> * `docs/history/github/2026/10/pull-142.md`
> * `docs/history/github/2026/10/pull-143.md`
> * `docs/history/github/2026/10/pull-144.md`
> * `docs/history/github/2026/10/pull-145.md`
> * `docs/history/github/2026/10/pull-146.md`
> * `docs/history/github/2026/10/pull-147.md`
> * `docs/history/github/2026/10/pull-148.md`
> * `docs/history/github/2026/10/pull-150.md`
> * `docs/history/github/2026/10/pull-152.md`
> * `docs/history/github/2026/10/pull-154.md`
> * `docs/history/github/2026/10/release-v1.0.0.md`
> * `docs/history/github/2026/10/release-v1.0.1.md`
> * `docs/history/github/2026/10/release-v1.0.10.md`
> * `docs/history/github/2026/10/release-v1.0.11.md`
> * `docs/history/github/2026/10/release-v1.0.12.md`
> * `docs/history/github/2026/10/release-v1.0.13.md`
> * `docs/history/github/2026/10/release-v1.0.14.md`
> * `docs/history/github/2026/10/release-v1.0.15.md`
> * `docs/history/github/2026/10/release-v1.0.16.md`
> * `docs/history/github/2026/10/release-v1.0.17.md`
> * `docs/history/github/2026/10/release-v1.0.18.md`
> * `docs/history/github/2026/10/release-v1.0.19.md`
> * `docs/history/github/2026/10/release-v1.0.2.md`
> * `docs/history/github/2026/10/release-v1.0.20.md`
> * `docs/history/github/2026/10/release-v1.0.21.md`
> * `docs/history/github/2026/10/release-v1.0.22.md`
> * `docs/history/github/2026/10/release-v1.0.24.md`
> * `docs/history/github/2026/10/release-v1.0.25.md`
> * `docs/history/github/2026/10/release-v1.0.3.md`
> * `docs/history/github/2026/10/release-v1.0.4.md`
> * `docs/history/github/2026/10/release-v1.0.5.md`
> * `docs/history/github/2026/10/release-v1.0.6.md`
> * `docs/history/github/2026/10/release-v1.0.7.md`
> * `docs/history/github/2026/10/release-v1.0.8.md`
> * `docs/history/github/2026/10/release-v1.0.9.md`
> * `docs/history/github/2026/11/README.md`
> * `docs/history/github/2026/11/issue-156.md`
> * `docs/history/github/2026/11/issue-158.md`
> * `docs/history/github/2026/11/issue-159.md`
> * `docs/history/github/2026/11/issue-160.md`
> * `docs/history/github/2026/11/issue-162.md`
> * `docs/history/github/2026/11/issue-163.md`
> * `docs/history/github/2026/11/issue-165.md`
> * `docs/history/github/2026/11/issue-166.md`
> * `docs/history/github/2026/11/issue-167.md`
> * `docs/history/github/2026/11/issue-168.md`
> * `docs/history/github/2026/11/issue-169.md`
> 
> </dd>
> </dl>
> </details>
> 
> You can disable this status message by setting the `reviews.review_status` to `false` in the CodeRabbit configuration file.

<!-- end of auto-generated comment: rate limited by coderabbit.ai -->

<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=212)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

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

**Comment** by `tmathura`, 2026-12-21T17:19:59Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#issuecomment-7920489862

@coderabbitai review

***

**Comment** by `coderabbitai[bot]`, 2026-12-21T17:20:18Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#issuecomment-7920498187

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated reply by CodeRabbit -->
Review skipped: 319 files exceed the limit of 100.

***

**Comment** by `tmathura`, 2026-12-21T20:18:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#issuecomment-7925293583

What happened to the findings that were only in the Copilot review bodies:

- Review of f15d00b: a quoted password value that holds only a marker the script wrote is found again by the next check. Fixed in 7722f75 and 41a67e8, with a test.
- Review of 41a67e8: an AWS secret access key with no key id next to it was missed. Fixed in 10ef897 (also the `secret_key` name), with a test.
- Review of 10ef897: asks for a person to check the export run after the merge and the repo settings. No change: the export PR runs after this merge as the workflow's last step, and the PR body names it under "Not checked".
- The review of 9c7624f had no findings.

***

**Review (COMMENTED, on commit `9c7624f7c6757149eb4d13404e550375b9155203`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-21T16:51:35Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#pullrequestreview-6444709258

<!-- ccr-overview-v2 -->

### 🟢 Approval recommended

No active review issues are recorded for the history-preservation changes.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Preserves project history in the repository so decisions, changes, and release evidence remain available without GitHub. This adds repository tooling and documentation; it does not change the plugin runtime.

**Changes:**
- Adds history export, build, validation, and sensitive-text scanning.
- Backfills ticket histories, release runs, and GitHub snapshots with indexes and recorded gaps.
- Establishes decision records and integrates history preservation into the ticket workflow.

| File | Description |
| ---- | ----------- |
| `package.json` | Adds the history command. |
| `docs/​history/​README.md` | Indexes history by month. |
| `docs/​history/​github/​2026/​12/​README.md` | Indexes December snapshots. |
| `docs/​history/​github/​2026/​11/​release-v1.0.26.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​11/​README.md` | Indexes November snapshots. |
| `docs/​history/​github/​2026/​10/​release-v1.0.9.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.8.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.7.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.6.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.5.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.4.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.3.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.25.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.24.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.22.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.21.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.20.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.2.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.19.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.18.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.17.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.16.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.14.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.12.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.11.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.10.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​release-v1.0.1.md` | Archives release notes and metadata. |
| `docs/​history/​github/​2026/​10/​issue-139.md` | Archives the cleanup-refactor issue. |
| `docs/​history/​github/​2026/​10/​issue-135.md` | Archives the header-validation issue. |
| `docs/​history/​github/​2026/​10/​issue-132.md` | Archives the scripting-rules issue. |
| `docs/​history/​github/​2026/​10/​issue-121.md` | Archives the symlink-test issue. |
| `docs/​history/​github/​2026/​10/​issue-119.md` | Archives the failed-launch cleanup issue. |
| `docs/​history/​github/​2026/​10/​issue-118.md` | Archives the closed-session job issue. |
| `docs/​history/​github/​2026/​10/​issue-053.md` | Archives the bug-extension issue. |
| `docs/​history/​github/​2026/​10/​issue-051.md` | Archives the Spec Kit upgrade issue. |
| `docs/​history/​github/​2026/​10/​issue-025.md` | Archives the Windows cancellation issue. |
| `docs/​history/​github/​2026/​10/​issue-017.md` | Archives the option-parsing issue. |
| `docs/​history/​gaps.md` | Lists unresolved historical facts. |
| `docs/​history/​2026/​11/​ticket-168.md` | Records the Sonnet page-build change. |
| `docs/​history/​2026/​11/​ticket-167.md` | Records the workflow-reference split. |
| `docs/​history/​2026/​11/​ticket-166.md` | Records shared compaction settings. |
| `docs/​history/​2026/​11/​ticket-160.md` | Records release-proof recovery. |
| `docs/​history/​2026/​11/​ticket-158.md` | Records the spec-folder move. |
| `docs/​history/​2026/​11/​ticket-156.md` | Records keyring-login support. |
| `docs/​history/​2026/​11/​release-run-v1.0.26.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​11/​README.md` | Indexes November history entries. |
| `docs/​history/​2026/​10/​ticket-151.md` | Records safe session naming. |
| `docs/​history/​2026/​10/​ticket-149.md` | Records linked-file review safeguards. |
| `docs/​history/​2026/​10/​ticket-141.md` | Records workflow-rule recovery changes. |
| `docs/​history/​2026/​10/​ticket-140.md` | Records dropped-review detection. |
| `docs/​history/​2026/​10/​ticket-126.md` | Records owner-only state permissions. |
| `docs/​history/​2026/​10/​ticket-122.md` | Records reviewer polling fixes. |
| `docs/​history/​2026/​10/​ticket-117.md` | Records dead reclaim-lock handling. |
| `docs/​history/​2026/​10/​ticket-112.md` | Records remote default-branch fallback. |
| `docs/​history/​2026/​10/​ticket-110.md` | Records junction traversal safeguards. |
| `docs/​history/​2026/​10/​ticket-108.md` | Records whole-diff review support. |
| `docs/​history/​2026/​10/​ticket-105.md` | Records spec review-page integration. |
| `docs/​history/​2026/​10/​ticket-099.md` | Records background-process cleanup. |
| `docs/​history/​2026/​10/​ticket-095.md` | Records rejected-finding tracking. |
| `docs/​history/​2026/​10/​ticket-086.md` | Records review-adjudication rules. |
| `docs/​history/​2026/​10/​ticket-082.md` | Records blind plans and coordinated reviews. |
| `docs/​history/​2026/​10/​ticket-081.md` | Records runtime-test parallelization. |
| `docs/​history/​2026/​10/​ticket-080.md` | Records repository configuration. |
| `docs/​history/​2026/​10/​ticket-078.md` | Records verdict-parsing improvements. |
| `docs/​history/​2026/​10/​ticket-073.md` | Records the manual-workflow rename. |
| `docs/​history/​2026/​10/​ticket-068.md` | Records post-merge release validation. |
| `docs/​history/​2026/​10/​ticket-066.md` | Records workflow-skill renaming. |
| `docs/​history/​2026/​10/​ticket-064.md` | Records ticket-format standardization. |
| `docs/​history/​2026/​10/​ticket-063.md` | Records merge and CI requirements. |
| `docs/​history/​2026/​10/​ticket-060.md` | Records worktree dependency installation. |
| `docs/​history/​2026/​10/​ticket-059.md` | Records historical bug-note backfilling. |
| `docs/​history/​2026/​10/​ticket-057.md` | Records repository-owned workflow skills. |
| `docs/​history/​2026/​10/​ticket-055.md` | Records planning-mode selection rules. |
| `docs/​history/​2026/​10/​ticket-053.md` | Records bug-extension integration. |
| `docs/​history/​2026/​10/​ticket-051.md` | Records the Spec Kit upgrade. |
| `docs/​history/​2026/​10/​ticket-045.md` | Records missing-login guidance. |
| `docs/​history/​2026/​10/​ticket-040.md` | Records filename-whitespace preservation. |
| `docs/​history/​2026/​10/​ticket-031.md` | Records quickstart and manual-run updates. |
| `docs/​history/​2026/​10/​ticket-030.md` | Records job-summary selection changes. |
| `docs/​history/​2026/​10/​ticket-026.md` | Records workflow and release-rule alignment. |
| `docs/​history/​2026/​10/​ticket-022.md` | Records rescue setup guidance. |
| `docs/​history/​2026/​10/​ticket-018.md` | Records explicit job-reference matching. |
| `docs/​history/​2026/​10/​ticket-017.md` | Records equals-sign parsing fixes. |
| `docs/​history/​2026/​10/​ticket-011.md` | Records review-gate and session hooks. |
| `docs/​history/​2026/​10/​ticket-010.md` | Records rescue and background commands. |
| `docs/​history/​2026/​10/​ticket-009.md` | Records review commands. |
| `docs/​history/​2026/​10/​ticket-008.md` | Records the adapter and setup command. |
| `docs/​history/​2026/​10/​ticket-006.md` | Records foundational tooling and CI. |
| `docs/​history/​2026/​10/​ticket-003.md` | Records initial governance and documentation. |
| `docs/​history/​2026/​10/​release-run-v1.0.25.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.24.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.23.md` | Preserves the failed release-run result. |
| `docs/​history/​2026/​10/​release-run-v1.0.22.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.21.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.20.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.19.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.18.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.17.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.16.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.15.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.14.md` | Preserves release-run evidence. |
| `docs/​history/​2026/​10/​release-run-v1.0.13.md` | Preserves release-run evidence. |
| `docs/​decisions/​README.md` | Indexes seven decision records. |
| `docs/​decisions/​0004-the-text-files-are-the-source.md` | Documents the text-first storage decision. |
| `.claude/​skills/​workflow-common/​REVIEW-LOOP.md` | Requires sensitive-text checks before reviews. |
| `.claude/​skills/​workflow-common/​BUG-TRIAGE.md` | Requires checking fetched issue text. |
| `.claude/​skills/​workflow-branch/​SKILL.md` | Defines generated-export cleanup exceptions. |
| `tests/​shared-settings.test.mjs` | This file's changes may not have been reviewed. |
| `tests/​history.test.mjs` | This file's changes may not have been reviewed. |
| `scripts/​history.mjs` | This file's changes may not have been reviewed. |
| `docs/​history/​open.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​12/​pull-176.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​12/​issue-177.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-175.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-174.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-171.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-170.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-164.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-161.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-157.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​pull-155.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-173.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-172.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-169.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-168.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-167.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-166.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-165.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-163.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-162.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-160.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-159.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-158.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​11/​issue-156.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​release-v1.0.15.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​release-v1.0.13.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​release-v1.0.0.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​README.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-154.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-152.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-150.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-148.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-147.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-146.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-145.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-144.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-143.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-142.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-134.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-106.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-104.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-102.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-101.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-100.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-097.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-096.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-092.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-091.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-090.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-089.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-088.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-087.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-085.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-083.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-079.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-077.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-075.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-074.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-071.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-070.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-067.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-065.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-062.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-058.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-056.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-054.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-052.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-050.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-049.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-048.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-047.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-046.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-043.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-042.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-041.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-039.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-038.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-037.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-036.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-032.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-027.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-024.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-023.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-021.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-020.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-019.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-015.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-014.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-013.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-004.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​pull-002.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-153.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-151.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-149.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-141.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-140.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-138.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-137.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-136.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-133.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-131.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-130.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-129.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-128.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-127.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-126.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-125.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-124.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-123.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-122.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-120.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-117.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-116.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-115.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-114.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-113.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-112.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-111.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-110.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-109.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-108.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-107.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-105.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-103.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-099.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-098.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-095.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-094.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-093.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-086.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-084.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-082.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-081.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-080.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-078.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-076.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-073.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-072.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-069.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-068.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-066.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-064.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-063.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-061.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-060.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-059.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-057.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-055.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-045.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-044.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-040.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-035.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-034.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-033.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-031.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-030.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-029.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-028.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-026.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-022.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-018.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-016.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-012.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-011.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-010.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-009.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-008.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-007.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-006.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-005.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-003.md` | This file's changes may not have been reviewed. |
| `docs/​history/​github/​2026/​10/​issue-001.md` | This file's changes may not have been reviewed. |
| `docs/​history/​current-state.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-107.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-093.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-084.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-076.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-072.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-069.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-044.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-034.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-033.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-028.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-025.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-016.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-012.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-007.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-005.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​ticket-001.md` | This file's changes may not have been reviewed. |
| `docs/​history/​2026/​10/​README.md` | This file's changes may not have been reviewed. |
| `docs/​development.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0007-export-in-its-own-pr-as-the-last-step.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0006-write-the-history-of-a-ticket-once-in-the-pr-body.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0005-do-not-rewrite-main.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0003-split-the-entries-by-year-and-month.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0002-the-form-of-the-history-record.md` | This file's changes may not have been reviewed. |
| `docs/​decisions/​0001-keep-the-history-of-each-change-in-the-repo.md` | This file's changes may not have been reviewed. |
| `CLAUDE.md` | This file's changes may not have been reviewed. |
| `.specify/​memory/​constitution.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-ticket/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-pr/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-manual/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-common/​RELEASE.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-common/​REFERENCE.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-common/​PR-REVIEW-LOOP.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-common/​EXPORT.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-commit/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​skills/​workflow-auto/​SKILL.md` | This file's changes may not have been reviewed. |
| `.claude/​settings.json` | This file's changes may not have been reviewed. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `f15d00b80984f0b64b38a3a230aa44d1f0c76b91`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-21T18:34:14Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#pullrequestreview-6446340487

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Quoted password assignments containing only an email-redaction marker are falsely flagged on rescanning, so exported text can fail the subsequent history check.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `41a67e869dbacdbc0481475ad17160508c22c27e`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-21T19:14:34Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#pullrequestreview-6446908583

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The scanner misses AWS secret-access-key assignments when the access-key ID is absent, allowing secrets to pass undetected.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `10ef897dee43ae2a6b2cb779caad5b597fd107e9`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-21T19:53:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/212#pullrequestreview-6447474650

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

Human validation is needed for the pending post-merge export run involving forced cleanup and a review exemption, plus private-detail checks and GitHub settings unverifiable from the checkout.

**No open issues** 🎉

<sub>Review effort: Balanced</sub>
