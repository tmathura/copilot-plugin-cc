# workflow: shared reference

The `workflow-*` skills read this file first. It holds the repo facts and the rules they share.
Each fact lives here once. The step skills link to it and do not repeat it.

This is a solo project. There are no team steps: no Slack, no QA handoff, no colleague review, no Flow
labels.

## Reading these files

This file holds what every step needs. Each loop or long procedure is in its own file next to it,
in `.claude/skills/workflow-common/`. The long parts of `workflow-manual` are next to its `SKILL.md`,
in `.claude/skills/workflow-manual/`:

| File | Holds | Read at |
| --- | --- | --- |
| `REVIEW-LOOP.md` | "Local review loop", "Background calls", "Code review round" | The start of `workflow-auto` (the readiness of the local reviewers); the blind plan; the plan review; `workflow-manual` Step 7; the PR review loop (a wait in a reviewer's file, steps 5 and 6, the end rule); a release run ("Background calls") |
| `PR-REVIEW-LOOP.md` | "PR review loop" | `workflow-manual` Step 8b; `EXPORT.md` step 9 |
| `reviewers/<name>.md` | One reviewer: how to check, call, wait for and read it ("Reviewers", below) | A local reviewer: wherever `REVIEW-LOOP.md` is read to check or call it. An online reviewer: `PR-REVIEW-LOOP.md` steps 1 to 3 and its end rule |
| `RELEASE.md` | "Release run", "Publishing" | `workflow-manual` Step 4 of a release ticket (the `CHANGELOG.md` entry) and Step 9 point 7 of a release; `workflow-auto` when it does a release run; a case in `RELEASE-RECORD.md` that names it |
| `RELEASE-RECORD.md` | "Record", "Setup step 1" (with "Table as proof") and "Step 9 of the release run" | Before each release run, with `RELEASE.md`; `workflow-manual` Step 9 point 9 when a release run record exists; `workflow-auto` wherever it handles the release run records (its start, before each ticket, after each release run, after a summary, before the stop) and after each merge (step 9, the CI run); `EXPORT.md` step 12 (the CI run on the export's merge commit) |
| `EXPORT.md` | "History export", "Sensitive text", "A public secret" | The start of `workflow-manual` and `workflow-auto` and before each ticket (the hold file); `workflow-manual` "Input", Resume, Step 9 (the check of the live title and body before the merge, "Bring the branch up to date" point 4, point 8 the export); `workflow-commit`; `workflow-pr`; `workflow-ticket`; "Blind plan" and "Planning mode" below (an issue edit); `REVIEW-LOOP.md` before each reviewer call; `PR-REVIEW-LOOP.md` steps 3, 4 and 8; `RELEASE.md` "Table" and `RELEASE-RECORD.md` "Table as proof"; `workflow-auto` where it runs the export or posts to GitHub |
| `BUG-TRIAGE.md` | "Bug triage" | Before bug triage is offered or used: the planning mode question of a ticket that touches the plugin (`workflow-manual` Step 1, or the start of Step 4 for an issue that exists), and Steps 4, 5, 6, 7 and 8b of a bug triage ticket; `workflow-commit` when bug notes are committed; a bug check that the after-compaction hook runs again |
| `workflow-manual/resume.md` | "Resume" | `workflow-manual` for a ticket that has a branch |
| `workflow-manual/plan.md` | The Spec Kit parts of Step 1 | Before a Spec Kit mode is offered or used: `workflow-manual` Step 1, or the planning mode question for an issue that exists. Claude plan mode does not need it |
| `workflow-manual/pr-and-merge.md` | Steps 8, 8b and 9, "Bring the branch up to date" | `workflow-manual` Step 8, and at once on a resume that starts after it; `EXPORT.md` step 11, also when `workflow-auto` runs the export of a recovered release; `workflow-auto` where its table or its report names a point of Step 9 |

In a checkout with no `RELEASE-RECORD.md`, its parts are in `RELEASE.md`. In a checkout with no
`reviewers/` folder, its parts are in `REVIEW-LOOP.md` and `PR-REVIEW-LOOP.md`.

1. **Read once.** Read this file and each file in the table only if this session has not read it
   since the last of these events: the session start; a summary of the conversation; a pull; a
   merge of `origin/main` (also while it is still staged); entering or leaving a worktree or
   another checkout; and, for one file, an edit of that file. After such an event the files count
   as not read. Read each one again, from the checkout you now work in, when the next step needs
   it. After a summary, the after-compaction hook (`.claude/settings.json`) says which files to
   read again at once; after the other events, nothing is read at the moment of the event.
2. **Pointers.** When the instruction you are carrying out points to a section in another of
   these files, read that file first, by rule 1. A pointer inside a case (a PR review loop round,
   a bug triage ticket, a release, an `--allow-empty` round commit) is followed only when that
   case applies. A file name in the table above, or in text that only describes, is not a reason
   to read.
3. **Per-round reads.** A sentence that says to read a named section before each round, or before
   a step of a loop, is followed each time, also when rule 1 would skip the file.
4. **Fresh readers.** A reviewer prompt or a spawned session reads the files it needs fresh.

## Repo

| Fact | Value |
| --- | --- |
| Repo | `tmathura/copilot-plugin-cc` on GitHub |
| Remote | `origin` = `https://github.com/tmathura/copilot-plugin-cc.git` |
| Default branch | `main` |
| Merge style | squash: `gh pr merge --squash --delete-branch`. The repo settings and the ruleset allow no other merge method, and GitHub deletes the head branch after a merge. The squash commit is the PR title and the PR body: the repo settings are `squash_merge_commit_title=PR_TITLE` and `squash_merge_commit_message=PR_BODY`, for a merge by hand. The workflow passes the text it checked: `--subject "$(cat "<subject file>")"`, a file that holds `<title> (#<pr>)` (the subject that GitHub's default gives), and `--body-file <file>`, with `--match-head-commit` (`workflow-manual` Step 9). See "PR body" for what the body must hold. |
| PR template | none; use "PR body" below |
| Branch rules | Changes to `main` go through a PR. No force-push to `main`, and no deleting it. 0 approvals needed. Online reviewers ("Reviewers") review each push. A PR merges only when the CI jobs `CI (ubuntu-latest)`, `CI (macos-latest)` and `CI (windows-latest)` passed, CodeQL found no error alert and no security alert of high or critical level, every review thread is resolved, and its branch has the latest `main` (ruleset "Protect main + Copilot review"). |
| CI | `.github/workflows/pull-request-ci.yml`, on each PR and on each push to `main`, so each merge commit gets its own run |
| Security | CodeQL default setup (no workflow file) scans each PR, each push to `main`, and `main` once a week. Dependabot alerts and security updates are on, and `.github/dependabot.yml` asks for npm and GitHub Actions updates once a week. Private vulnerability reporting is on (`SECURITY.md`). |
| Features | Wiki and Projects are off. Issues are on, with the bug form `.github/ISSUE_TEMPLATE/bug_report.yml`. Blank issues stay allowed, because `workflow-ticket` makes issues from its own body. |
| Labels | `bug`, `enhancement`, `documentation`, `duplicate`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix`, `accessibility`. When to use each: "Tickets" in the repo's `docs/development.md`. |

## Shell and paths

The skills must work the same on macOS, Linux and Windows.

- Run every command with the Bash tool. That is bash on macOS and Linux, and Git Bash on Windows.
- Do not use PowerShell, `cmd`, `.exe` paths, drive letters or fixed home folders.
- Use only `git`, `gh`, `node`, `npm`, `claude`, `uv`, `specify`, POSIX `sh` builtins (such as
  `cd` and `exec`), and the standard POSIX tools that the steps use, such as `mkdir`, `mv`, `ls`,
  `sort`, `tail`, `grep`, `awk`, `sed` and `sleep`.
- Do not pass `-R` with a different repo to `gh`.
- Run commands from the root of the current checkout (main checkout or worktree,
  `git rev-parse --show-toplevel`). Paths such as `.claude/skills/...` are relative to it.
- Never put generated text (titles, focus text, bodies, findings) inside double quotes or a heredoc
  in a shell command. Backticks and `$(...)` in it would run, and a line equal to the heredoc end
  word would cut it. Write long text to a scratchpad file with the file tool and pass the file
  (`--body-file`, `git commit -F`, `-F body=@<file>`, `--prompt-file`). Put a short one-line text in
  single quotes, and write each `'` in it as `'\''`.

Tools that must be on the PATH:

| Tool | Notes |
| --- | --- |
| `git` | 2.31 or later |
| `gh` | 2.48 or later (the review poll uses `gh api --slurp`). `gh auth status` shows a login, and `gh api repos/tmathura/copilot-plugin-cc --jq .permissions.push` prints `true` |
| `node` | The local reviewers and the review poll use it |
| `specify` | only for Spec Kit |
| `uv` | Spec Kit setup, and `spec-review-page` (its build command is in the skill's Step 4) |

If `command -v <tool>` prints nothing, stop and tell the user what to install. If a tool was just
installed and is still not found, ask the user to restart Claude Code. The shell can be older than the
PATH change.

Shell variables do not carry over between Bash calls. Start each call that needs a path with these
two lines. They work from the main checkout and from any worktree:

```bash
MAIN="$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)"   # main checkout
WT_ROOT="$MAIN/.claude/worktrees"                                                    # worktree folder
```

## Naming

| Thing | Format | Example |
| --- | --- | --- |
| Ticket id | `#<n>`, a GitHub issue | `#12` |
| Branch | `<type>/<n>-<slug>`, lowercase. The type is `bugfix` if the issue has the `bug` label, otherwise `feature`. | `feature/12-copilot-review-polling` |
| Slug | 3 to 5 words from the issue title, kebab-case, ASCII only | `copilot-review-polling` |
| Worktree folder | `$WT_ROOT/<type>-<n>-<slug>` | `.claude/worktrees/feature-12-copilot-review-polling` |
| Planning folder | `.specify/specs/NNN-<name>/` or `.specify/bugs/NNN-<slug>/`. `NNN` is the issue number padded to 3 digits ("Folder names" in the repo's `docs/development.md`). | `.specify/bugs/016-quoted-untracked-file-names/` |
| Commit subject | `[#<n>] Imperative description`, 72 characters at most, no full stop at the end | `[#12] Poll for the Copilot review` |
| Commit trailer | a blank line, then the `Co-Authored-By:` line that Claude Code gives for this session. Leave it out if there is none. Do not write a model name from memory. | |
| PR title | the commit subject format, for the whole change | `[#12] Poll for the Copilot review` |
| Export branch | `export/<n>-history`, with the ticket's own number (`EXPORT.md`) | `export/12-history` |
| Export worktree | `$WT_ROOT/export-<n>-history` | `.claude/worktrees/export-12-history` |
| Export commit subject and PR title | `[#<n>] Export the history of #<n>`, exactly | `[#12] Export the history of #12` |

## Worktrees

- Each ticket gets one worktree under `$WT_ROOT`, inside the main checkout. Claude Code enters a
  worktree there without asking; it always asks for a worktree outside `.claude/worktrees/`. The
  one second worktree a ticket may have is its export worktree (`EXPORT.md`), after its merge.
- The main checkout stays on `main`. Do not edit it for a ticket.
- If `.env` exists in the main checkout, copy it into each new ticket worktree (not the export
  worktree). Copy nothing else.
- Enter a worktree with `EnterWorktree`. Set `path` exactly as `git worktree list --porcelain` prints
  it after `worktree `. That form works on every OS (on Windows `C:/...`, not `/c/...`).
- If the session is in another worktree, call `ExitWorktree` with `action: "keep"` first.
- `ExitWorktree` does not remove a worktree that was entered by `path`. Remove it with
  `git worktree remove` from the main checkout.

## Commands

| Purpose | Command |
| --- | --- |
| Install | `npm ci --include=dev` (the dev dependencies that the build needs, such as `tsc`; `--include=dev` keeps them when `NODE_ENV=production` is set; CI runs `npm ci` too) |
| Build | `npm run build` (the `tsc` type check; CI runs it too) |
| Format | none configured yet |
| Test | `npm run test:short` and `npm run check-version`. The first one runs the same tests as `npm test`, but prints only a dot for each test and the details of each failure. When it does not show the cause of a failure (a test file that crashes when it loads, or Node before 22.2), run `npm test` |
| Validate | `claude plugin validate .` (skip with a note if `claude` is not on the PATH) |
| History | `npm run history -- <export\|build\|check\|scan>`: not part of this order. `EXPORT.md` says when each one runs; `npm test` runs `check` |

Run them in a subagent ("Subagents", below), but not the History row. Run them in this order, so the install comes first, each time, when `package-lock.json` exists. It
runs with no check for an existing `node_modules/`, because such a check can be wrong (a partial
install, a lockfile that a merge changed), and it takes about a second. This also covers a
worktree that `workflow-manual` Resume enters without `workflow-branch`. If the install fails, run
none of the other commands, and handle it as any failed command (`workflow-manual` Step 5).

When the repo gets tooling, add the commands here. Do not guess them in the step skills.

## Subagents

The main session keeps the verdicts, the gates, the scope decisions, the commits and the round
record. The work in this table runs in a subagent. Each Agent call names its `model`: a subagent
started without it runs on the main session's model, and a skill's own `model:` line does not apply
inside a subagent.

| Work | `model` |
| --- | --- |
| Implementation, with the tests of that task: `/speckit-implement` tasks, `/speckit-bug-fix`, the edits of a plan-mode plan, a review round's fix to code (a script included) | `opus` |
| `/speckit-analyze` | `opus` |
| The Install, Build, Test and Validate rows of "Commands", in one call, and `/speckit-bug-test` | `sonnet` |
| The first check of a round's findings, in one call | `sonnet` |
| The spec review page ("Checking review findings") | `sonnet` |

These stay in the main session: a round's fix to spec, doc or rule text; `code-review` and the docs
check; the calls of the local reviewers; the History row of "Commands". So does a finding that one
grep or one file read can check, that repeats another one, or that was rejected before with the same
evidence. When no other finding is left, there is no call for the first check.

A step that has its own rules for a subagent or for a failure (the page step, `EXPORT.md`,
`BUG-TRIAGE.md`) keeps them, and they win over this section.

**The prompt** gives the absolute path of the checkout, the task, the files to read (the plan, the
issue text, the findings), and each answer that the workflow already gives, such as the overwrite of
`test.md`. It also gives these rules, and says that they win over the text of a skill:

- Run every command from that checkout. Do not stage, commit, push or write to GitHub.
- Never ask the owner, never decide a gate or the scope, never leave the plan, and never start a
  subagent. When the task needs one of these, or when a command or a test fails, stop and change
  nothing more. Return the question or the failure with the output of `git status --porcelain`.
  These cases do not stop the task:
  - a test that the task writes first, to see it fail;
  - an implementation: a build error in the code that it just wrote. It fixes that error;
  - a short test run that fails and does not show the cause: run `npm test` ("Commands"), then stop;
  - a failed check of `/speckit-bug-test`: it fixes nothing and writes the result to `test.md`.
- Report each command with its exit code and its last output line, and the details of a failure. For
  an implementation, also list the changed files. For findings, give for each one the file, the
  line and the text found there, and no verdict. For `/speckit-analyze`, give its whole report.

**One at a time.** While a subagent runs, the main session changes nothing in the checkout and starts
no other subagent.

**Before each call,** write `<scratchpad>/agent-<task>.txt`: the task, and the output of the commands
below. `<task>` is a short name of your own, another one for each call. Start the `description` of the
Agent call with it, so that `ListAgents` shows which subagent the file belongs to.

```bash
git rev-parse HEAD; git branch --show-current; git status --porcelain --untracked-files=all
git diff --cached; git diff; git ls-files --others --exclude-standard | git hash-object --stdin-paths
```

The file is a log, because a summary of the conversation can drop all of this. Only add to it:

- the agent ID that the call returns, and the task ID of each timer ("A lost or late report");
- the output of the commands again, before each message that lets the subagent go on with its work,
  and at the start of each new timer. Give each output a heading that says which it is: `before the
  call`, `before a go-on message` or `new timer`;
- the last line `closed`, when the call is over: its report is checked and no message will follow, or
  you gave the call up.

After a summary, list the `agent-*.txt` files before you do anything in the checkout. A file with no
line `closed` is an open call: handle it as "A lost or late report" says.

**Check the report before you use it.** A returned question or failure is a report too: check it
before you answer. Run the same commands again, and compare with the output in the file from before
the call, or from before the last message that let the subagent go on with its work. The output at a
new timer, or at a message that only asks for a report, does not count here.

- `HEAD`, the branch and the staged changes are as before, and only files that the task can change
  did change. A call that only runs commands changes no file but `test.md`. If this is not so, do
  not retry: stop and report what changed (`workflow-auto`: Not done).
- The report has every command that the task has, each with its exit code and last line, or a skip
  that "Commands" allows. A command that is missing did not run.
- For an implementation, read the diff.
- For a finding, compare the cited text with the file before you mark the finding.

**A returned question or failure** is handled by the main session, by the rule of the step that made
the call: `workflow-manual` asks the owner when its rules say so, and `workflow-auto` answers as its
table says. Send the answer to the same subagent with `SendMessage`. A failure of a call that only
runs commands is different: its fix goes to an implementation subagent (or to the main session, for
text), and then a new call runs the commands again.

**A lost or late report.** Each call has one timer, a background `exec sleep 1800`. Start it with
the call and with each message that gives the subagent work or asks for its report. Stop the old one
first, and stop it when the report comes. When it ends first, or a report is missing (for example
after a summary), read the call's `agent-<task>.txt` and look for the subagent with `ListAgents`
(with no such tool, or when it does not list the subagent, ask its agent ID for the report, once: a
message also wakes a subagent that has ended). `SendMessage` and `TaskStop` take the agent ID.

Take the first case that fits. When you found it but cannot tell if it runs, take it as one that
runs.

- You cannot find it in one of these ways, or it ended and there is no file: do not retry. Stop and
  report it (`workflow-auto`: Not done).
- It runs, and its timer runs too: wait for it. After a summary, stop that timer and start a new one,
  because its end can be in the text that was dropped.
- It runs, its timer has ended, it is an implementation, and the checkout changed since the last
  output in the file: wait for it, with a new timer.
- It runs in any other case: write the reason and `closed` in the file, then stop it with
  `TaskStop`. Do not retry, because a command that it started can still run and write. Stop and
  report it as a possible leftover process (`workflow-auto`: Not done).
- It ended: ask it for its report with `SendMessage`. When it gives none, check `HEAD`, the branch,
  the staged changes and the changed files as above, with its rule on a retry. Then handle the call
  as a step skill that fails ("Questions to the user"). The prompt of a retry says which part of the
  change is there already (compare with the first output in the file), and to go on from it.
  `/speckit-bug-fix` does not run again when `fix.md` exists (`BUG-TRIAGE.md`).

## Spec Kit

- Use Spec Kit only if `$MAIN/.specify/` exists and `command -v specify` finds the CLI.
- The order is `/speckit-specify`, then `/speckit-clarify` if the spec has open questions, then
  `/speckit-plan`, `/speckit-tasks` and `/speckit-analyze` (in a subagent: "Subagents").
- Specs go in `.specify/specs/NNN-<name>/` (see "Naming"). `.specify/feature.json` points to the current spec. It is per
  checkout and gitignored.
- Spec Kit does not create branches. `workflow-branch` does.
- `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` rewrite their files and lose earlier
  decisions. Make corrections by hand, then run `/speckit-analyze` again.
- Setup and upgrade steps are in the repo: `docs/development.md`, or the README until that file exists.

### Planning mode

The repo's `docs/development.md` ("Ticket workflow", step 1) holds the rule. "Touches the plugin" is
the file test in "Is this ticket a release?" below.

| The change | Mode |
| --- | --- |
| Touches the plugin and fixes a defect, also an upstream bug-fix port | Spec Kit bug triage |
| Touches the plugin, anything else (behaviour, refactor, prompt or skill text, an upstream feature port) | Spec Kit spec flow |
| Does not touch the plugin (docs outside it, tests only, tooling, CI, Spec Kit, the workflow) | Claude plan mode |

- Decide from the issue text and the files the plan will change. If unclear, ask.
- Before you offer or use bug triage, read `BUG-TRIAGE.md`. It also says when bug triage may be
  used.
- A plugin change never uses plan mode. For it, the planning-mode question chooses only between
  bug triage and the spec flow.
- Give the issue its type label ("Tickets" in the repo's `docs/development.md`) before the branch is made.
- **Folder line:** the issue body ends with `Spec: .specify/specs/NNN-<name>/` or
  `Bug notes: .specify/bugs/NNN-<slug>/`. When you plan in Step 1, `workflow-ticket` adds it.
  When you plan in the worktree for an issue that already exists, add it yourself: append it to the
  body from `gh issue view <n> -R tmathura/copilot-plugin-cc --json body --jq .body` in a scratchpad
  file, then `gh issue edit <n> -R tmathura/copilot-plugin-cc --body-file <file>`. Check the live
  body and the new one first ("Sensitive text" in `EXPORT.md`).
- On resume, plugin work with no `.specify/bugs/NNN-<slug>/` or `.specify/specs/NNN-<name>/` in the branch: stop
  and ask. A plan-mode ticket that grows into plugin files: stop and ask.
- **Spec flow:** pass the folder: `/speckit-specify SPECIFY_FEATURE_DIRECTORY=.specify/specs/NNN-<name>
  <description>` when the issue exists, or `.specify/specs/<name>` in Step 1, before the issue exists
  (`workflow-ticket` adds the number). In Step 1, first check that no untracked
  `$MAIN/.specify/specs/<name>/` exists. Then run
  `/speckit-clarify` if needed, `/speckit-plan`, `/speckit-tasks` and `/speckit-analyze`. The plan
  for the review loop is `spec.md`, `plan.md` and `tasks.md`. In a worktree, check that
  `.specify/feature.json` exists after specify.

## Commit and push rules

- Starting `workflow-manual` counts as permission for every commit, push and PR it makes. It does
  **not** give permission to merge into `main`. Merge only after the user answers the Step 9 question.
  It does not give permission to publish a release either. Publish only after the user answers the
  Step 9 release question. The one exception: starting `workflow-auto` without `--ask-merge` gives
  permission to merge each PR that Step 9 finds ready, and to publish each release whose release
  run allows publishing.
- The permission for a ticket covers its export PR too (`EXPORT.md`): its commit, push and PR,
  and its merge once the owner answered **Merge now** for the ticket's own PR (or
  `workflow-auto` runs without `--ask-merge`). There is no second merge question.
- Never commit or push on `main`.
- Never `git add .` or `git add -A`. Stage files by name, or use `git add -u`.
- If a hook fails, fix the cause and make a new commit. Never use `--no-verify`. Never `--amend` after
  a failed commit.
- Before each commit, run the checks of "Sensitive text" in `EXPORT.md` on the staged files, the
  staged path names and the message file. `workflow-commit` does this; so does each direct
  `git commit -F` ("Bring the branch up to date", `EXPORT.md` step 11).
- Never force-push unless the user asks. Commits are never amended, so plain pushes work. One
  use of a force option is allowed, because it cannot overwrite anything: the first push of an
  export branch, which creates the branch only when the remote has none (`EXPORT.md` step 7).
- A push that GitHub's push protection refuses stops the run. Report it. Never retry it and never
  bypass it. This comes before the other failure rules (also `workflow-auto`'s "retry once" for
  a step skill), for every push: `workflow-pr`, `EXPORT.md` steps 7 and 11, and "Bring the branch
  up to date". When the secret is also in a public source, take "A public secret" in
  `EXPORT.md`.

## Questions to the user

- Use `AskUserQuestion` with 2 to 4 options. Put the recommended option first and add
  `(Recommended)`.
- Step skills act as soon as they are invoked. Do not add "proceed?" questions inside them.
- If a step skill fails, show the error and ask: **Retry (Recommended)** / **Skip** / **Abort**.
  A step skill that `EXPORT.md` calls follows `EXPORT.md`'s failure rules instead, with no
  question.

## Reviewers

This is the only list of the workflow's reviewers. Each reviewer has one row here and one file in
`.claude/skills/workflow-common/reviewers/`. The other workflow files say "each local reviewer" or
"each online reviewer". `code-review` and the docs check are steps of the code review round
(`REVIEW-LOOP.md`), not reviewers of this list.

**Local reviewers** run on this machine. Each writes a blind plan, and reviews each plan, spec,
assessment and code round (`REVIEW-LOOP.md`).

| Reviewer | Record name | File | When it is missing, `workflow-auto` |
| --- | --- | --- | --- |
| Codex | `Codex` | `reviewers/codex.md` | Needs it. Not ready at the start: stops before any branch is made. Not ready later: the ticket is Not done |
| Copilot CLI | `Copilot` | `reviewers/copilot-cli.md` | Needs it, as above |

**Online reviewers** review the PR on GitHub (`PR-REVIEW-LOOP.md`). The constitution calls them bot
reviewers.

| Reviewer | Record name | File | When it is missing, `workflow-auto` |
| --- | --- | --- | --- |
| Copilot (GitHub) | `Copilot` | `reviewers/copilot-github.md` | A request dropped twice is recorded, not a hold. Timeouts: the row on poll timeouts in `workflow-auto` |
| CodeRabbit | `CodeRabbit` | `reviewers/coderabbit.md` | A rate limit is waited for, as its file says. Timeouts: the row on poll timeouts in `workflow-auto` |

Every record (a `rejected:` entry, the plan comparison, the PR body) uses the record name. The two
`Copilot` names stay apart by their place: the `Review round` line or the `PR review` line of the
PR body.

**Sections of a file,** in this order:

- Local: Readiness check and its fix; Calls; Background call; Wait and recover; Verdict words; Skip
  records; Config folder; Clean-up checks; Outside this file.
- Online: Request a review; Wait and retry; Not-run and skip records; Read its review; Nothing left;
  Verdict in the record; Closing-record name; Outside this file.

"Outside this file" lists every other place that names the reviewer.

**Add a reviewer:** add its row and its file, and change the places that its "Outside this file" names.
An online reviewer always needs an entry in `poll-reviews.mjs`, with tests.

**Remove a reviewer:** first remove the scripts, tests and CI lines that its "Outside this file" names,
and change each rule there that still asks for it (the constitution, by its own amendment steps).
Then delete its row and its file. Add a line to "Removed reviewers" with its record name and its skip
records. Its entries in the record parsers, and the samples of them in the tests, stay, because older
round records use that name.

**Removed reviewers:** none.

## Checking review findings

A finding from a local or an online reviewer is a claim, not a fact. Check each one against the code.
"Subagents" says which findings a subagent checks first. The main session gives every mark.

Also check it against the behaviour before the ticket, that is, what `main` does without this
branch. Reject a finding that would change that behaviour, unless the issue asks for the change. If
that behaviour is a real problem, say so in the reason, so that it can get its own ticket. A finding
on what the issue asks for, or one that says this branch broke that behaviour, is checked as usual.

Mark each finding:

- **confirmed**: it is true, and the rule above does not reject it. Apply it without asking. The one
  exception is a fix that changes an existing test, in a review that "No requirement or contract
  change" in `REVIEW-LOOP.md` covers.
- **rejected**: it is not true, or the rule above rejects it. Write the reason in one line.
- **unclear**: you cannot tell. Ask: **Apply the confirmed findings, skip the unclear (Recommended)** /
  **Choose which** / **Stop the loop**.

Print the marks as a short list.

A rejected finding that comes back in a later round with the same point (by its meaning, not its
words) and the same evidence is rejected again with the earlier reason, with no new check. One with
new evidence is checked again: the text it points at changed, it names a new case, or the issue now
asks for the change. If you cannot tell, check it again.

**Spec review page.** It applies to the ticket's own planning folder, the one in the issue's `Spec:`
or `Bug notes:` line (a spec folder `.specify/specs/NNN-<name>/`, or a bug folder `.specify/bugs/NNN-<slug>/`),
when a commit changed a Markdown file in it: in a review round, any commit of the round (a
local review round inside a PR review loop round, step 5 in `PR-REVIEW-LOOP.md`, is part of that round); otherwise
the commit itself, such as the commit of `workflow-manual` Step 6 or of a spec sweep made outside a
review round (`docs/development.md`, "Keeping the spec current"). The folder of a merged ticket is
history: leave its page alone. Once for each such round or commit, after its last commit and before
the next round or the push, with every change in the folder in a commit (so the folder is clean
and a new page's snapshot is that commit, not `-wip`), do one of these:

- **An upstream port whose `assessment.md` verdict is now `invalid`** has no page. If the folder
  has a page the skill built, `git rm` it and commit with `workflow-commit`, the description
  `Remove the spec review page` and the file list `<folder>/review.html`. Otherwise do nothing.
  Skip steps 1 and 2 below.
- **Any other folder:** if it has no `review.html`, build its first page; otherwise refresh the
  page, so that its "What moved" section shows what that round changed. Do steps 1 and 2 below.

1. Run `spec-review-page` on the folder in a subagent: an Agent call with `model: sonnet`
   ("Subagents").
   - Before the call, note `git rev-parse HEAD` and `git branch --show-current`. Below, "status"
     is `git status --porcelain --untracked-files=all`, and `<folder>` is the folder's path
     without the `/` at its end. Status must print nothing now: the page step runs after the last
     commit, and step 2's `workflow-commit` would commit a staged file or ask about other changed
     ones. If it prints anything, stop and report it. Also stop and report it when
     `git check-ignore -q -- <folder>/review.html` exits with anything but 1 (1: not ignored). Exit
     0 means git ignores the page: status would not show it, a retry would delete it, and step 2
     could not stage it.
     Delete `<scratchpad>/content.html` if it exists, so the build cannot use an earlier fragment.
   - The prompt gives the checkout's absolute path, the folder's path relative to it, and the
     session's scratchpad for the skill's `content.html`. It says to run every command from the
     checkout, and: build the page with the `spec-review-page` skill
     (`.claude/skills/spec-review-page/SKILL.md`). Do not stage or commit. Report the build's
     exit code and its line `missing anchors: <n>`. Where the skill says to ask, stop and report
     the question.
   - Wait for the report. Check each report in this order:
     - If HEAD or the branch changed, or status lists any file but `<folder>/review.html`, do not
       retry. Stop and report what changed, so that the owner decides what happens to it.
     - If the report holds a question from the skill, ask the owner that question, as the skill
       would. Send the answer to the subagent with `SendMessage`, and wait for its next report.
       An answer that stops the build makes it a failed build.
     - Otherwise the build passed only when the report gives exit code 0 and
       `missing anchors: 0` (the build prints the count before it writes the page), and
       status lists `<folder>/review.html`, that file exists, and `git diff --cached --quiet`
       succeeds (nothing is staged).
   - Any other result is a failed build. A failed build is a step skill that fails ("Questions to
     the user"), but ask only **Retry (Recommended)** / **Abort**. A skipped refresh would push a
     stale page, and the constitution asks for the page to be rebuilt in the same change.
   - Before a retry, run the first check of the report again. Then put the page back as the noted
     HEAD has it, and touch no other file. Run
     `git ls-tree --name-only <HEAD> -- <folder>/review.html`. If it prints the path, run
     `git restore --source=<HEAD> --staged --worktree -- <folder>/review.html`. If it prints
     nothing, run `git rm --cached -f --ignore-unmatch -q -- <folder>/review.html` and delete the
     file if it exists. If any of these commands fails, stop and report it. The new build then
     diffs from the same previous page. Then start again at "Before the call".
2. Commit the page on its own: `workflow-commit` with the description `Refresh the spec review page`
   and the file list `<folder>/review.html`. This rule is the request to commit that
   `spec-review-page` Step 5 waits for.

A round that changed no Markdown in the folder leaves the page alone, so its "What moved" section
is not reset to nothing. A `review.html` without the skill's marker (its Step 1) was written by
hand: leave it alone.

## Blind plan

Before Claude's plan is shown, each local reviewer writes its own plan from the task alone. They
do not see Claude's plan, so they can find a simpler approach or a different root cause. Run it once
per ticket, in every planning mode.

1. Write `<scratchpad>/blind-plan-<n>.md` with the file tool. In Step 1, before the issue exists,
   use a short kebab-case name for the task in place of `<n>`. Put in it this request, then the
   issue title and body from `gh issue view <n>`, checked first as "Each read of GitHub text" in
   `EXPORT.md` says (in Step 1: the task description), without the folder line:

   > Plan the change that the text below asks for, in the repo in the current directory. Read the
   > code and docs you need, but do not change any file. Give a short plan, as a list: the root cause
   > (only for a bug); the files to change, and what changes in each; the approach, and any simpler
   > option you see; the tests or checks that prove it.

   Put nothing from Claude's plan or reasoning in it. When the task uses files outside the repo,
   paste their text into the prompt file, because the reviewers' sandbox reads only the repo. Do
   the same in a plan review prompt file. Never paste a session transcript or a memory file:
   reviewers get only the entries and records written from them. Check the prompt file before
   the call ("Sensitive text" in `EXPORT.md`). An issue that already has a `## Plan comparison`
   was planned before: do not run the blind plan again.
2. Start each ready local reviewer with the blind plan call of its file, as "Background calls" in
   `REVIEW-LOOP.md` says, then plan while they run. Until every call has ended, write nothing
   in the checkout that shows Claude's plan: in the Spec Kit modes, read the code, and start the
   skill that writes the planning folder only after the calls end. A plan-mode plan lives outside
   the checkout. The install and ready checks are in each reviewer's file: plan with the
   ready ones, or skip this step when none is ready. A blind-plan call that fails twice only leaves
   out that reviewer's plan; a stopped call is handled as "Background calls" in `REVIEW-LOOP.md` says. Say in the
   comparison which plan is missing and why.
3. When the plans are done, write a short comparison: where they agree, where they differ and why,
   and what Claude took from them. Claude's plan with those changes (the merged plan) is the plan
   for the review loop. A difference that needs the owner's decision is asked like an unclear
   finding ("Checking review findings").
4. The comparison goes in the issue body as a `## Plan comparison` section. In Step 1 it is part of
   the ticket draft, and `workflow-ticket` puts the folder line after it. For an issue that exists,
   edit the body as for the folder line ("Planning mode"), with its checks, but put the section
   above the folder line, so the folder line stays last. There it survives a resume, and
   `workflow-pr` copies it into the PR body. The history export keeps it ("History" in
   `docs/development.md`).

## Release

The release run and the publishing of a release are in `RELEASE.md`; the release run records are in
`RELEASE-RECORD.md`.

### Is this ticket a release?

Decide in Step 4, from the files the ticket changes:

| The PR changes | Release? |
| --- | --- |
| Anything under `plugins/copilot/`, or `.claude-plugin/marketplace.json` | Yes. Claude Code updates an installed plugin by its version, so a shipped change with no new version can stay unseen by users. |
| Only files outside those: `docs/`, `tests/`, `.github/`, `.specify/`, `.claude/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.*.json`, `README.md`, `CLAUDE.md`, `UPSTREAM.md`, `NOTICE`, `.gitignore`, `.gitattributes` | No. These are not part of the installed plugin. |

For a release, pick the level by what users see (SemVer, as the constitution says):

| Level | When |
| --- | --- |
| Patch `X.Y.Z+1` | A fix, or a change users do not notice in commands, flags or output |
| Minor `X.Y+1.0` | A new command, flag or behaviour that breaks nothing |
| Major `X+1.0.0` | A command, flag or output shape removed or changed in a way that breaks use |

Then, in the same PR: run `npm run bump-version -- X.Y.Z`, add the `CHANGELOG.md` entry ("Publishing" in `RELEASE.md`), and
say the level and the reason in the PR body. The version files and the `CHANGELOG.md` entry do not
count toward the 3-file limit. Each user-facing ticket is its own release; do not batch.

## PR body

```markdown
## Problem
What was wrong, with evidence (error text, issue link, failing case).

## Change
What changed and why. Name any change to a contract, schema, CLI flag or infrastructure.

## Testing
What was checked, how and by whom: the commands that ran locally with their results, what CI
covers, what the owner tried. Then "Not checked:" with each thing that was not. Say so if nothing
could run.

## Plan comparison
The issue's `## Plan comparison` section, copied. Then one line for each option dropped after
planning (in the work or a review round), with its reason, or "No option was dropped after
planning."

## Review rounds
Review round (`code-review`, <record name of each local reviewer>): <n> rounds, last result <result per reviewer><, ended because no finding changed a requirement or a contract>. Rejected findings: <reviewer: finding: reason>.
PR review: <n> rounds, <state> (per online reviewer, by its record name). Rejected findings: <reviewer: finding: reason>.

## State
Where the work stands, and what is left open: a finding left for its own ticket, a known limit,
the next useful step. "Nothing is left open." if that is so.

Closes #<n>
```

The squash commit on `main` is this body ("Merge style" in "Repo"), and the history entry of the
ticket points to its sections (`EXPORT.md`). So the body is the one record of the ticket:

- Keep the headings as they are above. The history export finds a section by its heading.
- Keep facts apart from what is only expected. "The build passed" is not "the owner tried it",
  and "CI covers it" is not "it ran". A check that did not run goes under "Not checked:".
- **Review rounds** holds each rejected finding of both loops, with its reviewer and its reason.
  After the merge the branch commits are gone, so a finding that is only in a commit message is
  lost. The findings have three sources, and a rewrite of the body reads all three and drops
  none: `collect-rejected.mjs` (the round commits of `workflow-manual` Step 7), the bodies of the
  PR review loop commits on the branch (`git log origin/main..HEAD`), and the present PR body
  (a PR review round that only rejects makes no commit, so only the body holds its findings).
- A ticket whose issue has no `## Plan comparison` (planned before the blind plan existed) still
  gets the section, with only the line about dropped options. The entry's "Options dropped" field
  points to it.
- Leave out **Review rounds** until there is something to report.
- Do not add a "Generated with Claude Code" footer.
- Each push to an open PR rewrites the body so it describes the branch as it is now. Never add a
  change log to it.
- **Check for sensitive text and skip words** before each `gh pr create` and each `gh pr edit` of
  a title or body, also the direct edits in "PR review loop", because the text becomes a commit
  that cannot be removed without rewriting `main`. Run both checks of "Sensitive text" in
  `EXPORT.md` on the title and the body file, with `scan --merge-message`.
