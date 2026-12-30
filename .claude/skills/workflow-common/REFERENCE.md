# workflow: shared reference

The `workflow-*` skills read this file first. It holds the repo facts and the rules they share. The
step skills link to it and do not repeat it.

This is a solo project: no Slack, no QA handoff, no colleague review, no Flow labels.

## Reading these files

This file holds what every step needs. The loops and long procedures are in the files next to it, in
`.claude/skills/workflow-common/`, and next to the `SKILL.md` of `workflow-manual`:

| File | Holds | Read at |
| --- | --- | --- |
| `REVIEW-LOOP.md` | "Local review loop", "Background calls", "Code review round" | The start of `workflow-auto`; the blind plan; the plan review; `workflow-manual` Step 7; the PR review loop (a wait in a reviewer's file, steps 5 and 6, the end rule); a release run ("Background calls") |
| `PR-REVIEW-LOOP.md` | "PR review loop" | `workflow-manual` Step 8b; `EXPORT.md` step 9 |
| `reviewers/<name>.md` | One reviewer: how to check, call, wait for and read it ("Reviewers", below) | A local reviewer: wherever `REVIEW-LOOP.md` is read to check or call it. An online reviewer: `PR-REVIEW-LOOP.md` steps 1 to 3 and its end rule |
| `RELEASE.md` | "Release run", "Publishing" | `workflow-manual` Step 4 of a release ticket (the `CHANGELOG.md` entry) and Step 9 point 8 of a release; `workflow-auto` when it does a release run; a case in `RELEASE-RECORD.md` that names it |
| `RELEASE-RECORD.md` | "Record", "Setup step 1" (with "Table as proof"), "Step 9 of the release run" and "A red CI run on `main`" | Before each release run, with `RELEASE.md`; `workflow-manual` Step 9 point 10 when a release run record exists; `workflow-auto` at its start, before each ticket, after each release run, merge and summary, and before the stop; `EXPORT.md` step 12 (the CI run on the export's merge commit) |
| `EXPORT.md` | "History export", "Sensitive text", "A public secret" | The start of `workflow-manual` and `workflow-auto` and before each ticket (the hold file); before text is read from or written to GitHub, and before a commit or a reviewer call ("Sensitive text"); `workflow-manual` Step 9 (the checks before the merge, and point 9, the export); wherever another file names it |
| `EXPORT-RECOVERY.md` | What to do when a step of the export goes wrong, "Title repair", "Behind main" and "Output of merge and close" | Only when `EXPORT.md`, `workflow-pr`, `workflow-auto` or `workflow-manual` Step 9 sends you there |
| `RECOVERY.md` | "A lost or late report", "A failed page build" | Only when the case comes up: "Subagents" and "Spec review page" below |
| `BUG-TRIAGE.md` | "Bug triage" | Before bug triage is offered or used: the planning mode question of a ticket that touches the plugin, and Steps 4, 5, 6, 7 and 8b of a bug triage ticket; `workflow-commit` when bug notes are committed; a bug check that the after-compaction hook runs again |
| `workflow-manual/resume.md` | "Resume" | `workflow-manual` for a ticket that has a branch |
| `workflow-manual/plan.md` | The Spec Kit parts of Step 1 | Before a Spec Kit mode is offered or used |
| `workflow-manual/pr-and-merge.md` | Steps 8, 8b and 9, "Bring the branch up to date" | `workflow-manual` Step 8, and at once on a resume that starts after it; `EXPORT.md` step 11, also when `workflow-auto` runs the export of a recovered release; `workflow-auto` where its table or its report names a point of Step 9 |

1. **Read once.** Read this file, and each file in the table, again only after one of these events:
   the session start; a summary of the conversation; a pull; a merge of `origin/main` (also while it
   is still staged); entering or leaving a worktree or another checkout; and, for one file, an edit
   of that file. After such an event, read a file again when the next step needs it, from the
   checkout you now work in. Only after a summary, the after-compaction hook
   (`.claude/settings.json`) says which files to read again at once.
2. **Pointers.** When the instruction you are carrying out points to a section in another of these
   files, read that file first, by rule 1. Follow a pointer inside a case (a PR review loop round,
   a bug triage ticket, a release, an `--allow-empty` round commit) only when that case applies. A
   file name in the table above, or in text that only describes, is no reason to read.
3. **Per-round reads.** Follow a sentence that says to read a section before each round, or before a
   step of a loop, each time, also when rule 1 would skip the file.
4. **Fresh readers.** A reviewer prompt or a spawned session reads the files it needs fresh.

## Repo

| Fact | Value |
| --- | --- |
| Repo | `tmathura/copilot-plugin-cc` on GitHub |
| Remote | `origin` = `https://github.com/tmathura/copilot-plugin-cc.git` |
| Default branch | `main` |
| Merge style | squash: `gh pr merge --squash --delete-branch`. The repo settings and the ruleset allow no other method, and GitHub deletes the head branch after a merge. A merge by hand takes the PR title and the PR body as the commit text (`squash_merge_commit_title=PR_TITLE`, `squash_merge_commit_message=PR_BODY`). The workflow passes the text it checked, with `--subject` (`<title> (#<pr>)`, from a file), `--body-file` and `--match-head-commit` (`workflow-manual` Step 9). "PR body" says what the body must hold. |
| PR template | none; use "PR body" below |
| Branch rules | Changes to `main` go through a PR. No force-push to `main`, and no deleting it. 0 approvals needed. Online reviewers ("Reviewers") review each push. A PR merges only when the CI jobs `CI (ubuntu-latest)` and `CI (windows-latest)` passed, CodeQL found no error alert and no security alert of high or critical level, every review thread is resolved, and its branch has the latest `main` (ruleset "Protect main + Copilot review"). |
| CI | `.github/workflows/pull-request-ci.yml`, on each PR and on each push to `main`, so each merge commit gets its own run |
| Security | CodeQL default setup (no workflow file; when a head gets no scan: "Wait for CI" in `workflow-manual/pr-and-merge.md`), Dependabot alerts and updates (`.github/dependabot.yml`; each of its PRs becomes a ticket: "Dependabot" in `docs/development.md`), private vulnerability reporting (`SECURITY.md`) |
| Features | Wiki and Projects are off. Issues are on, with the bug form `.github/ISSUE_TEMPLATE/bug_report.yml`. Blank issues stay allowed, for `workflow-ticket`. |
| Labels | `bug`, `enhancement`, `documentation`, `duplicate`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix`, `accessibility` ("Tickets" in `docs/development.md` says when to use each) |

## Shell and paths

The skills must work the same on macOS, Linux and Windows.

- Run every command with the Bash tool (Git Bash on Windows).
- Do not use PowerShell, `cmd`, `.exe` paths, drive letters or fixed home folders.
- Use only `git`, `gh`, `node`, `npm`, `claude`, `uv`, `specify`, POSIX `sh` builtins, and the
  standard POSIX tools that the steps use, such as `mkdir`, `sort`, `grep`, `awk`, `sed` and `sleep`.
- Do not pass `-R` with a different repo to `gh`.
- Run commands from the root of the current checkout (main checkout or worktree,
  `git rev-parse --show-toplevel`). Paths such as `.claude/skills/...` are relative to it.
- Never put generated text (titles, focus text, bodies, findings) inside double quotes or a heredoc
  in a shell command: backticks and `$(...)` in it would run. Write long text to a scratchpad file
  with the file tool and pass the file (`--body-file`, `git commit -F`, `-F body=@<file>`,
  `--prompt-file`). Put a short one-line text in single quotes, and write each `'` in it as `'\''`.

Tools that must be on the PATH:

| Tool | Notes |
| --- | --- |
| `git` | 2.31 or later |
| `gh` | 2.48 or later (the review poll uses `gh api --slurp`). `gh auth status` shows a login, and `gh api repos/tmathura/copilot-plugin-cc --jq .permissions.push` prints `true` |
| `node` | The local reviewers and the review poll use it |
| `specify` | only for Spec Kit |
| `uv` | Spec Kit setup, and `spec-review-page` (its build command is in the skill's Step 4) |

If `command -v <tool>` prints nothing, stop and tell the user what to install.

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

- Each ticket gets one worktree under `$WT_ROOT`. The one second worktree a ticket may have is its
  export worktree (`EXPORT.md`), after its merge.
- The main checkout stays on `main`. Do not edit it for a ticket.
- If `.env` exists in the main checkout, copy it into each new ticket worktree (not the export
  worktree). Copy nothing else.
- Enter a worktree with `EnterWorktree`. Set `path` exactly as `git worktree list --porcelain` prints
  it after `worktree `. That form works on every OS (on Windows `C:/...`, not `/c/...`).
- If the session is in another worktree, call `ExitWorktree` with `action: "keep"` first.
- `ExitWorktree` does not remove a worktree entered by `path`. Remove it with `git worktree remove`
  from the main checkout.

## Commands

| Purpose | Command |
| --- | --- |
| Install | `npm ci --include=dev` (with the dev dependencies that the build needs, also when `NODE_ENV=production` is set) |
| Build | `npm run build` (the `tsc` type check; CI runs it too) |
| Format | none configured yet |
| Test | `npm run test:short` and `npm run check-version`. The first one runs the tests of `npm test` with a short report. When it does not show the cause of a failure, run `npm test` |
| Validate | `claude plugin validate .` (skip with a note if `claude` is not on the PATH; CI runs it too, with the Claude Code version set in `.github/workflows/pull-request-ci.yml`) |
| History | `npm run history -- <export\|build\|check\|scan>`: not part of this order. `EXPORT.md` says when each one runs; `npm test` runs `check` |

Run them in a subagent ("Subagents", below), but not the History row. Run them in this order, each
time. The install runs each time when `package-lock.json` exists, also when there is a
`node_modules/` already. If it fails, run none of the other commands, and handle it as any failed
command (`workflow-manual` Step 5).

When the repo gets tooling, add the commands here. Do not guess them in the step skills.

## Subagents

The main session keeps the verdicts, the gates, the scope decisions, the commits and the round
record. The work in this table runs in a subagent. Each Agent call names its `model`; a skill's own
`model:` line does not apply inside a subagent.

| Work | `model` |
| --- | --- |
| Implementation, with the tests of that task: `/speckit-implement` tasks, `/speckit-bug-fix`, the edits of a plan-mode plan, a review round's fix to code (a script included) | `opus` |
| `/speckit-analyze` | `opus` |
| The Install, Build, Test and Validate rows of "Commands", in one call, and `/speckit-bug-test` | `sonnet` |
| The first check of a round's findings, in one call | `sonnet` |
| The reads of `workflow-audit` | `opus` |
| The spec review page ("Checking review findings") | `sonnet` |

These stay in the main session: a round's fix to spec, doc or rule text; `code-review` and the docs
check; the calls of the local reviewers; the History row of "Commands". So does a finding that one
grep or one file read can check, that repeats another one, or that was rejected before with the same
evidence. When no other finding is left, there is no call for the first check.

The rules of a step for a subagent or a failure (the page step, `EXPORT.md`, `BUG-TRIAGE.md`) win
over this section.

**Instructions of the owner.** When `workflow-auto` has some for the ticket ("Owner instructions" there), each
prompt of a subagent, a local reviewer, `code-review`, a blind plan and a Spec Kit skill gets them under the heading
`Instructions of the owner`. The rules of **The prompt** win over them, and one that asks for a commit, a push or a
write to GitHub is for the main session only: leave it out.

**The prompt** gives the absolute path of the checkout, the task, the files to read (the plan, the
issue text, the findings), and each answer that the workflow already gives, such as the overwrite of
`test.md`. It also gives these rules, which win over the text of a skill:

- Run every command from that checkout. Do not stage, commit, push or write to GitHub.
- Never ask the owner, never decide a gate or the scope, never leave the plan, and never start a
  subagent. When the task needs one of these, or when a command or a test fails, stop and change
  nothing more. Return the question or the failure with the output of `git status --porcelain`.
  These cases do not stop the task:
  - a test that the task writes first, to see it fail;
  - an implementation: a build error in the code that it just wrote. It fixes that error;
  - a short test run that fails and does not show the cause: run `npm test` ("Commands"), then stop;
  - a failed check of `/speckit-bug-test`: it fixes nothing and writes the result to `test.md`.
- Before you write new code, look for code that does the same thing, and use it. The principles of the
  constitution win: for example, code that mirrors upstream keeps the module boundaries of upstream, also when that
  means a copy. When the reuse needs a refactor that the plan does not name, stop and return the question.
- Report each command with its exit code and its last output line, and the details of a failure. For
  an implementation, list the changed files. For findings, give for each one the file, the line and
  the text found there, and no verdict. For `/speckit-analyze`, give its whole report.

**One at a time.** While a subagent runs, the main session changes nothing in the checkout and starts
no other subagent. One exception: the reads of `workflow-audit`, which change nothing, run at the same time.

**Before each call,** write `<scratchpad>/agent-<task>.txt`: the task, and the output of the commands
below. `<task>` is a short name, another one for each call. Start the `description` of the Agent call
with it, so that `ListAgents` shows which file belongs to which subagent.

```bash
git rev-parse HEAD; git branch --show-current; git status --porcelain --untracked-files=all
git diff --cached; git diff; git ls-files --others --exclude-standard | git hash-object --stdin-paths
```

The file is a log. Only add to it:

- the agent ID that the call returns, and the task ID of each timer;
- the output of the commands again, before each message that lets the subagent go on with its work,
  and at the start of each new timer. Give each output a heading: `before the call`, `before a go-on
  message` or `new timer`;
- the last line `closed`, when the call is over: its report is checked and no message will follow, or
  you gave the call up.

After a summary, list the `agent-*.txt` files before you do anything in the checkout. A file with no
line `closed` is an open call: handle it as "A lost or late report" says.

**Check the report before you use it,** also when it is a question or a failure. Run the same
commands again. Compare with the output from before the call, or from before the last message that
let the subagent go on with its work. The output at a new timer, or at a message that only asks for a
report, does not count here.

- `HEAD`, the branch and the staged changes are as before, and only files that the task can change
  did change. A call that only runs commands changes no file but `test.md`. If this is not so, do
  not retry: stop and report what changed (`workflow-auto`: Not done).
- The report has every command that the task has, each with its exit code and last line, or a skip
  that "Commands" allows. A command that is missing did not run.
- For an implementation, read the diff.
- For a finding, compare the cited text with the file before you mark the finding.

**A returned question or failure** is handled by the rule of the step that made the call. Send the
answer to the same subagent with `SendMessage`. For a failure of a call that only runs commands, the
fix goes to an implementation subagent (or to the main session, for text), and then a new call runs the
commands again.

**A lost or late report.** Each call has one timer, a background `exec sleep 1800`. Start it with
the call and with each message that gives the subagent work or asks for its report. Stop the old one
first, and stop it when the report comes. When it ends first, or a report is missing (for example
after a summary), do what "A lost or late report" in `RECOVERY.md` says.

## Spec Kit

- Use Spec Kit only if `$MAIN/.specify/` exists and `command -v specify` finds the CLI.
- A requirement that the issue leaves open is a question for the owner, never a guess. This wins over the text of
  the skills. Ask before `/speckit-specify`, all questions at once, and write the answers in the issue. A gap that
  shows only in the spec is marked `[NEEDS CLARIFICATION: ...]`, also when there are more than three. The questions of
  `/speckit-clarify` go to the owner too. Start `/speckit-plan` only when each
  question has its answer in `spec.md` and in the issue. With no issue yet, the answers go in the ticket draft later.
- The order is `/speckit-specify`, then `/speckit-clarify` if the spec has open questions, then
  `/speckit-plan`, `/speckit-tasks` and `/speckit-analyze` (in a subagent: "Subagents"), until it is clean
  ("Analyze until clean", below).
- Specs go in `.specify/specs/NNN-<name>/` (see "Naming"). `.specify/feature.json` points to the
  current spec. It is per checkout and gitignored.
- Spec Kit does not create branches. `workflow-branch` does.
- `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` rewrite their files and lose earlier
  decisions. Make corrections by hand, then run `/speckit-analyze` again.
- Setup and upgrade steps are in `docs/development.md`.

### Analyze until clean

In the spec flow, a clean pass of `/speckit-analyze` must count at three points: before the plan review; after it (in
Step 1, before the ticket draft); and before the first change of Step 4, also on a resume. When none counts, run it
until a pass is clean. Before each run, check that `.specify/feature.json` points to the spec folder of the ticket.

A pass is **clean** when its report came and has no finding, or only findings that were rejected or left by the owner
before. It counts only for the text that it read: when `spec.md`, `plan.md`, `tasks.md` or the constitution changed
after the run started, it does not count. A tick in `tasks.md` and the number in the folder name are no such change.
When you cannot tell, run it again. A run that failed or gave no report is no pass, and has no record.

1. Check each finding ("Checking review findings"). Fix it by hand, or reject it with its reason. A confirmed break of
   the constitution is fixed, or it stops the plan as a principle that is "not met". One that the principle allows, that
   the owner approved and that Complexity Tracking in `plan.md` names is rejected with that reason.
2. When the pass is not clean, run `/speckit-analyze` again. But after 3 such passes in a row, or after one that
   changed no file and gave no new reason, ask first, with the findings that are left: **One more pass
   (Recommended)** (when it is not clean, ask again) / **Leave them, each with a reason** (not for a confirmed break of
   the constitution) / **Stop**. After **Leave them**, the pass counts as clean when it changed no file. When it changed
   one, run it again with no question, and count the 3 passes from there.
3. Each pass has a record ("The record file" in `REVIEW-LOOP.md`), written after the answer when there is a question,
   and before each stop and each hold. A finding that is still open gets a `not applied:` line there. When the folder is
   committed already, add the entry by hand under `## Plan review rounds`, for the next commit.

From the first code review round on, the `/speckit-analyze` of the newest round takes the place of these passes, and its
findings are review findings. Each `/speckit-analyze`, also that one, gets the lines `rejected: speckit-analyze:` and
`not applied: speckit-analyze: ...: the owner's choice` of the earlier passes, with the text that `code-review` gets for
its list.

### Planning mode

The repo's `docs/development.md` ("Ticket workflow", step 1) holds the rule. "Touches the plugin" is
the file test in "Is this ticket a release?" below.

| The change | Mode |
| --- | --- |
| Touches the plugin and fixes a defect, also an upstream bug-fix port | Spec Kit bug triage |
| Touches the plugin, anything else (behaviour, refactor, prompt or skill text, an upstream feature port) | Spec Kit spec flow |
| Does not touch the plugin (docs outside it, tests only, tooling, CI, Spec Kit, the workflow) | Claude plan mode |

- Decide from the issue text and the files the plan will change. If unclear, ask.
- Before you offer or use bug triage, read `BUG-TRIAGE.md`: it says when bug triage may be used, and when a bug
  moves to the spec flow ("Mode: spec flow" there).
- A plugin change never uses plan mode. Its planning-mode question offers only bug triage and the
  spec flow.
- Give the issue its type label ("Tickets" in `docs/development.md`) before the branch is made.
- **Folder line:** the issue body ends with `Spec: .specify/specs/NNN-<name>/` or
  `Bug notes: .specify/bugs/NNN-<slug>/`. When you plan in Step 1, `workflow-ticket` adds it.
  When you plan in the worktree for an issue that already exists, add it yourself: append it to the
  body from `gh issue view <n> -R tmathura/copilot-plugin-cc --json body --jq .body` in a scratchpad
  file, then `gh issue edit <n> -R tmathura/copilot-plugin-cc --body-file <file>`. Check the live
  body and the new one first ("Sensitive text" in `EXPORT.md`).
- On resume, plugin work with a commit of the ticket or a change in a plugin file, but no
  `.specify/bugs/NNN-<slug>/` or `.specify/specs/NNN-<name>/`: stop and ask. A plan-mode ticket that grows into
  plugin files: stop and ask. A bug folder with `Mode: spec flow` in its `assessment.md`: do what "Mode: spec flow"
  in `BUG-TRIAGE.md` says before anything else.
- **Spec flow:** pass the folder: `/speckit-specify SPECIFY_FEATURE_DIRECTORY=.specify/specs/NNN-<name>
  <description>` when the issue exists, or `.specify/specs/<name>` in Step 1, before the issue exists.
  In Step 1, first check that no untracked `$MAIN/.specify/specs/<name>/` exists. Then follow the order
  above. The plan for the review loop is `spec.md`, `plan.md` and `tasks.md`. In a worktree, check that
  `.specify/feature.json` exists after specify.

## Commit and push rules

- Starting `workflow-manual` counts as permission for every commit, push and PR it makes. It gives
  **no** permission to merge into `main` or to publish a release: do these only after the user
  answers the Step 9 question for it. The one exception: starting `workflow-auto` without
  `--ask-merge` gives permission to merge each PR that Step 9 finds ready, and to publish each
  release whose release run allows publishing.
- The permission for a ticket covers its export PR too (`EXPORT.md`): its commit, push and PR,
  and its merge once the owner answered **Merge now** for the ticket's own PR, or allowed it in "A merged
  ticket" in `resume.md` (or
  `workflow-auto` runs without `--ask-merge`). There is no second merge question.
- Never commit or push on `main`.
- Never `git add .` or `git add -A`. Stage files by name, or use `git add -u`.
- If a hook fails, fix the cause and make a new commit. Never use `--no-verify`. Never `--amend`.
- Before each commit, run the checks of "Sensitive text" in `EXPORT.md` on the staged files, the
  staged path names and the message file, also for a direct `git commit -F` ("Bring the branch up to
  date", "Behind main" in `EXPORT-RECOVERY.md`).
- Never force-push unless the user asks. One use of a force option is allowed, because it cannot
  overwrite anything: the first push of an export branch, which creates the branch only when the
  remote has none (`EXPORT.md` step 7).
- A push that GitHub's push protection refuses stops the run. Report it. Never retry it and never
  bypass it. This comes before the other failure rules (also `workflow-auto`'s "retry once" for a
  step skill), for every push: `workflow-pr`, `EXPORT.md` steps 7 and 11, and "Bring the branch up to
  date". When the secret is also in a public source, take "A public secret" in `EXPORT.md`.

## Questions to the user

- Use `AskUserQuestion` with 2 to 4 options. Put the recommended option first and add
  `(Recommended)`.
- Step skills act as soon as they are invoked. Do not add "proceed?" questions inside them.
- If a step skill fails, show the error and ask: **Retry (Recommended)** / **Skip** / **Abort**.
  A step skill that `EXPORT.md` calls follows `EXPORT.md`'s failure rules instead, with no
  question.

## Reviewers

This is the only list of the workflow's reviewers. Each one has one row here and one file in
`.claude/skills/workflow-common/reviewers/`. The other workflow files say "each local reviewer" or
"each online reviewer". `code-review` and the docs check are steps of the code review round
(`REVIEW-LOOP.md`), not reviewers of this list.

**Local reviewers** run on this machine. Each writes a blind plan, and reviews each plan, spec,
assessment and code round (`REVIEW-LOOP.md`).

| Reviewer | Record name | File | When it is missing, `workflow-auto` |
| --- | --- | --- | --- |
| Codex | `Codex` | `reviewers/codex.md` | Needs it. Not ready at the start: stops before any branch is made. Not ready later: the ticket is Not done |
| Copilot CLI | `Copilot CLI` | `reviewers/copilot-cli.md` | Needs it, as above |

**Online reviewers** review the PR on GitHub (`PR-REVIEW-LOOP.md`). The constitution calls them bot
reviewers.

| Reviewer | Record name | File | When it is missing, `workflow-auto` |
| --- | --- | --- | --- |
| Copilot (GitHub) | `Copilot (GitHub)` | `reviewers/copilot-github.md` | A request dropped twice is recorded, not a hold. Timeouts: the row on poll timeouts in `workflow-auto` |
| CodeRabbit | `CodeRabbit` | `reviewers/coderabbit.md` | When its free reviews are used up, it is skipped for a head that Copilot reviews, and recorded; its file gives the rule. Timeouts: the row on poll timeouts in `workflow-auto` |

Every record (a round record, the plan comparison, the PR body) uses the record name. Older records say `Copilot`
for both; their line in the PR body, `Review round` or `PR review`, tells which one it was.

**Sections of a file,** in this order:

- Local: Readiness check and its fix; Calls; Background call; Wait and recover; Verdict words; Skip
  records; Config folder; Clean-up checks; Outside this file.
- Online: Request a review; Wait and retry; Not-run and skip records; Read its review; Nothing left;
  Verdict in the record; Closing-record name; Outside this file.

**Add a reviewer:** add its row and its file, and change the places that its "Outside this file" names.
An online reviewer always needs an entry in `poll-reviews.mjs`, with tests.

**Remove a reviewer:** first remove the scripts, tests and CI lines that its "Outside this file" names,
and change each rule there that still asks for it (the constitution, by its own amendment steps).
Then delete its row and its file. Add a line to "Removed reviewers" with its record name and its skip
records. Its entries in the record parsers, and their samples in the tests, stay.

**Removed reviewers:** none.

## Checking review findings

A finding from a local or an online reviewer is a claim, not a fact. Check each one against the code.
"Subagents" says which findings a subagent checks first. The main session gives every mark.

Also check it against the behaviour before the ticket: what `main` does without this branch. Reject a
finding that would change that behaviour, unless the issue asks for the change, or only the owner decides it ("A
change of the scope", below). If that behaviour is a real problem, say so in the reason, so that it can get
its own ticket. A finding on what the issue asks for, or one that says this branch broke that behaviour, is checked
as usual.

Mark each finding:

- **confirmed**: it is true, and the rule above does not reject it. Apply it without asking, with two
  exceptions: a fix that changes an existing test, in a review that "No requirement or contract change" in
  `REVIEW-LOOP.md` covers, and a change of the scope (below).
- **rejected**: it is not true, or the rule above rejects it. Write the class and the evidence in one line ("The
  record of a round" in `REVIEW-LOOP.md`).
- **unclear**: you cannot tell. Ask: **Apply the confirmed findings, skip the unclear (Recommended)** /
  **Choose which** / **Stop the loop** (first commit the record, as that section says).

**A change of the scope** ("No requirement or contract change" in `REVIEW-LOOP.md` says what it is). When the issue
can do without it, reject the finding, with the reason that it needs its own ticket. When the issue cannot be right
without it, or you cannot tell, only the owner decides, also when it would change what `main` does. Fix and test the
other findings of the round first, then ask before the round is committed:

- **Add it to this ticket (Recommended):** add the dated scope line to the issue (or to the ticket draft), then
  make the fix.
- **Leave it out** / **Make a ticket for it:** the finding is rejected, with the owner's answer as the reason.

`workflow-auto` holds the ticket for it at the end of the round ("Not done"), also of step 5 or 6 of the PR review loop.
It finishes the round for the other findings, with no new review of them: the checks, the commit, and in the PR review
loop the push and the replies. The thread of this finding stays open. The comment that holds the ticket is the record of
the finding, so post it before the commit. It lists each such finding that waits for an answer, with a number, also
when another reason holds the ticket. After a plan review, it also gives a plan-mode plan in full, or names the
planning folder.

A resume, and the start of a ticket with no branch, first reads all comments of the owner's login that held the
ticket, on the issue and on each of its PRs, and settles each change of the scope that they list. One is settled
when a commit, the plan or a `rejected:` entry (also in the body of a merged PR) shows it. "Each ticket" in the
`SKILL.md` of `workflow-auto` says whose comment is an answer, and where. It counts only for the findings that it
answers. Both count only when they came after the newest comment that lists the finding. With no answer,
`workflow-manual` asks, and `workflow-auto` does not start the ticket. To add it is a Step 4 change of
`workflow-manual`, with the scope line, Step 5 and Step 6, or a change of the plan. To leave it out is a `rejected:`
entry, with the answer as the reason, in the record of the next round. Then reply to its thread and resolve it. A
resume that settles one runs the plan review again, or Step 7 and all that follows it, also when a loop has an end
line.

Print the marks as a short list.

A finding that was rejected, or that the owner chose not to apply, and that comes back in a later round with the same
point (by its meaning, not its words) and the same evidence is a repeat ("The record of a round" in `REVIEW-LOOP.md`).
It gets no new check. One with new evidence is checked again: the text it points at changed, it names a new case, or
the issue now asks for the change. If you cannot tell, check it again.

**Spec review page.** Run this step just before each push of the ticket branch, after the last other
commit: `workflow-manual` Step 8 and step 7 of `PR-REVIEW-LOOP.md` do. `<folder>` is the ticket's own
planning folder, the one in the issue's `Spec:` or `Bug notes:` line, without the `/` at its end. With
no such line, do nothing. Untracked files that are not the ticket's stop nothing here: leave the ones that
are there before the call out of each look at the changes below, name them to `workflow-commit` as left
out, and name them in the report. A file in `<folder>` always counts as the ticket's, because the page can
hold its text. When you cannot tell whose file it is, stop and report it.

The page is `<folder>/review.md`. A folder can still hold the old form, `<folder>/review.html`. When it has the
skill's marker, step 2 removes it with the commit of the new page. One with no marker was written by hand: leave it.
The page is Markdown itself, but it is no source: it never counts as a changed Markdown file of the folder.

If only these two paths have changes that are not committed, a page step was maybe cut off. First look for the skill's
marker (Step 1 of `spec-review-page`) in each of the two that has a change, or in its copy in HEAD when the file is
deleted. When one has no marker, stop and report it. Then run
`node .claude/skills/workflow-common/review-rounds.mjs current <folder> --disk`, which looks at `review.md` only.
Exit 0: the page on the disk is current. Commit it with step 2 below, with no new build. Exit 2: stop and report.
Exit 1: a page step was cut off. Copy each changed file that exists to the scratchpad and name the copies in the
report. Then put the page back as point 2 of "A failed page build" in `RECOVERY.md` says, with the
current HEAD, and go on.

Run `git fetch origin`, then `node .claude/skills/workflow-common/review-rounds.mjs current <folder>`. Exit 0: the
step has nothing to do. That is so when no commit of the branch changed a Markdown file in the folder, for a page
with no marker of the skill (it was written by hand), and for a page whose snapshot is not older than the last
change of that Markdown. `review-rounds.md` never counts as such a change. Exit 1: it prints what is missing. When
`git fetch` fails, or for exit 2, stop and report. After exit 1, take the first case that fits:

- **An upstream port whose `assessment.md` verdict is now `invalid`** has no page. `git rm` each of
  `<folder>/review.md` and `<folder>/review.html` that has the skill's marker, and commit with `workflow-commit`, the
  description `Remove the spec review page` and the removed paths as the file list.
- **No page:** build the first page with steps 1 and 2 below.
- **Any other page:** refresh it with steps 1 and 2 below.

1. Run `spec-review-page` on the folder in a subagent: an Agent call with `model: sonnet`
   ("Subagents").
   - Before the call, note `git rev-parse HEAD` and `git branch --show-current`. Below, "status"
     is `git status --porcelain --untracked-files=all`. Status must print nothing now, and
     `git check-ignore -q -- <folder>/review.md` must exit with 1 (not ignored). If not, stop and
     report it. Delete `<scratchpad>/content.md` if it exists.
   - The prompt gives the checkout's absolute path, the folder's path relative to it, and the session's
     scratchpad for the skill's `content.md`. It says: run every command from the checkout, and
     build the page with the `spec-review-page` skill (`.claude/skills/spec-review-page/SKILL.md`). Do
     not stage or commit. Report the build's exit code and its last line. Where the
     skill says to ask, stop and report the question.
   - The prompt also names the previous page: the last pushed one,
     `git show origin/<branch>:<folder>/review.md`, or `review.html` there when it has no `review.md`. It says
     that there is no previous page when neither one exists, when the folder has no page now, or when git does not find its snapshot
     (without `-wip`).
   - Wait for the report. Check each report in this order:
     - If HEAD or the branch changed, or status lists any file but `<folder>/review.md`, do not
       retry. Stop and report what changed, so that the owner decides what happens to it.
     - If the report holds a question from the skill, ask the owner that question. Send the answer
       to the subagent with `SendMessage`, and wait for its next report. An answer that stops the
       build makes it a failed build.
     - Otherwise the build passed only when the report gives exit code 0 and the last line
       `wrote <folder>/review.md`, status lists that path, the file exists, and `git diff --cached --quiet`
       succeeds (nothing is staged).
   - Any other result is a failed build: read "A failed page build" in `RECOVERY.md`.
2. Commit the page on its own: `workflow-commit` with the description `Refresh the spec review page`
   and as the file list each of the two paths that status lists. When the folder has a `review.html` with the
   skill's marker, `git rm -q` it first. This rule is the request to commit that
   `spec-review-page` Step 5 waits for.

## Blind plan

Before Claude's plan is shown, each local reviewer writes its own plan from the task alone. They do
not see Claude's plan. Run it once per ticket, in every planning mode.

1. Write `<scratchpad>/blind-plan-<n>.md` with the file tool (before the issue exists, with a short
   kebab-case name for the task in place of `<n>`). Put in it this request, then the issue title and
   body from `gh issue view <n>`, without the folder line, checked first as "Each read of GitHub text"
   in `EXPORT.md` says (in Step 1: the task description):

   > Plan the change that the text below asks for, in the repo in the current directory. Read the
   > code and docs you need, but do not change any file. Give a short plan, as a list: the root cause
   > (only for a bug); the files to change, and what changes in each; the approach, and any simpler
   > option you see; the tests or checks that prove it.

   Put nothing from Claude's plan or reasoning in it. Never paste a session transcript or a memory
   file. Check the prompt file before the call ("Sensitive text" in `EXPORT.md`). An issue that
   already has a `## Plan comparison` was planned before: do not run the blind plan again.
2. Start each ready local reviewer with the blind plan call of its file, as "Background calls" in
   `REVIEW-LOOP.md` says, then plan while they run. Until every call has ended, write nothing in the
   checkout that shows Claude's plan: in the Spec Kit modes, read the code, and start the skill that
   writes the planning folder only after the calls end. (A plan-mode plan lives outside the
   checkout.) Plan with the ready reviewers, or skip this step when none is ready. A blind-plan call
   that fails twice only leaves out that reviewer's plan. Say in the comparison which plan is missing
   and why.
3. When the plans are done, write a short comparison: where they agree, where they differ and why,
   and what Claude took from them. Claude's plan with those changes (the merged plan) is the plan
   for the review loop. Ask about a difference that needs the owner's decision as for an unclear
   finding. Name each refactor that the change needs, with the callers that change or are new, and the reason: in
   the planning folder, or in the comparison of a plan-mode ticket (with no comparison, add the section for it). Do
   the same for one that the plan review adds.
4. The comparison goes in the issue body as a `## Plan comparison` section. In Step 1 it is part of
   the ticket draft, and `workflow-ticket` puts the folder line after it. For an issue that exists,
   edit the body as for the folder line ("Planning mode"), with its checks, but put the section above
   the folder line, so the folder line stays last. `workflow-pr` copies the section into the PR body.

## Release

The release run and the publishing of a release are in `RELEASE.md`; the release run records are in
`RELEASE-RECORD.md`.

### Is this ticket a release?

Decide in Step 4, from the files the ticket changes:

| The PR changes | Release? |
| --- | --- |
| Anything under `plugins/copilot/`, or `.claude-plugin/marketplace.json` | Yes. Claude Code updates an installed plugin by its version. |
| Only files outside those: `docs/`, `tests/`, `.github/`, `.specify/`, `.claude/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.*.json`, `README.md`, `CLAUDE.md`, `UPSTREAM.md`, `NOTICE`, `.gitignore`, `.gitattributes` | No. These are not part of the installed plugin. |

For a release, pick the level by what users see (SemVer, as the constitution says):

| Level | When |
| --- | --- |
| Patch `X.Y.Z+1` | A fix, or a change users do not notice in commands, flags or output |
| Minor `X.Y+1.0` | A new command, flag or behaviour that breaks nothing |
| Major `X+1.0.0` | A command, flag or output shape removed or changed in a way that breaks use |

Then, in the same PR: run `npm run bump-version -- X.Y.Z`, add the `CHANGELOG.md` entry ("Publishing"
in `RELEASE.md`), and say the level and the reason in the PR body. These files do not count toward the
3-file limit. Each user-facing ticket is its own release; do not batch.

## PR body

```markdown
## Problem
What was wrong, with evidence (error text, issue link, failing case).

## Change
What changed and why. Name any change to a contract, schema, CLI flag or infrastructure. With bug triage: a link
to the bug folder, the result of the Constitution Check, and each deviation in `fix.md`. With the spec flow: what
the implementation changed against the agreed plan.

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

The squash commit on `main` is this body, and the history entry of the ticket points to its sections
(`EXPORT.md`). So the body is the one record of the ticket:

- Keep the headings as they are above. The history export finds a section by its heading.
- Keep facts apart from what is only expected. "The build passed" is not "the owner tried it",
  and "CI covers it" is not "it ran". A check that did not run goes under "Not checked:".
- **Review rounds** holds each rejected finding of both loops, with its reviewer and its reason. A
  rewrite of the body reads all three sources of the findings and drops none:
  `collect-rejected.mjs` (the round commits of `workflow-manual` Step 7; "Code review round" in
  `REVIEW-LOOP.md` says what its exit codes mean), the bodies of the PR review loop commits on the
  branch (`git log origin/main..HEAD`; with a planning folder,
  `review-rounds.md` has them too), and the present PR body (the only place for the findings of a
  PR review round that only rejects).
- A ticket whose issue has no `## Plan comparison` still gets the section, with only the line about
  dropped options.
- **A closing record** for each online review that ended the PR review loop with nothing left:
  `### <name> closing review (<date>, head <short sha>): <verdict item>`, under **Review rounds**. The whole record
  of a round of the online reviewers that changed nothing goes there too. Each later rewrite of the body keeps both,
  also in an export PR.
- Leave out **Review rounds** until there is something to report.
- A new PR for a branch that has closed or merged PRs has one line `Replaces #<old PR>` for each of them in
  **State**. Each rewrite keeps these lines: the PR review loop reads the PRs that they name.
- Do not add a "Generated with Claude Code" footer.
- Each push to an open PR rewrites the body so it describes the branch as it is now. Never add a
  change log to it.
- **Edit only an open PR.** Just before each `gh pr edit` of a ticket PR's title or body, read
  `gh pr view <number> --json state,baseRefName`. If the read fails twice, stop and report. If it does not
  show `OPEN` and `main`, do not edit the PR: `workflow-pr` does its lookup ("Create or update") again, and
  any other step stops and reports the PR with its state.
- **Check for sensitive text and skip words** before each `gh pr create` and each `gh pr edit` of a
  title or body, also the direct edits in "PR review loop". Run both checks of "Sensitive text" in
  `EXPORT.md` on the title and the body file, with `scan --merge-message`.
