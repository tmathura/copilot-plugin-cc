# Architecture

How the plugin is built. Paths are relative to `plugins/copilot/`. The Copilot flags and folders are
in [configuration.md](configuration.md). The job states, files and cancel are in
[operations.md](operations.md).

## Overview

Claude Code reads the plugin's commands, agent, skills and hooks. The commands and the agent run one
Node script, the companion. The hooks run their own scripts: the session hook works on the job state
directly, the review gate hook starts the companion, and the typed text hook only checks text. The
companion keeps the job state and calls Copilot through one adapter module. The adapter starts one
`copilot` process for each run.

```mermaid
flowchart LR
  subgraph Claude Code
    CMD["commands/*.md"]
    AGENT["agents/copilot-rescue.md"]
    HOOKS["hooks/hooks.json"]
  end
  CMD --> COMP["scripts/copilot-companion.mjs"]
  AGENT --> COMP
  HOOKS --> LIFE["scripts/session-lifecycle-hook.mjs"]
  HOOKS --> GATE["scripts/stop-review-gate-hook.mjs"]
  HOOKS --> TYPED["scripts/typed-text-hook.mjs"]
  GATE --> COMP
  COMP --> ADAPTER["lib/copilot.mjs"]
  COMP --> STATE["lib/state.mjs"]
  LIFE --> STATE
  ADAPTER --> PM["lib/prompt-mode.mjs"]
  PM --> COPILOT(["copilot --output-format json"])
```

## Modules

| File | What it does |
| --- | --- |
| `scripts/copilot-companion.mjs` | The entry point for every command: `setup`, `review`, `adversarial-review`, `task`, `task-worker`, `task-resume-candidate`, `status`, `result` and `cancel`. It creates the job records, collects the review context and renders the output. |
| `scripts/lib/copilot.mjs` | The adapter. It is the only module that builds Copilot arguments and environments, and that decides permissions. It checks the version and the login, runs reviews and tasks, and turns Copilot's JSON events into a result. |
| `scripts/lib/prompt-mode.mjs` | The transport helper. It starts one `copilot` process without a shell, writes the prompt to stdin and reads one JSON event per line. Only the adapter imports it. |
| `scripts/lib/prompt-mode-protocol.d.ts` | Types for Copilot's JSON events, written by hand. `npm run build` checks them. |
| `scripts/lib/process.mjs` | Runs commands without a shell, finds the Windows `.cmd` launchers (`resolveLauncher`) and stops process trees (`terminateProcessTree`). Makes and checks the marks that tell whether a stored pid still belongs to its process. |
| `scripts/lib/git.mjs` | Finds the review target and collects the diff with safe `git` options. Writes the patch files for a large review. |
| `scripts/lib/state.mjs` | Job state and job files. Changes to `state.json` hold a lock. The state and the job files are each replaced through a temp file and a rename, so a reader never sees half a file. |
| `scripts/lib/tracked-jobs.mjs` | Runs a job: marks it `running`, writes progress to its log and saves the final status. |
| `scripts/lib/job-control.mjs` | Finds the jobs for `status`, `result` and `cancel`. |
| `scripts/lib/render.mjs` | Turns setup reports, reviews, task results and job lists into Markdown. |
| `scripts/lib/args.mjs`, `prompts.mjs`, `fs.mjs`, `workspace.mjs` | Argument parsing, prompt templates, file helpers and the workspace folder. |
| `scripts/session-lifecycle-hook.mjs` | `SessionStart` exports the Claude session id and the plugin data folder (`COPILOT_COMPANION_PLUGIN_DATA`) for the commands. `SessionEnd` starts the same script again as a detached process, the cleanup, and does not wait for it. The cleanup cancels the session's jobs and removes them, except a job whose processes could not be stopped, which stays for `/copilot:cancel` ([End of a Claude session](operations.md#end-of-a-claude-session)). |
| `scripts/stop-review-gate-hook.mjs` | The `Stop` hook. When the review gate is on, it runs a read-only Copilot review of the last turn and can block the stop. |
| `scripts/typed-text-hook.mjs` | The `UserPromptExpansion` hook. It refuses typed text that would end a command's shell text early. |
| `prompts/*.md` | Prompt templates for the review, the adversarial review and the review gate. |
| `schemas/review-output.schema.json` | The answer format of the adversarial review. |

## One Copilot run

Every review, task and login check is one run. The adapter builds the arguments and the environment
from a permission profile, and the transport helper starts the process.

```mermaid
sequenceDiagram
  participant C as Companion
  participant A as Adapter (copilot.mjs)
  participant T as Transport (prompt-mode.mjs)
  participant P as copilot process
  C->>A: runPromptModeReview or runPromptModeTurn
  A->>A: buildCopilotArgs and buildCopilotEnv (read-only or write profile)
  A->>T: start(command, args, env, prompt)
  T->>P: spawn without a shell (its own process group on macOS and Linux)
  T->>P: prompt on stdin, then close stdin
  loop one JSON event per line
    P-->>T: event
    T-->>A: event
    A->>A: record answer, reasoning and tools; report progress
    A->>A: stop the run if a read-only run starts a tool that is not allowed
  end
  P-->>T: result event
  T->>P: stop the process tree if it is still alive after a short wait
  T-->>A: exit code, signal, stderr
  A-->>C: status, answer, session id, touched files
```

- The `result` event decides the outcome. A run without one fails, and its error names the process
  exit code or signal.
- A line that is not JSON stops the run. The error quotes the line.
- The plugin runs `copilot` once for each job, with the prompt on stdin and `--output-format json`. Codex
  runs a long-lived app server. Copilot's other interface, ACP, runs the repository's own hooks, so it is
  not safe for reviews.
- Copilot publishes no schema for its JSON output, so the types in `scripts/lib/prompt-mode-protocol.d.ts`
  are written by hand. Codex generates its types with `codex app-server generate-ts`, so `npm run build` has
  no `prebuild` step here.
- The plugin splits Copilot's JSON output into events only at a line feed, and drops a carriage return
  before it. Codex reads its app server with `readline`, which also ends a line at a lone carriage return
  and at the line and paragraph separators (U+2028, U+2029). JSON allows both separators inside a string, so
  a run whose output held one failed.
- There is no shared broker process (upstream `app-server-broker.mjs`, `broker-endpoint.mjs` and
  `broker-lifecycle.mjs`). Each `copilot` run stands alone, so there is nothing to share.
- A task's Copilot session name, made from the start of its prompt, has a space in place of each double
  quote and ASCII control character. Copilot CLI refuses a name that holds one, so the task would fail
  before it starts. Codex takes any name. The prompt itself is unchanged.

## Starting and stopping programs

- The plugin never starts a command through a shell, on any system. On Windows it starts `npm` and `copilot`
  from their npm `.cmd` files by running the script inside with `node`. Codex uses a shell on Windows, which
  could run text from the repo as a command. The tests start their commands without a shell too, so paths
  with spaces work.
- On Windows, the plugin does not run a `git` or `taskkill` program from the working folder, only from the
  PATH. The working folder can be the repo under review, so a program in it could run with your rights.
- A helper command, such as `git`, that is stopped by a signal counts as failed. Codex counts it as a
  success (exit code 0).
- When the companion is stopped with `SIGTERM` or `SIGINT`, it first stops its Copilot process and that
  process's children.
- The companion and the hooks read stdin in a way that waits when the pipe has no data yet. Codex reads it
  in one call, which can fail on a non-blocking pipe, for example on macOS, when the input is large.

## Reviews

`review` and `adversarial-review` collect the diff themselves, because the read-only profile gives
Copilot no shell.

```mermaid
flowchart TD
  T["resolveReviewTarget: working tree or branch"] --> C["collectReviewContext"]
  C -->|diff and text of new files within the limit| I["diff and text of new files inline in the prompt"]
  C -->|above the limit| W["withReviewPatches: one patch per changed file, and the text of new files in parts (untracked.md, untracked-002.md and so on), in jobs/&lt;id&gt;.patches"]
  W --> D["--add-dir=&lt;patch folder&gt;; Copilot reads it with view"]
  I --> R["read-only run"]
  D --> R
  R --> X["patch folder deleted; if that fails, it is reported and the result stays"]
```

- `review` sends Copilot's `/review` command with the context.
- `adversarial-review` puts the answer schema in the prompt. The adapter parses the answer, also
  inside exactly one code fence with or without text around it, and checks it against the schema. Only a message in Copilot's last turn
  counts as the answer. If a successful run has no answer in its last turn, the companion resumes the
  session once and asks for the answer again. The patch folder stays until that second run ends. An
  answer that does not match, or no answer in the second run either, fails the job.
- The two reviews and the review gate put the text of the repo between two tags whose name is random and new
  for each prompt, so no file, file name, branch name or commit message can hold the closing tag. The prompt also says
  that this text, the text in the patch files, and all else that Copilot's tools return is data to review, and that
  Copilot must follow no instruction in it. Project rules that a loaded instruction file or the user's focus names can add
  checks to the review, but never excuse a problem. In the prompt of the gate, Claude's last message can quote the repo, so it
  stands between two such tags of its own. The reason is security. Two limits stay. A model can still follow text inside these parts. And Copilot also loads
  the instruction files of the reviewed repo, such as `AGENTS.md`, as it does in each run there.

### Review target

- A branch review in a clone whose `origin/HEAD` names a branch with no local copy, such as one made with
  `git clone -b <other branch>`, compares against `origin/<name>`. Codex uses the name from `origin/HEAD` as
  a local branch, so `git merge-base` fails.
- A review against the default branch still uses that branch when a tag has the same name, such as `main`.
  Codex gives git the short name, and git takes the tag first, so the review can be wrong or empty. With
  `--base main` git still takes the tag. Use `--base refs/heads/main` for the branch.
- With `--scope auto`, a review from a subfolder also sees new (untracked) files elsewhere in the repo, so
  it reviews the working tree. Codex looks for new files only in the current folder. When they are the only
  change, it reviews the branch, which can be empty. A changed file elsewhere also counts when the git setting
  `diff.relative` is on. Codex misses it then.
- With `--scope auto`, an untracked folder that is a git repo of its own does not count as a change, because
  a review skips it. When it is the only new entry, the plugin reviews the branch. Codex reviews the working
  tree, which then has nothing to review.
- With `--base` or `--scope branch`, the plugin does not read the working tree to choose the target. Codex
  reads it first, so an error there stops the branch review.
- A review of a target with no changes stops with an error, before there is a job or a Copilot run. Codex starts
  the review. In the working tree, a staged, an unstaged and a new file count as a change, also a new file that
  the review skips, such as a binary file. A new folder that is a git repo of its own does not count. On a
  branch, a file that differs between the merge base and `HEAD` counts.
- The review gate has no such check. It also reviews Claude's last message, so it runs in a repo with no changes too.

### What a review reads

- Before a review, the plugin runs `git` so that it does not write `.git/index` and does not start
  a `core.fsmonitor` hook or a `textconv` program from the repo's git config. It also does not start
  a program that checks commit signatures, such as `gpg.program`, when `log.showSignature` is on, or
  a diff program from the git config of a changed submodule. A review must leave the repo as it was,
  and nothing controls these programs once git starts them. Clean filters, such as Git LFS, still
  run, as in any `git diff`, also the ones from the config of a changed submodule.
- A review does not fetch an object that the repo lacks, as a partial clone can
  (`git clone --filter=blob:none`). The fetch can start a program from the repo's git config, such as
  `core.sshCommand`. A review that needs such an object stops with an error, and the review gate blocks
  with it. Use a full clone then, or turn the gate off with `/copilot:setup --disable-review-gate`. If
  you trust the repo and its git config, you can also run `git fetch --refetch --no-filter origin` in it
  yourself, with the name of the remote that you cloned from. It gets all objects of the branches that a
  plain `git fetch` gets there. For another branch, such as in a single-branch clone, run it once more with
  the name of that branch at the end. The command can start a program that the config names, so the error
  does not offer it to Claude. When only a submodule lacks its commits, the review says
  `commits not present` and goes on. With Codex, git fetches the object. The reason is security.
- A review shows the commits of a changed submodule, with their subjects, and not the file changes in
  it. For the file changes, git starts a second diff in the submodule, and that one can start a program
  from the submodule's own git config. To review them, start the review in the submodule's folder: with
  `--base <old commit>` for its new commits (check out the new commit there first), without it for
  changes that are not committed. Codex shows the file changes. The reason is security.
- The review commands tell Claude to estimate the size of a review with git options that start no such
  program and fetch no object. Git before 2.45 refuses the option `--no-lazy-fetch`, so the size then
  counts as unclear. Git 2.45.0 can still fetch a missing object in that estimate. The review itself is
  not affected by either.
- A review does not list a file whose only change is a new timestamp. The plugin does not let `git` refresh
  the index, so it compares the content instead.
- A review reads no untracked file whose real path is outside the repo or in a `.git` folder: not the target
  of an untracked symlink, and not a file behind a folder link or, on Windows, a directory junction. The
  link can point outside the repo, for example at a key file, or at `.git/config`, which can hold a token.
  Codex puts the target's text in the prompt.
- An untracked folder link or junction is shown once, as skipped, with no name or text of the files behind
  it, also when it points at a git-ignored folder in the repo. Git for Windows lists the files behind a
  junction; the review drops them, and their Git Status lines too. A tracked file reached through a junction
  keeps its name and diff. Codex shows the names and reads the files that git lists. Two limits stay: git
  still walks into a junction, so a junction to a big folder can make a review slow; and Copilot's own
  `view` tool can open a file through a folder link or junction in the repo (seen on Windows with a
  junction). The plugin cannot stop that, except for a link into `.git`, which Copilot now refuses (also
  seen on Windows with a junction).
- A review reads an untracked file whose name has non-ASCII letters, a tab or a newline. It shows a
  non-ASCII name as it is (`core.quotePath=false`) in the status, the file lists and the patches. Codex
  shows git's quoted form, such as `"caf\303\251.js"`, and skips such an untracked file as unreadable. A
  file name can also hold hidden Unicode characters, such as a right-to-left override (U+202E) or a
  zero-width space. The review shows them as they are and does not escape them. This risk is accepted:
  Copilot reads each character, not the text as a terminal shows it.
- The Git Status section of a review shows each line as `git status --short` prints it, and no section loses
  the white space at the end of its last line. Codex removes the leading space of the first status line, so
  an unstaged change there looks staged, and cuts white space from the end of a file name.
- A review shows the text of a new (untracked) text file of at most 24 KB with the white space and empty
  lines at its end. When the file has no final new line, the line `\ No newline at end of file` follows its
  text. The first line of the diff stat keeps its leading space. Codex removes all of these, so a review
  cannot see such defects.
- The lines of backticks around the text of a new (untracked) file are longer than any run of backticks in
  that text. Codex always uses three, so a code block in the file ends the block early, and the rest looks
  like text of the review or like another file.
- A review runs `git` with no colour, also when your git config has `color.ui=always` or
  `color.diff=always`. With Codex, the colour codes are then in the review text. Here they would also stop
  the split of a large diff into one file per changed file.

### Large changes

- A review puts the whole diff and the text of new (untracked) files in the prompt when both are at most 256
  KB together, whatever the number of changed files. For a new file above the size limit in
  [What a review reads](#what-a-review-reads), the review gets a note with its size in place of its text, here
  and in the patch folder below. With the patch folder, Copilot may open that file itself. Codex counts only
  the diff, not the text of new files. It puts the diff in the prompt only up to 2 files and runs
  read-only `git` commands itself above that. Copilot's reviews have no shell, and its `view` tool cuts each
  read of a large file at about 40 KB, so a review of one large patch file depended on Copilot asking again after each cut. Copilot CLI 1.0.129 also
  refuses to open a file of more than about 20 KB when the read names no line range.
- When the diff and the text of new files are above 256 KB together, the plugin writes the exact patches to
  a folder in its own job storage, one file per changed file (split at each file, submodule or merge
  conflict header), lists each file in the prompt with its line count and the change it holds, lets Copilot
  read that folder (`--add-dir`), and deletes the folder after the review. The text of the new files is
  there in parts of at most 20 KB, `untracked.md`, `untracked-002.md` and so on, so that Copilot can read
  each part in one step. The text of one new file is never divided, so a file with more text than that has a
  larger part of its own. The prompt only names the new files.
  [Logs and state](operations.md#logs-and-state) says what happens to the folder after a cancel or a failed
  delete.

### The answer

- `/copilot:review` sends Copilot's `/review` command with the diff in the prompt. Codex uses its built-in
  reviewer, which collects the diff itself. Copilot's `/review` collects the diff with `git` in a shell, and
  reviews have no shell.
- When `/copilot:review` fails, its report first says so and gives the reason. The text that Copilot sent before
  comes after that, in a code block under `Raw final message:`, because it can be only a part of the review. The
  summary of the job is `Review failed:` and the first line of the reason. When Copilot cannot be stopped, it is
  that error alone. Codex shows the text as the review.
- Copilot has no setting for an output schema. So `/copilot:adversarial-review` puts the schema in the
  prompt, also accepts the JSON inside exactly one code fence, also with text before or after it, and checks
  the answer against the schema. An answer that does not match fails the job and keeps Copilot's text. Codex
  makes its answer match the schema itself. The prompt asks for the JSON as plain text in the final message,
  and says not to call a tool for it, because Copilot sometimes called a tool named `json` and the read-only
  run stopped. Only the answer in Copilot's last turn counts. If that turn has no answer, the review asks
  once more in the same session, and the output says so. If the second try has no answer either, the review
  fails with a clear error. It never shows an earlier message as the result. Upstream's prompt says "Return
  only valid JSON matching the provided schema".

## Tasks and background jobs

`/copilot:rescue` goes through the `copilot-rescue` subagent to the companion's `task` command.

```mermaid
sequenceDiagram
  participant S as copilot-rescue subagent
  participant C as Companion (task)
  participant St as State
  participant W as Worker (task-worker)
  participant P as copilot
  S->>C: task --background [--write] prompt
  C->>St: write the job as queued, with its request
  C->>W: start a detached worker (node, no shell)
  C-->>S: "started in the background as task-..."
  W->>St: claim the job if it is still queued (running, worker pid)
  W->>St: start Copilot inside the locked update, save its pid
  W->>P: one run (write or read-only profile)
  P-->>W: result
  W->>St: completed or failed, unless the job was cancelled
```

- A job that was cancelled, or whose Claude session has ended, is never claimed and never started.
- `--resume` continues the newest finished task of the same mode, with `--resume=<session id>`.
- `cancel` marks the job `cancelled` in one locked update, then stops the worker and the Copilot
  process: at the same time on macOS and Linux, the worker first on Windows. See [operations.md](operations.md#cancel).
- `/copilot:rescue` has no `spark` model name. Copilot has no such model. So the plugin has no table of
  short model names (upstream `MODEL_ALIASES`), because the table would be empty.
- The argument hints and the usage text name every option that you can use, such as `--model` for a review.
  The hint of `/copilot:rescue` leaves out the options that its subagent sets or does not know. Codex leaves
  out more options.
- `/copilot:rescue --resume` finds the last task in the plugin's own job records. Codex asks its app server
  for its list of threads. Copilot has no such list. So the plugin has no `findLatestTaskThread`: without a
  Claude session, it would only read the same job records a second time.
- A background task's record is written before its worker starts. Codex starts the worker first, and a
  worker that finds no record leaves the job queued forever. If the worker cannot start, or stops with an
  error before its run ends, the job is marked failed. When the launch fails before the job is in the list,
  for example because its Claude session has closed, the plugin removes the job file and the log that it
  made. A file that cannot be deleted then stays. Codex leaves both files, and the job file holds the text of the
  request.
- The rescue skill rule that defaults to `--write` repeats the exceptions for review, diagnosis and research
  without edits, and the prompt recipes run diagnosis without edits read-only. The Codex skill lists the
  exceptions in one rule but not in the other, and its recipes run diagnosis in write mode.
- When the rescue subagent's `task` call fails, it returns the command's output as it is. So a missing or
  too old Copilot shows the error and `/copilot:setup` as the next step, and a foreground run that fails at
  once, for example without a login, shows Copilot's error. The Codex subagent returns nothing, so the user
  gets an empty answer, and its rescue command has a `/codex:setup` rule that its helper can never trigger.

## Command text

- A long option written as `--name=value` keeps every `=` in its value, so `--base=refs/x=y` gives
  `refs/x=y`. Codex cuts the value at the second `=` without an error.
- The plugin keeps the backslashes, quotes and line breaks in the focus text of
  `/copilot:adversarial-review` and in the request of `/copilot:rescue`. Options count only at the start,
  before the text. The first word that is not an option of the command starts the text, so options after it
  are text too: a `--base` after the focus text does not choose the base. In an option value, a backslash
  stays before a letter, a digit, `_`, `.` or `-`, and at the end of the text. Codex splits the whole text
  like a shell, which removes backslashes and quotes, and reads options anywhere in it.
- The commands give the text that you type to the plugin on stdin, in a bash heredoc in which bash expands
  nothing. The rescue subagent gives its request in the same way, and typed option values go in single
  quotes. So a `$(...)`, a backtick or a `$VAR` in your text is only text. Codex puts the text on the
  shell's command line, where bash can run a part of it. A hook refuses text that would end the heredoc
  early: a line that is only `COPILOT_ARGUMENTS`, or `COPILOT_REQUEST` for `/copilot:rescue`. For
  `/copilot:status`, `/copilot:result` and `/copilot:cancel` it also refuses three backticks in a row. One
  limit stays: when the hook does not run, only Claude Code's own permission check is left to stop such
  text. This is so when hooks are turned off, when your Claude Code version does not have the
  `UserPromptExpansion` event, when the hook hits its time limit, or when Claude calls the command itself.
  On Windows, all the commands need Git Bash for this.

## Hooks

```mermaid
sequenceDiagram
  participant CC as Claude Code
  participant L as session-lifecycle-hook
  participant E as Cleanup (session-lifecycle-hook, detached)
  participant T as typed-text-hook
  participant G as stop-review-gate-hook
  participant C as Companion (task, read-only)
  CC->>L: SessionStart
  L-->>CC: export COPILOT_COMPANION_SESSION_ID and COPILOT_COMPANION_PLUGIN_DATA
  CC->>T: UserPromptExpansion (command name and typed text)
  T-->>CC: let the command run, or refuse it with the reason
  CC->>G: Stop (last assistant message)
  alt gate off
    G-->>CC: let Claude stop (note about running jobs)
  else gate on
    G->>C: prompt on stdin, working-tree context or patch folder
    C-->>G: first line ALLOW: or BLOCK:
    G-->>CC: let Claude stop, or block with the reason
  end
  CC->>L: SessionEnd
  L->>E: start, with the folder, the session id, the time of the end and the repository folder
  L-->>CC: exit, with no wait for the cleanup
  E->>E: close the session, cancel and stop its jobs, remove its finished and stopped jobs
```

- The command files give the typed text to the companion on stdin (`--args-stdin`), in a bash heredoc
  with a quoted end word, so bash expands nothing in it. The subagent gives the request to `task` in the
  same way. The typed text hook refuses text that would end the heredoc or the shell block early, and
  text that it cannot check ([Command text](#command-text)).
- The gate's run has a time limit ([Review gate](operations.md#review-gate)).
- There is no `/copilot:transfer`. Copilot cannot import a Claude Code session. So the session start hook
  exports no transcript path. Codex's hook exports one.
- Claude Code runs the session start hook again after a resume, a `/clear` and a summary. Each time, the hook
  replaces its own older exports in the env file and leaves the rest of the file as it is. Codex's hook adds its
  exports again.
- The review gate puts the working-tree diff and the text of new files in its prompt, because Copilot's
  reviews have no shell to run `git`. Above the limit of a review it writes them to a patch folder in the
  same way ([Large changes](#large-changes)), and tries to delete it when the hook ends
  ([Review gate](operations.md#review-gate)). Codex runs `git` itself.
- The review gate sends its prompt to the companion on stdin. Claude's last message can be longer than the
  Windows command-line limit. Codex passes the prompt as an argument.
- When the review gate is on and its review cannot run, for example because `git` fails, the gate blocks the
  stop and says why. Codex's hook fails with an error that Claude Code does not treat as a block, so the
  stop goes through unreviewed. A Copilot that setup would not accept (missing, an unsupported version, or a
  version check that fails) still gives only a note, as an unavailable Codex does.
- When `git` fails, the plugin uses the nearest folder above that holds `.git` as the workspace, not the
  current folder. So the hooks still find the plugin's state for that repository when Claude works in a
  subfolder. Codex uses the current folder.
- When the review gate cannot read the plugin's job state, it says so and lets Claude stop, because
  whether the gate is on is unknown. Codex treats an unreadable state as "gate off" and says nothing.

## Job state

The states and the transitions are in [operations.md](operations.md#job-states). Every change goes
through `updateState`, which holds `state.json.lock` for the whole read, change and write. Pruning
never removes a queued or running job.
