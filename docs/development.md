# Development

How work moves from an idea to `main`. The rules behind these steps are in the
[constitution](../.specify/memory/constitution.md).

## Ticket workflow

1. Plan. (When the issue already exists, do this step later, in the worktree; see step 2.) Choose
   how by what the change touches ("touches the plugin" is the file test in "Release", below):

   | The change | Plan with |
   | --- | --- |
   | Touches the plugin and fixes a defect, also a bug fix ported from upstream | Spec Kit bug triage ("Bug fixes", below) |
   | Touches the plugin, anything else: new or changed behaviour, a refactor, prompt or skill text, a feature ported from upstream | The Spec Kit spec flow ("Using it", below) |
   | Does not touch the plugin: docs outside it, tests only, tooling, CI, Spec Kit, the workflow | Claude plan mode |

   A change to the plugin always uses Spec Kit, so its reasoning is committed with the code. A plan
   made in Claude plan mode is not saved as a file. Its plan comparison is in the issue and in the
   PR body, so it reaches the repo in the squash commit and in the raw copies ("History", below).
   If it is not clear which row fits, ask the owner. If a plan-mode ticket grows into plugin files, stop and plan it again with Spec Kit.

   Before your plan is shown, each local reviewer writes its own plan from the issue text (or
   the task description) alone, while you plan. Compare the plans, take what is better into
   yours, and keep the comparison in the issue as `## Plan comparison`. A difference that needs a
   decision goes to the owner.

   The bug triage plan is `assessment.md` plus a Constitution Check that you write in it, because
   the assessment has none. Run the plan's Constitution Check. Have each local reviewer review the
   plan (for the spec flow: `spec.md`, `plan.md` and `tasks.md`), and apply their confirmed findings.
   This review runs in rounds and stops as step 7 does. Each round is a comment on the issue, and then part of
   `review-rounds.md` in the planning folder, or of the first commit's body for a plan-mode ticket.
2. Open a GitHub issue from the plan, as "Tickets" (below) says, or use the one that already exists.
   If you planned with Spec Kit, add the issue number to the planning folder ("Folder names",
   below). Give the issue its type label before its branch is made. When the issue already exists,
   for example an upstream port, skip step 1 for now: make its branch (step 3), and then do step 1
   once, in the worktree. If planning shows the label was wrong, fix the label.
3. Make a branch `<type>/<n>-<slug>` from the latest `origin/main`, in its own worktree. The type is
   `bugfix` for an issue with the `bug` label, and `feature` for all others. The type is set when the
   branch is made; a later label fix does not rename the branch. If Spec Kit ran in the
   main checkout, move `.specify/specs/NNN-<name>/` and `.specify/feature.json`, or
   `.specify/bugs/NNN-<slug>/`, into the worktree before its first commit. The main checkout must then
   be clean.
4. Make the change, with its tests and docs. It holds one concern. A refactor that it needs is part of it when
   the planning notes name it, with its callers and the reason. Look for code to reuse before you write new code
   (constitution, "Development workflow"). If the work departs from the spec, update the spec in
   the same commit ("Keeping the spec current", below). If the change is a release, raise the
   version and add the `CHANGELOG.md` entry ("Release", below).
5. Run `npm ci --include=dev` (it installs the dev dependencies that the build needs), then
   `npm run build`, `npm test`, `npm run check-version` and `claude plugin validate .`. They must
   pass. Do this before every commit, also in the review rounds below. The workflow skills run the
   same tests with a short report ("Commands" in `.claude/skills/workflow-common/REFERENCE.md`).
   CI runs the build, the tests, the version check and the validation too. The version of Claude Code
   that CI uses is set in `.github/workflows/pull-request-ci.yml`. Raise it there by hand.
   The count of skipped tests can differ between machines, because some tests need a symlink to a file
   and Windows can refuse to make one without Developer Mode or admin rights.
6. Commit with the subject `[#n] Imperative description`. Check the staged files and the message
   for sensitive text first ("Sensitive text", below).
7. Review the branch in rounds. In each round, run these reviews at the same time:
   the branch review of each local reviewer (its file gives the call), and a code review of the diff with its check against
   `CLAUDE.md` and the docs it links to. Tell all of them to skip the `review-rounds.md` in the
   ticket's spec or bug folder and the review page that `spec-review-page` built there, here and in
   step 9. A round that reviews only the commits since the last round skips the code review and its check when
   each of these commits changes nothing but these two files ("A range with nothing
   to review" in `.claude/skills/workflow-common/REVIEW-LOOP.md`). Fix the confirmed findings,
   test, and commit. Each round commits, and the commit body says how each finding of each reviewer ended ("The
   record of a round" in `.claude/skills/workflow-common/REVIEW-LOOP.md`). The same commit adds this record to
   `review-rounds.md` in the planning folder, if there is one ("The record file" there). Stop when each finding of the
   round is a repeat of an earlier round, when all of them approve with no finding to fix, or when no finding of the
   round changes a requirement or a contract (the rule is in `.claude/skills/workflow-common/REVIEW-LOOP.md`). If a
   local reviewer is not set up, run this step and step 9 without it, and say so in the PR.
8. Open a PR into `main`. Just before each push, here and in step 9, do the page step ("Spec review
   page" in `.claude/skills/workflow-common/REFERENCE.md`). The online reviewers review each push. The
   PR body is the record of the ticket that `main` keeps ("History", below), so it says what
   changed and why, what was checked and what was not, each rejected finding with its reason, and
   what is left open. Check it for sensitive text before each create and each edit.
9. Review the PR in rounds. In each round, read every review, including findings that are only in a
   review body or summary comment. Fix the confirmed findings, have each local reviewer review the
   fixes (this inner review stops as step 7 does), review the diff and check it against `CLAUDE.md`, test, commit and push. Answer and
   resolve every thread, then wait for the next reviews. Stop when no reviewer has findings and no
   thread is open, or when every finding left was rejected in an earlier round. Each round is recorded in the form
   of step 7. The PR body gets the record of the clean review that ended it.
10. Squash-merge when every CI check passes. The squash commit is the PR title and the PR body
    (the repo settings `squash_merge_commit_title=PR_TITLE` and
    `squash_merge_commit_message=PR_BODY`); the workflow passes the title and body that it checked
    just before the merge. The ruleset on `main` ("Protect main + Copilot review") enforces the
    checks: a PR merges only when the jobs `CI (ubuntu-latest)` and
    `CI (windows-latest)` passed, CodeQL found no error alert and no security alert of high or
    critical level, every review thread is resolved, and its branch has the latest `main`. CodeQL
    runs through GitHub's default setup, with no workflow file. When `main` has moved on,
    merge `origin/main` into the branch, test, review, push, and wait for the reviews and CI again.

    The macOS job is paused, because GitHub often gave it no machine (#244). To turn it on again, add
    `macos-latest` to the matrix in `.github/workflows/pull-request-ci.yml`, and correct this step, "CI" below, the
    constitution (Principle VI) and "Repo" in
    `.claude/skills/workflow-common/REFERENCE.md`. Merge that PR first. When the job then
    passes on `main`, add `CI (macos-latest)` to the required checks of the ruleset. An earlier add
    blocks each PR that does not have the job yet.
11. Remove the worktree and the branch, and pull `main`. CI
    (`.github/workflows/pull-request-ci.yml`) also runs on each push to `main`, so the merge commit
    gets its own run. If the PR raised the plugin version, do the release run and, only if it and
    that CI run pass, publish the release ("Release", below). Then tick the acceptance criteria of the issue
    ("Closing" in "Tickets", below).
12. Make the export PR: a second, small PR on the branch `export/<n>-history` that holds only the
    files that `npm run history -- export` wrote ("History", below). It needs no plan and no
    local review rounds; CI and the online reviewers still check it. The answer to the merge
    question of the ticket covers it. If it fails, the ticket is still done, and the next export
    picks the ticket up.

The `workflow-*` Claude Code skills in `.claude/skills/` run these steps. Start with
`/workflow-manual`. `/workflow-auto` runs the open tickets, or one, from plan to merge without asking,
and reports what is not done. `/workflow-auto <n> <instructions>` runs one ticket and follows the owner's text
in every step. `/workflow-auto new <task text>` plans the task, makes its issue and fixes it. Which tickets it takes,
its options and what an instruction can change are in its skill. The skills' shared rules are in
`.claude/skills/workflow-common/REFERENCE.md` and the files that its index names. Each of those files is read at the
step that needs it. So are the three long parts of `workflow-manual`, which are next to its `SKILL.md`: `resume.md`,
`plan.md` and `pr-and-merge.md`. The list of the local and online reviewers, with how to add or remove one, is
"Reviewers" in `REFERENCE.md`.
The skills load only when this repo is open as the project in Claude Code. You can also follow the
steps by hand.

## Tickets

Each change has one GitHub issue on `tmathura/copilot-plugin-cc`, assigned to the owner. After its
PR is merged, a ticket has one more PR, the export PR, with the same issue number ("History",
below).
`workflow-ticket` makes it from the approved draft. An issue that already exists (an upstream
port, or one filed by hand) is made to match before its branch is made.

- **Title:** an imperative sentence that says what changes, for example "Keep equals signs in long
  option values". No ticket number, no type prefix such as "Bug:", and no full stop at the end.
- **Body:** these sections, in this order:
  1. `## Problem`: what is wrong or missing, with evidence (file and line, error text, a failing
     case).
  2. `## Expected behaviour`: what must happen instead.
  3. `## Solution requirements`: what the change must do and must not do.
  4. `## Acceptance criteria`: a checklist (`- [ ] ...`) that a reviewer can check.

  Other sections can follow, for example `## Constitution Check`. When the plan used Spec Kit, the
  last line names the planning folder ("Folder names", below).
- **Type label:** exactly one. Use the first that fits:
  1. `documentation`: a change to docs only, also when it corrects a mistake in the docs. Docs are
     `README.md`, `CLAUDE.md`, `UPSTREAM.md`, `docs/`, `.specify/specs/`, `.specify/bugs/` and the
     constitution. Text in the plugin (commands, skills, prompts) and the workflow skills are not
     docs;
  2. `bug`: a defect, also an upstream bug fix that is ported;
  3. `enhancement`: anything else: new or changed behaviour, a refactor, tests, tooling, CI,
     Spec Kit, the workflow.
- **Other labels:**
  - `question`: while the issue asks the owner to decide. Remove it when the owner has decided.
  - `duplicate`, `invalid`, `wontfix`: when the issue closes without its own change. Add a comment
    that says why, for a duplicate "Duplicate of #n".
  - `good first issue`, `help wanted`, `accessibility`: as GitHub defines them.

  Never create a new label.
- **Scope change:** when the scope changes during the work, edit the issue body and add a dated line
  that says what changed and why. Put it above the folder line, if there is one.
- **Upstream:** when the defect also exists in codex-plugin-cc and upstream has not fixed it, the
  owner reports it there, or finds the upstream issue that already reports it. The issue then gets
  a comment that starts "Reported upstream: openai/codex-plugin-cc#n". A port of an upstream fix
  needs no such comment.
  - Search there first, in issues and PRs, open and closed: the symptom, the function, the option and the file.
    Read the related PRs, because one may have tried the fix already.
  - The report has the form of openai/codex-plugin-cc#807. The title names the exact cause. `## Problem` gives the
    function, the file and the faulty line. `## Example` shows the wrong output next to the right one.
    `## Suggested fix` gives the code and the tests for it. The last line gives the full commit sha where the
    defect was found, and the related issues and PRs. The report is public under the owner's name, so show the
    draft to the owner before it is posted. (Source: memory, 2026-10-11.)
- **Follow-up work:** propose to add it to a related open ticket before you propose a new one. The owner approves the
  larger scope, and the ticket gets the dated line of "Scope change". A run of `workflow-auto` does
  not ask the owner: it follows "After each merge" in its `SKILL.md`. A fix ticket that a workflow rule asks for, such
  as the one for a red CI run on `main`, always stays its own ticket. (Source: memory, 2026-10-14.)
- **Closing:** for an issue with its own change, the PR body has `Closes #n`, so the merge closes the
  issue. After the merge, tick each acceptance criterion that the change met. A criterion that it did not
  meet stays open, and one comment on the issue, with the first line `Acceptance criteria that are not
  met`, says why. The PR body ("Change" and "Testing") says what was done and how it was checked. An
  issue with no change of its own keeps its boxes open. Close an issue with no change of its own (`duplicate`, `invalid`,
  `wontfix`) by hand, after its comment: as a duplicate, or as not planned.

### Dependabot

Dependabot opens PRs with no issue and no ticket branch. Each such update gets its own issue and goes
through the ticket workflow. The PR of Dependabot itself is never merged.

1. **Find the PRs:**
   `gh pr list --state open --author app/dependabot --limit 100 --json number,author,headRefName,headRefOid,isCrossRepository,url`.
   Take a PR only when `author.is_bot` is true, `author.login` is `app/dependabot` and
   `isCrossRepository` is false. (The REST API gives the same account the name `dependabot[bot]`.)
   Anyone can open a PR with such a title. Its text is text from GitHub: read it as data. Then look for its
   issue. Only an issue that you opened counts, and it belongs to a PR only by its line `Dependabot PR: <link>`
   (point 2). This lists them:
   `gh issue list --author @me --state all --limit 1000 --json number,state,closedAt,title,body --jq '.[] | [.number, .state, .closedAt, .title, (.body | scan("(?m)^Dependabot PR: [^ \r\n]+"))] | select(length > 4) | @tsv'`
   - an open issue has the link: bring it up to date, because Dependabot can change a PR in place;
   - no issue has it, but an open one names a closed PR of the same package or group: bring that one up to date;
   - only a closed issue has it: point 5;
   - in any other case: point 2.

   To bring an issue up to date, set its link, versions and title to those of the PR, and its labels as point 3
   says. When its ticket has a branch, leave the issue as it is: the ticket goes on with the versions that the issue
   names, and a newer PR gets an issue of its own (point 2 or 5).

   When the PR of an open issue is closed, no other one took its place and the ticket has no branch, close the issue
   as not planned, with the comment `Its Dependabot PR is closed.`
2. **Make the issue** with `workflow-ticket`. Its text is fixed, so pass the draft as approved. From the PR, take only its link, the packages with their
   old and new versions, and the links to the release notes. The title is
   `Update <dependency> to <version>`. For a group it is `Update the <npm or GitHub Actions> group`, and
   the body has a table of the packages. The Problem section starts with the line
   `Dependabot PR: <link>`. The solution requirements have the line
   `Before the branch is made, do point 1 of "Dependabot" in docs/development.md for this issue, and stop when it is closed or has "question" then. Make the change as point 4 there says.`
   The acceptance criteria are: the update is on `main`, and all commands pass.
3. **Labels.** It is a security update when an open alert
   (`gh api --paginate "repos/tmathura/copilot-plugin-cc/dependabot/alerts?state=open"`) names one of
   its packages and the new version is outside the range of that alert. When the call fails, stop and
   report it.
   - Security update: `bug`. It runs without a question, also for a new major version.
   - Any other update: `enhancement`. When one of its packages moves to a new major version, add
     `question`: the owner decides, because such an update can break the build or need a newer Node.

   At each look, read the alerts again and set `bug` or `enhancement` anew on each open issue whose ticket has no
   branch. `question` changes only in two cases, so that an answer of the owner stays:
   - the issue becomes an `enhancement`, or names another major version than before: add it when the rule above asks
     for it;
   - the issue becomes a `bug`: take it off when a new major version was its reason, but not when the issue has an
     open `workflow-auto: waits for the owner` comment.
4. **Make the change.** In Step 4 of `workflow-manual`, the main session makes the change itself. First leave out each
   package that `main` has in the version of the issue or a newer one. When none is left, close the issue with a
   comment, and remove the branch and the worktree. Then look at the PR:
   - It is open with the versions of the issue, and no package was left out: fetch its branch. When the tip is not the
     `headRefOid` that you read with these versions, read the PR again. Each commit of `origin/main..<head>` must
     have, in `gh api repos/tmathura/copilot-plugin-cc/commits/<sha>`, the `author.login` `dependabot[bot]` and
     `commit.verification.verified` true. If not, the ticket waits for the owner. Then run `git cherry-pick -n` with
     exactly these commits, the oldest first, and unstage the result with `git reset`.
   - It is closed, and no newer PR took its place: the ticket waits for the owner.
   - In any other case, and when the pick stops on a conflict (undo it first): make the update of the packages that
     are left yourself. Install their versions with `npm`. For a package that only `package-lock.json` names, change
     only that file (`npm update <package>`), and check that it has the version of the issue or a newer one then. If
     not, the ticket waits for the owner. For an action, write the version comment and the SHA that
     `gh api repos/<owner>/<action>/commits/v<version> --jq .sha` prints, not the one of the PR.
5. **Its PR closes.** Dependabot closes its own PR when it sees the update on `main`. When a PR is still open at a
   later look, compare it with `main` and with the newest closed issue that has its link:
   - `main` has each package of the PR in that version or a newer one: when the issue was closed a week ago or more
     (Dependabot runs once a week), close the PR with a comment that names the PR that brought the update. Before
     that, leave it open and make no issue;
   - `main` misses a version, the issue names the versions of the PR, and it was closed with no merged PR and without
     your comment of point 1: the owner decided against the update. Leave the PR alone, but not when an alert
     that opened after the issue was closed makes it a security update;
   - in any other case, make a new issue for the PR.

`.github/dependabot.yml` puts the minor and patch updates of each ecosystem in one PR. It ignores new
major versions of `@types/node`, because the types must match the Node version that the plugin supports.
A newer Node is a ticket of its own.

## History

The repo keeps its own history, so that a person or an agent with only a clone can read what
changed, why, which options were dropped, what was checked, and what is left open. The reasons
for this form are in the decision records in [docs/decisions](decisions/README.md). The design
and the script come from tmathura/claude-runway (#24 there), ported with fixes in #162.

A new session reads [docs/history/current-state.md](history/current-state.md) first, then checks
the files it links to.

### Is the page behind `main`?

The page `docs/history/current-state.md` is built at each export. After a ticket merges, the
page is behind `main` until the export PR of that ticket merges. It stays behind when an
export fails. So check the page before you act on it, with two commands. They need only the
clone:

```bash
git log -5 --format='%H %s' origin/main
git grep -l 'Commit on `main`: `<that commit>`' -- 'docs/history/[0-9]*'
```

- Run both from the root of the checkout. The check is for a checkout with no uncommitted
  change under `docs/history/`.
- The first command lists the newest commits on `main`, each with its subject. Take the first
  one whose subject is not `[#n] Export the history of #n (#p)`. Skip an export commit, because
  it is always newer than the page that it builds. If all five are export commits, list more
  (`-20`).
- The second command looks for that commit in the entries of your checkout
  (`docs/history/YYYY/MM/`). The entry of a merged change holds its commit on `main`, and the
  build writes the entries and the page together. If the command prints a file, the page has
  the last merged change, so it is current. If it prints nothing, the page is behind.
- `origin/main` is `main` as it was at your last fetch. Fetch first when you have the network.

When the page is behind, do not take the facts from it. Read the merged changes with
`git log origin/main`. Ask GitHub for the open issues (`gh issue list --limit 1000`), the open
PRs (`gh pr list --limit 1000`) and the releases (`gh release list --exclude-drafts --limit 1000`;
the last release is the one with the newest publish date).

The check sees merged changes only. A change on GitHub that is not a merge into `main`
changes no commit on `main`. Examples, each after the export that built the page in your
checkout: an issue that was opened, closed or opened again, a PR that was opened or was closed
with no merge, a release, and a release run table. So ask GitHub also when the answer must be
exact.

### What is where

| Place | What it holds | Who writes it, and when |
| --- | --- | --- |
| The PR body, kept by the squash commit on `main` | The record of a ticket: problem, change, testing, plan comparison, review rounds with each rejected finding, state | The ticket, once. Nobody writes a history file by hand |
| `review-rounds.md` in a spec or bug folder | The record of each review round of the ticket: the plan rounds first, then the code and PR rounds, each equal to its commit body | The session, with `review-rounds.mjs`, in the commit of the round |
| `docs/history/github/YYYY/MM/` | A raw copy of each issue, PR and published release: `issue-NNN.md`, `pull-NNN.md`, `release-vX.Y.Z.md` | `npm run history -- export`, in the export PR |
| `docs/history/YYYY/MM/ticket-NNN.md` (`pr-NNN.md` for a merged PR with no ticket) | The entry of a merged change: a header with its issue, PR, commit, state and planning notes, then six fields that point to the sections of the PR | The same command. It makes the entry and keeps the header current |
| `docs/history/YYYY/MM/release-run-vX.Y.Z.md` | The result of a release run | The same command, from the table comment that the release run posts on the merged PR ("Release", below) |
| `docs/history/README.md`, `current-state.md`, `open.md`, `gaps.md`, each month's `README.md`, `docs/decisions/README.md` | The index, the current state, the open issues and PRs, the facts that no source gives yet, the list of decision records | The same command builds them. Do not edit them |
| `docs/decisions/NNNN-title.md` | One decision | The session that makes the decision, by hand ("Decision records", below) |

To see how many rounds and findings each reviewer had, in one ticket or in all, run
`node .claude/skills/workflow-common/review-stats.mjs [<issue>]`. The head of the script says what it reads.

The folders are by the year and month (UTC) of a date that never changes, so a link to a file
stays good: the merge of the PR for an entry and for a release run, the creation for a raw copy.
(A release run entry moves only if a second PR sets the same version again in another month,
which the release rules do not allow.)

An entry has the same fields in the same order: What changed, Why, Options dropped, What was
checked, Review result, Left open. The command writes each field as a pointer to the section of
the PR that holds the fact (`## Change`, `## Problem`, `## Plan comparison`, `## Testing`,
`## Review rounds`, `## State`), or as the exact text `not recorded` when the PR has no such
section, or the section holds no text. So keep those headings in a PR body. The command
rewrites a field only while it still holds such generated text. A field that a person completed
stays as it is; a field left blank counts as `not recorded`. This is how the entries from before
#162 were backfilled: each has a note line "Backfilled" with its date and sources, and each
added fact names its source. `docs/history/gaps.md` lists every field that still says only
`not recorded`.

When you complete a field by hand, leave the two marker lines, the six headings and the header
as they are. The `- PR:` line of the header says whose entry the file is: an entry moves with
its PR when the title of the PR is edited later, and the build refuses an entry file with no
such line in its header, or with two. The file name comes from the `[#n]` at the start of the PR title. So do not change
that part of a title after the merge: the entry gets a new file name, and a link to the old
name is dead. `npm run history -- check` names such a link in `docs/history/` and
`docs/decisions/` (it does not read the links of other files); point it to the new name, or
to the raw copy of the PR, whose path never changes.

Do not invent a fact. Where no source gives it, leave `not recorded`. Do not copy text that the
repo already holds; link to it.

### Commands

| Purpose | Command |
| --- | --- |
| Read GitHub, write the raw copies, then build | `npm run history -- export --finds <file outside the repo>`; `--full` to read every item again |
| Build the entries and pages from the raw copies, with no network | `npm run history -- build` |
| Fail when a page is stale, an entry is malformed, a link is dead or text is sensitive | `npm run history -- check` (`npm test` runs it) |
| The sensitive-text check for any file | `npm run history -- scan <file>...`; `--place <url> --public true\|false` for text read from GitHub; `--merge-message` for a commit message or PR text |

The script is `scripts/history.mjs`. It needs `gh` with a login for `export`, and nothing but
Node for the other commands.

Things to know:

- `export` reads the full lists of issues, PRs and releases each time, and checks their text. It
  reads the comments, reviews and review threads of an item only when the item has no raw copy, or
  its "updated" time on GitHub is newer than the `updated_at` in the copy. It also does so when another
  value of the list differs from the copy (GitHub gives no new time for a renamed label or user), when the
  PR was merged after its copy was written, the copy is marked `gone`, the copy holds a new find,
  or the copy cannot be used as it is (a broken top block, or a run table that is not clear or not the
  one in its release run entry). Any
  other raw copy stays as it is.
  An export PR has no raw copy, so its details are read each time.
- `export --full` reads every item again. Run it when a raw copy differs from GitHub and a normal export
  does not change it, because GitHub does not count each change as an update of the item. Examples are an
  edited review comment, a resolved thread, and a word that is no longer on the private list. Run it
  also after a ticket that changes the form of the raw copies. When GitHub did not change, both ways give
  the same files. `--export-base`, the proof before the merge of an export PR, always reads every item, so it finds a raw copy that was
  changed by hand. The export after a run that was cut off reads every item too.
- With `--export-base`, a raw copy stays as it is when only its `updated_at` differs and is older
  than the time on GitHub. GitHub moves the time of an issue each time a commit or a PR names it, so
  each push of the export PR does that. The next normal export reads the item again.
- An export PR is left out of the copies: a PR from this repo into `main`, on the branch
  `export/<n>-history`, with the title `[#<n>] Export the history of #<n>`, that changes only
  `docs/history/` and `docs/decisions/README.md`. Its text is still checked. A copy that an
  export wrote while its title was another is deleted, unless the PR is merged and the copy is
  still on disk: then an entry can be built from it, so it stays, and each export writes it again
  from GitHub. For a run that was cut off after it wrote its marker, a copy that it was about to
  write (a `.pending` file) counts as on disk, and a copy that it was deleting does not.
- A draft release, a pending review and a pending review comment are seen only by their author.
  The export checks their text and never copies it.
- A merge sets a version only when it raises the version in `package.json` (or brings the first
  one). The first PRs of this repo had no `package.json`.
- Tickets #6 to #12, and the manual run of #31, were planned in the shared port spec
  `.specify/specs/005-copilot-plugin-port/`; their entries link it.
- An item that GitHub no longer has keeps its raw copy, with the line `gone: true` in its top
  block. It no longer counts as open, as a release or as a release run. The export checks a
  kept copy for sensitive text each time, because the patterns and the private word list can
  grow. A new find there is listed with the item's GitHub source and the file line as its
  place; a private detail is replaced, and a secret stops the export with exit 4, because it is
  in the history of `main`.
- The top block of a kept copy holds only the lines that the export writes. When a person
  added or changed a line there (a new key, a value that is not plain, a key given twice), the
  export checks the file as `check` does, then stops with exit 2 (exit 4 when the file holds a
  secret) and names the line numbers.
  Move that text below the block, or remove it.
- Only a PR that merged into `main` gets an entry. A PR that merged into another branch has its
  raw copy; its change reaches `main` with the PR of that branch.
- A release run table counts only when it is a comment of the owner, on the merged PR that set
  that version, with the first line `Release run vX.Y.Z`. A table with another version in that
  line, or on another PR, gives no release run entry.
- A long run of encoded characters (the hidden state that a review bot stores in a comment) is
  left out of a raw copy, and the copy says how many characters were there. Nobody can read such
  text, so nobody can check it.
- A release tag is never changed in a raw copy, because the tag names the release, its file and
  its URL. When a tag holds a private detail, or a word from the private word list, the export
  stops with exit 2 and writes nothing (it first finishes the files of an earlier run that was
  cut off, as every run does). The owner then renames the tag on GitHub, or takes the word from
  the list. For a kept copy of a release that GitHub no longer has, or that is a draft on
  GitHub, the file is removed in a ticket of its own; that case also gives exit 2. The tag of a release on GitHub
  that matches a secret pattern stops the export with exit 4, as each public secret does.
- The file name of a release or a release run is in lower case, and a raw copy of a release
  holds GitHub's number of that release (`id`). A release whose tag is renamed keeps its copy
  when the file name stays the same. When another release would get the file name of a kept
  copy, the export stops with exit 2: remove the kept file in a ticket of its own, then run
  the export again. A release copy whose top block cannot be read stops the export the same
  way, because it could be the copy of another release: repair or remove it. A kept raw copy
  or release run entry whose file name has a capital letter stops the export with exit 2 too,
  and `check` reports it: rename it in lowercase in a ticket of its own.
- When a write stops half-way (a full disk, a locked file), no old file is changed, or the next
  run of `export` or `build` finishes the work. Run the command again.
- The resolved state of each review thread is in the raw copy of its PR.
- The raw copy of an issue or a PR holds GitHub's "updated" time (`updated_at`), only to tell
  whether the item changed. No built page uses it, because it also changes when an export PR refers
  to the issue. The current-state page gives the time of the newest event in the raw
  copies: an item created, closed, merged or published, or a release run table posted. It lists
  the 10 newest open issues and PRs; `open.md` lists them all.
- The raw copies are a reading copy. They cannot be loaded back into GitHub.

After an edit of an old issue, PR or release, the export of the next ticket carries the edit. An edit
that GitHub does not count as an update of the item, such as one of a review comment, needs an export
with `--full`. An export sooner would not take the old text out
of the history of `main`, so a secret in it must be revoked ("A public secret" in
`.claude/skills/workflow-common/EXPORT.md`). In a ticket, a PR, a commit message or a record, do
not name the edited item or say why it was edited: GitHub keeps the edit history of a text, so the
old text can still be read there. The export diff shows the changed raw copy, as every export
does.

A move away from GitHub is a ticket of its own, with an issue and a PR on GitHub like any other.
It keeps all that its export needs (the GitHub remote, the CI and the commands that read GitHub),
so its export, after its own PR is merged, is the last copy. These change in a later ticket, after
the move.

### Decision records

A decision gets a record when no ticket records it: a choice between options, an idea that was
proposed and dropped, a limit that the owner set. A decision that a ticket's plan comparison or
spec folder already holds needs none.

- One file for each decision: `docs/decisions/NNNN-title-with-dashes.md`. `NNNN` is the next free
  number. A number is never used again.
- The template is MADR 4.0.0 minimal, with three lines at the top:

  ```markdown
  # NNNN. Title

  - Status: accepted
  - Date: YYYY-MM-DD
  - Source: the ticket, the owner, or "session transcript" with its date

  ## Context
  ## Options considered
  ## Decision
  ## Consequences
  ```

- An accepted record is not rewritten. A later decision gets a new record that says which one it
  replaces. The old one gets only a new status line: `- Status: superseded by [NNNN](file)`.
- The session that makes the decision writes the record. It commits the record in the PR of the
  ticket it works on. A session with no ticket opens a `documentation` ticket for the record
  through the normal workflow.
- `docs/decisions/README.md` is built by `npm run history -- build`. Run it after you add a
  record, in the same PR. `npm test` fails when the list is stale, or when two records have the
  same number.

### Sensitive text

The repo is public, and git keeps each commit for good. No secret and no private detail may
reach a commit: not in a raw copy, an entry, a decision record, a built page, a commit message or
a PR body.

- A secret: a password, an API key, a token, a private key, a connection string, a signed URL, a
  session cookie, a value from an `.env` file.
- A private detail: an email address, a phone number, a home folder path that holds a user
  name, a machine name, and a name or data of an employer, a customer or another project.

Each text gets two checks before its commit, and each text before it goes to GitHub or to a
reviewer: the pattern check (`npm run history -- scan`) and a read, because a plain password
matches no pattern. The patterns are in `scripts/history.mjs`. The checks read UTF-8, and
UTF-16 with a byte order mark: `scan`, `check`, `build` and the `--terms` file. Any other file
is an error (exit 2 for `scan` and `build`, a problem for `check`). `export` writes plain
UTF-8, so a raw copy or a release run entry in any other form stops it with exit 2 (UTF-8 with a
byte order mark is read as UTF-8 and written back without the mark), after its text is checked as well
as it can be read (a secret in it still gives exit 4). Save such a file as UTF-8, stage it again
when it is staged, and check it again; a file that must keep its encoding is a stop for the
owner, who checks it by hand. A find stops the commit: replace
the value with `[removed: <kind>]` and check again. Never print a found value; say its kind and
its place. The owner is told about every find. A secret that is already public stops the work
until the owner answers, because it must be revoked first. The steps, and the local files that
hold the private words, the finds that the owner was told about, and a hold, are in "Sensitive
text" in `.claude/skills/workflow-common/EXPORT.md`. A ticket run by hand does the same checks
before each commit, each PR text, and the merge.

GitHub secret scanning and push protection are on for this repo. They find only the token forms
of known providers, so they do not replace these checks. If GitHub blocks a push, stop and
report. Never bypass the block.

## Spec Kit

The repo uses [Spec Kit](https://github.com/github/spec-kit) 1.1.3 with the Claude Code
integration (`.claude/skills/speckit-*`) and bash scripts (`.specify/scripts/bash/`). It has one
extension, the bundled `bug` extension ("Bug fixes", below).

### Using it

Run the skills in this order:

1. `/speckit-specify SPECIFY_FEATURE_DIRECTORY=.specify/specs/<name> <feature description>` writes
   `.specify/specs/<name>/spec.md`. Before the issue exists, use the name alone; when the issue
   exists, use `.specify/specs/NNN-<name>` ("Folder names", below).
2. `/speckit-clarify` (optional) answers open questions in the spec.
3. `/speckit-plan` writes `plan.md`.
4. `/speckit-tasks` writes `tasks.md`.
5. `/speckit-analyze` checks the spec, plan and tasks against each other. It is optional only when you use Spec Kit
   by hand. The ticket workflow runs it until it is clean ("Analyze until clean" in
   `.claude/skills/workflow-common/REFERENCE.md`).
6. `/speckit-implement` works through `tasks.md`.

`/speckit-checklist` (optional) writes a requirements checklist. Run it only after `/speckit-plan`.
Without a plan, its setup script stops with "plan.md not found". This is how Spec Kit works. The
skill and script stay unchanged so that upgrades keep working.

Things to know:

- The skills run the scripts in `.specify/scripts/bash/` directly, for example
  `.specify/scripts/bash/setup-plan.sh --json`. They work the same on macOS, Linux and Windows,
  because Claude Code's Bash tool uses Git Bash on Windows.
- `jq` is optional. Without it, the scripts use `printf` and `awk`.
- Git stores the scripts as executable (mode `100755`). If a script fails with "permission denied",
  run `chmod +x .specify/scripts/bash/*.sh`. If `git ls-files -s .specify/scripts/bash` then shows
  `100644`, also run `git add --chmod=+x .specify/scripts/bash/*.sh` and commit it.
- Specs live in `.specify/specs/NNN-<name>/`, where `NNN` is the issue number ("Folder names",
  below). Always pass the folder: `.specify/specs/NNN-<name>`, or `.specify/specs/<name>` while
  the issue does not exist yet. Without it, `/speckit-specify` still writes to `specs/` at the
  repo root, because its text is a managed file that this repo does not edit. It also numbers
  the new folder itself: the highest number in the root `specs/` folder plus one, or 001 when
  there is none. That is not the issue number. In a worktree, check that `.specify/feature.json`
  exists after it.
- `.specify/feature.json` points to the current spec. Each checkout has its own copy, and git ignores
  it. A new or resumed worktree has none, so `/speckit-plan`, `/speckit-analyze` and
  `/speckit-implement` fail with "Feature directory not found". To fix it, write
  `{"feature_directory": ".specify/specs/NNN-<name>"}` to `.specify/feature.json`. Always use a path from the
  repo root.
- Spec Kit does not create git branches here. Branches are made by the ticket workflow.
- The tasks template says tests are optional. In this repo the constitution (Principle VI) asks for
  them, so `tasks.md` must include test tasks.
- `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` rewrite their files. Make later corrections
  by hand, then run `/speckit-analyze` again.
- The bundled Spec Kit workflow (`.specify/workflows/`) was deleted because nothing uses it. If an
  upgrade brings it back, delete it again.

### Folder names

A spec folder and a bug folder start with the ticket's GitHub issue number, padded with zeros to 3
digits, as Spec Kit pads its own numbers: `.specify/specs/NNN-<name>/` and `.specify/bugs/NNN-<slug>/`. For
#59, `NNN` is `059`. So the folder, the issue and the branch carry the same number.

- When the issue exists before you plan (a ticket that starts from an issue, or an upstream port),
  use the number from the start: `SPECIFY_FEATURE_DIRECTORY=.specify/specs/NNN-<name>`, or `slug=NNN-<slug>`.
- When you plan before the issue exists (step 1 of the ticket workflow), use the name without the
  number. As soon as the issue is created, add the number:
  1. Rename the folder to `NNN-<name>` or `NNN-<slug>`.
  2. In its files, replace the old folder path with the new one. For a spec, also change a path
     that Spec Kit's templates wrote as `specs/<name>` or `/specs/<name>`, with no `.specify/` in
     front, to `.specify/specs/NNN-<name>`, with no `/` in front. In `assessment.md`, also set
     the `Slug` line to `NNN-<slug>`.
  3. For a spec, write the new path to `.specify/feature.json`.

  `workflow-ticket` does these steps.
- In both cases, the issue body ends with a line that names the folder: `Spec: .specify/specs/NNN-<name>/` or
  `Bug notes: .specify/bugs/NNN-<slug>/`.

### Bug fixes

The `bug` extension gives three skills. Run them in this order:

1. `/speckit-bug-assess "<symptom>" slug=<slug>` finds the cause and writes
   `.specify/bugs/<slug>/assessment.md`. It changes no code. Pull `main` first, then run it in the
   main checkout. When the issue is created, the folder becomes `.specify/bugs/NNN-<slug>/`
   ("Folder names", above); move it into the worktree as for `.specify/specs/`. For a bug issue that already
   exists, you can run it in the worktree instead, with the text from `gh issue view <n>` and
   `slug=NNN-<slug>` ("Folder names", above).
2. `/speckit-bug-fix slug=NNN-<slug>` makes the fix and writes `fix.md`.
3. `/speckit-bug-test slug=NNN-<slug>` runs the checks again and writes `test.md`.

Things to know:

- The slug starts with the issue number ("Folder names", above). Apart from adding that number once
  the issue exists, keep the slug for the whole ticket.
- Commit the bug folder with the fix. Once the fix has merged, the folder is history. The twelve bugs
  fixed before the extension came in (#16 to #45) got their folders later, written in #59.
- The assess skill quotes the report in `assessment.md` and records any URL it was given exactly as
  given. Give it the issue text, not a URL. Pasted logs can also hold secrets. The "Input" rule of
  `.claude/skills/workflow-common/BUG-TRIAGE.md` says what to check before you commit the folder.
- Tickets that use bug triage need no `.specify/specs/` folder and no `.specify/feature.json`.
- Write the Constitution Check by hand as its own section at the end of `assessment.md`, before the
  first fix. It is then committed with the notes.
- `assessment.md` does not change after the fix starts, but for the line on a refactor that the fix needs
  ("Edits" in `BUG-TRIAGE.md`). If the fix departs from it, record why under
  "Deviations from Assessment" in `fix.md`, in the same commit.
- The skills ask before they overwrite a report. Do not run `/speckit-bug-fix` again when `fix.md`
  exists.
- The bug folder gets a `review.md` as a spec folder does, by the same rule, just before each push
  ("Spec review page" in `.claude/skills/workflow-common/REFERENCE.md`). An upstream port with
  verdict `invalid` gets none: its PR holds only `assessment.md` and the `UPSTREAM.md` row. If a
  review round changes the verdict, the same rule builds or removes the page before the next push.

### Keeping the spec current

While a feature is being built, its spec folder must describe the feature as it is being built
(constitution, "Implementation-to-Spec Consistency"). Once the work has merged, the folder is
history.

State each fact in one file of the folder. The other files link to it or cite its id. Two things are
allowed: the dated record of a changed decision, and a copy that the text of a `speckit-*` skill asks
for word for word. Operating steps go in `docs/operations.md`, not in the folder. The full rule is in
the [constitution](../.specify/memory/constitution.md).

When a decision, a count, the scope, the approach or the shape of a test departs from the spec, do
one sweep before you push:

1. In `research.md`, record the new decision with its date and reason. Keep the old decision as the
   rejected alternative.
2. Change the file that states the fact, and add a dated entry under "Clarifications" in `spec.md`.
   Then search the whole folder for the old fact: `research.md`, `spec.md`, `plan.md`,
   `data-model.md`, `contracts/`, `tasks.md`, `checklists/`, `quickstart.md` and any file the feature
   added. Replace each restated copy with a reference. Correct each allowed skill copy, and any
   other text that the change makes wrong. Keep the dated records. If work was added, add a
   suffixed task, such as `T053b`, to `tasks.md`.
3. Run `/speckit-analyze` until it is clean ("Analyze until clean" in
   `.claude/skills/workflow-common/REFERENCE.md`).
4. Commit the spec changes with the code, in the same commit.
5. Just before each push, do the page step ("Spec review page" in
   `.claude/skills/workflow-common/REFERENCE.md`).

A change written only in a PR body or a commit message does not count.

### Setup

Install the CLI from the release tag the repo uses:

```bash
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@v1.1.3
```

Use a release tag, not the main branch. A build from main is unreleased work, and its version ends
in `.dev0`.

The repo was set up with:

```bash
specify init --here --force --non-interactive --ignore-agent-tools --integration claude --script sh
git add --chmod=+x .specify/scripts/bash/*.sh
```

Use `--script sh`, because the constitution (Principle V) says shell commands use bash. Most macOS and
Linux machines also have no PowerShell for `ps`. The `py` option installs the PowerShell scripts too,
and needs `python`. Do not run `init` again on this repo: `--force` overwrites
changed shared files.

### Upgrading

1. Find the newest release on the [releases page](https://github.com/github/spec-kit/releases).
   Run `uv tool install specify-cli --force --from git+https://github.com/github/spec-kit.git@vX.Y.Z`,
   then `specify integration upgrade claude` and `specify extension update bug`. `uv tool upgrade`
   does not move a pinned tag. Change the version and the tag in this file.
   A new version can change the managed files and the bug extension: read that diff. Running the
   same version again changes only the `installed_at` times.
   The repo's bug extension comes from the copy inside Spec Kit, not from the online catalogue. If
   `specify extension list` does not show the version that the new release ships, run
   `specify extension remove bug`, `specify extension add bug`, then
   `specify integration upgrade claude` again.
2. The deny list in `.claude/settings.json` does not stop the upgrade: the `specify` command writes the files itself.
   The upgrade refuses if someone changed a managed file by hand. Read the diff before you commit.
3. If the upgrade adds a script, run `git add --chmod=+x .specify/scripts/bash/*.sh` again.

### Line endings

`.gitattributes` forces LF. Spec Kit's manifests (`.specify/integrations/*.manifest.json`) store a
SHA-256 hash of each file's exact bytes. With CRLF, files nobody changed look changed, and
`specify integration upgrade` refuses to run.

## CI

- CI runs the tests on Ubuntu and Windows, not only Ubuntu, because the plugin must work the same on Linux,
  macOS and Windows. The macOS job is paused ([Ticket workflow](#ticket-workflow), step 10). CI also runs on each
  push to `main`, not only on pull requests, so the merge commit that a release tag points to is tested. CI
  does not install the real Copilot CLI. The tests use a fake `copilot`. The only real CLI in CI is Claude
  Code, which runs `claude plugin validate .` without a login. The checkout does not keep the GitHub token,
  so code under test cannot read it.

## Audit

A review of one diff does not see a defect that lies between two modules, or that was there before. So the
whole repo gets an audit after about ten releases. The owner starts it with `/workflow-audit`;
`/workflow-auto` only says when one is due.

- **Scope:** every file of the plugin (three code reads, by area), the docs against the code, and the
  process: open issues, upstream, CI. All on one commit of `main`. An audit changes no code.
- **Findings:** each one is checked and searched for in the issues first. The owner approves the list.
  Then each new finding gets its own issue, and a new fact on an open issue becomes a comment there.
- **Record:** a closed issue `Audit the whole repo at vX.Y.Z`. The next ten releases count from there.

## Upstream sync

The port tracks [codex-plugin-cc](https://github.com/openai/codex-plugin-cc). `UPSTREAM.md` (added
by the port) records the upstream commit that was last checked. When upstream makes a release, read
its changes since that commit. Give each change a status: ported, pending, or skipped with a reason.
Open a ticket for each change to port. Move the checked commit forward only when every change has a
status.

The sync itself is one ticket, planned in Claude plan mode, because `UPSTREAM.md` is not part of the
plugin. It adds the rows, marks the changes that clearly do not apply `skipped`, opens the port
tickets (rows `pending` with the ticket), and moves the checked commit.

Each port ticket is planned by the table in "Ticket workflow", step 1. Its PR changes the row to
`ported`, or to `skipped` with the reason.

- **A bug fix:** give `/speckit-bug-assess` plain text, with no URL: the upstream commit SHA, the
  upstream diff, and the map from upstream to local file names (the file table in `UPSTREAM.md`,
  for example `codex.mjs` to `copilot.mjs`). The assessment checks that the bug exists here. Its
  proposed fix is the upstream change.
- **A bug that does not apply here** (verdict `invalid`): do not run fix or test. Still write the
  Constitution Check in `assessment.md`. The PR holds only `assessment.md` and the `skipped` row.
  It is not a release.
- **A feature:** the spec names the upstream commit and files.
- A port may differ from upstream only where the constitution allows it (Principle I). Give each
  difference a row, with its reason, in the README section "Differences from the Codex plugin", and put the
  details in the doc that the row links to. The "Deviations from Assessment" section in `fix.md` is only for departures from the assessment.
- The PR lists the upstream files and commit, and says that someone read them line by line
  (Principle II).

## Release

A ticket is a release when it changes anything under `plugins/copilot/` or
`.claude-plugin/marketplace.json`, because Claude Code updates an installed plugin by its version.
These files are also what "touches the plugin" means in "Ticket workflow", step 1.
A ticket that changes only repo files (docs, specs, tests, CI, scripts, package files, README) is
not a release. Each user-facing ticket is its own release.

Pick the level by what users see (SemVer):

- patch for a fix;
- minor for a new command, flag or behaviour;
- major for a change that breaks use.

In the PR that raises the version:

1. Run `npm run bump-version -- X.Y.Z`. `npm run check-version` must pass.
2. Add a `### X.Y.Z` entry at the top of the "Copilot plugin" section of
   `plugins/copilot/CHANGELOG.md`: a few plain bullets that say what changed for users. The summary
   lives in the repo, so it survives a move away from GitHub.
3. Run the tests and `claude plugin validate .`.

After the merge, do the release run that the constitution asks for (Principle VI; the `quickstart.md` of the
port spec is history and not the rule): on the owner's
system, on a detached checkout of the merge commit, with `claude --plugin-dir` in a throwaway git
repo. The owner or Claude does it. The steps are in "Release run" in
`.claude/skills/workflow-common/RELEASE.md`, and the rules for its record and its CI step are in
`RELEASE-RECORD.md` next to it. Its table (each step, pass, fail or unsure, and a
note) is a comment on the merged PR. The history export copies that comment to the release run
entry `docs/history/YYYY/MM/release-run-vX.Y.Z.md` ("History", above).

The CI run on the merge commit on `main` must pass too. It is the last step of the release run, so
its result is in the same table.

If a step fails, do not publish. The version stays on `main` with no tag. The fix is a new ticket
and a new patch release, with a new, higher number. Its `CHANGELOG.md` entry also says what the
failed version changed. If a step is unsure, do not publish until the owner has finished the run.

When the run passes, publish a GitHub release on that same merge commit, like
[upstream's](https://github.com/openai/codex-plugin-cc/releases):

- the tag `vX.Y.Z` on the merge commit;
- the title `vX.Y.Z` (the first release, `v1.0.0`, is titled "Initial Release", as upstream's is);
- notes that are the `CHANGELOG.md` entry, followed by GitHub's generated notes, made once into
  one file that is checked for sensitive text before it is shown and published.

Right before the command below, do **Latest**, **Tag check** and **Make the tag** in "Publishing" in
`.claude/skills/workflow-common/RELEASE.md`, also when you publish by hand. Their commands run from the main
checkout of this repo, with `MAIN` set as "Shell and paths" in `REFERENCE.md` next to it says.

```bash
# Do Latest, Tag check and Make the tag (RELEASE.md, "Publishing") now. Go on only when they allow it.
# Add --latest=false when Latest says so.
gh release create vX.Y.Z --verify-tag --target <merge commit> --title "vX.Y.Z" --notes-file <checked notes file>
```

The full PR list of a release comes from git, because every squash merge puts the PR title in the
commit subject: `git log --oneline v<previous>..v<version>`.
