# Copilot plugin for Claude Code

Use the GitHub Copilot CLI from Claude Code to review code or to hand off coding tasks.

This plugin is a port of OpenAI's [codex-plugin-cc](https://github.com/openai/codex-plugin-cc). It
keeps the same commands and layout, and calls the Copilot CLI instead of Codex.

## What you get

- `/copilot:review` for a normal read-only Copilot review.
- `/copilot:adversarial-review` for a review that you can steer, and that questions the design.
- `/copilot:rescue`, `/copilot:status`, `/copilot:result` and `/copilot:cancel` to hand work to
  Copilot and to look after background jobs.
- `/copilot:setup` to check the Copilot CLI and to turn the optional review gate on or off.
- The `copilot:copilot-rescue` subagent, so Claude can hand work to Copilot by itself.

## Requirements

- Claude Code. On Windows, also Git Bash, because the commands use it.
- A GitHub Copilot plan that includes the Copilot CLI, or your own model provider (BYOK, see the
  FAQ). Each run counts toward your Copilot usage, or toward your provider's usage with BYOK, which
  needs no GitHub login.
- Node.js 22 or later. The Copilot CLI needs it.
- The GitHub Copilot CLI 1.0.93 or later, logged in or set up for your own provider. See
  [docs/configuration.md](docs/configuration.md).

## Install

Add the marketplace and install the plugin:

```bash
claude plugin marketplace add tmathura/copilot-plugin-cc
claude plugin install copilot@tmathura-copilot
```

Inside Claude Code you can use `/plugin marketplace add tmathura/copilot-plugin-cc` and
`/plugin install copilot@tmathura-copilot` instead, then `/reload-plugins`. Then start a new
session before you run any `/copilot:*` command: the plugin's session start hook tells the commands
where the plugin keeps its state, and it runs only when a session starts.

Then run:

```bash
/copilot:setup
```

`/copilot:setup` tells you whether Copilot is ready. If Copilot is missing and npm is available, it
offers to install it. To install it yourself:

```bash
npm install -g @github/copilot
```

If Copilot is installed but not logged in, run:

```bash
!copilot login
```

After install, you see the commands below, and the `copilot:copilot-rescue` subagent in `/agents`.

A simple first run:

```bash
/copilot:review --background
/copilot:status
/copilot:result
```

`/copilot:status` returns at once. Run `/copilot:result` when the status shows the job finished.

## Usage

Each command except `/copilot:rescue` also takes `--json`, which gives the result as JSON, and
`--cwd <folder>` (or `-C <folder>`), which works on that folder and not on the current one.
A job belongs to the folder that its command worked on, so `/copilot:status`, `/copilot:result` and
`/copilot:cancel` need the same `--cwd` for it.

### `/copilot:review`

Runs a normal Copilot review of your current work. It reviews your uncommitted changes, or your
branch against a base branch such as `main`.

| Flag | What it does |
| --- | --- |
| `--base <ref>` | Review the branch against `<ref>`. |
| `--scope auto\|working-tree\|branch` | Choose the target. `auto` (the default) reviews the working tree when it has changes, and the branch otherwise. An untracked folder that is a git repo of its own does not count as a change. |
| `--wait` | Run in the foreground. |
| `--background` | Run as a Claude background task. Without `--wait` or `--background`, Claude estimates the size and asks. |
| `--model <model>`, `-m <model>` | A model name that your Copilot CLI accepts. Without it, Copilot uses its default. |

It takes no focus text. Use `/copilot:adversarial-review` to steer the review.

```bash
/copilot:review
/copilot:review --base main
/copilot:review --background
```

The review is read-only. It does not change files. A review of many files can take a while, so run
it in the background and check it with `/copilot:status`.

### `/copilot:adversarial-review`

Runs a review that questions the chosen approach: its assumptions, trade-offs and failure modes, and
whether a different approach would be safer or simpler. It takes the same flags as
`/copilot:review`, and focus text after the flags.

```bash
/copilot:adversarial-review
/copilot:adversarial-review --base main challenge whether this was the right caching and retry design
/copilot:adversarial-review --background look for race conditions and question the chosen approach
```

The answer has a verdict, findings with file and lines, and next steps. The review is read-only. It
does not fix code.

Sometimes Copilot ends its last turn without an answer. The review then asks once more in the same
session, and the output says so.

### `/copilot:rescue`

Hands a task to Copilot through the `copilot:copilot-rescue` subagent. Use it to investigate a bug,
try a fix, continue an earlier Copilot task, or take a pass with a different model. Put the flags
before the request.

| Flag | What it does |
| --- | --- |
| `--background` | Run the subagent in the background. |
| `--wait` | Run the subagent in the foreground (the default). |
| `--resume` | Continue the latest Copilot task of the same mode from this Claude session. |
| `--fresh` | Start a new task. Without `--resume` or `--fresh`, the command offers to continue the latest task. |
| `--model <model>` | A model name that your Copilot CLI accepts. Without it, Copilot uses its default. |
| `--effort <level>` | Reasoning effort: `none`, `minimal`, `low`, `medium`, `high` or `xhigh`. |

```bash
/copilot:rescue investigate why the tests started failing
/copilot:rescue fix the failing test with the smallest safe patch
/copilot:rescue --resume apply the top fix from the last run
/copilot:rescue --effort medium investigate the flaky integration test
/copilot:rescue --background investigate the regression
```

You can also ask Claude in your own words, for example "Ask Copilot to make the database connection
more resilient."

As in the Codex plugin, the subagent lets Copilot change files (`--write`) unless you ask only for a
review, a diagnosis or research. What a write task may do is in
[docs/configuration.md](docs/configuration.md#permission-profiles).

### `/copilot:status`

Shows the running and recent Copilot jobs of this Claude session.

```bash
/copilot:status
/copilot:status task-abc123
```

`--all` lists every job of the session, not only the newest ones. With a job id, `--wait` waits for the job to finish, up to
`--timeout-ms <ms>` (4 minutes by default). It looks at the job every `--poll-interval-ms <ms>` (2 seconds by default).
With `--timeout-ms 0` it looks once and does not wait.

### `/copilot:result`

Shows the stored output of a finished job. For a `--write` task, it also shows a
`copilot --resume=<session id>` command, so you can continue the session in the Copilot CLI.

```bash
/copilot:result
/copilot:result task-abc123
```

### `/copilot:cancel`

Stops an active background job.

```bash
/copilot:cancel
/copilot:cancel task-abc123
```

### `/copilot:setup`

Checks that the Copilot CLI is installed, is a supported version and is logged in. The login check
sends one small prompt, so it counts as one request toward your Copilot usage. With your own model provider, setup skips
the login check.

It also turns the optional review gate on or off:

```bash
/copilot:setup --enable-review-gate
/copilot:setup --disable-review-gate
```

When the review gate is on, a `Stop` hook runs a read-only Copilot review of Claude's last turn. If
the review finds a problem, the stop is blocked so that Claude can fix it first.

> [!WARNING]
> The review gate can start a long loop between Claude and Copilot, and can use up your Copilot
> usage quickly. Turn it on only when you watch the session.

## Typical flows

Review before you ship:

```bash
/copilot:review
```

Hand a problem to Copilot:

```bash
/copilot:rescue investigate why the build is failing in CI
```

Start something long:

```bash
/copilot:adversarial-review --background
/copilot:rescue --background investigate the flaky test
```

Then check in with `/copilot:status`, and collect the output with `/copilot:result` when the job has
finished:

```bash
/copilot:status
/copilot:result
```

## How it uses Copilot

The plugin starts `copilot --output-format json` once for each run, with the prompt on stdin and
never through a shell. It uses the `copilot` that is installed on your machine.

- Reviews, the review gate and read-only tasks run with only Copilot's read tools, in the plugin's
  own Copilot folder. Your own Copilot settings, hooks and MCP servers do not apply to them.
- `--write` tasks run in your own Copilot folder, with Copilot's sandbox. Your Copilot settings
  apply to them.

[docs/configuration.md](docs/configuration.md) gives the exact flags, the folders and the login
options. [docs/operations.md](docs/operations.md) says how to look after jobs.
[docs/architecture.md](docs/architecture.md) describes the code.

## FAQ

### Do I need a separate Copilot account?

No. The plugin uses the login of your Copilot CLI: `copilot login`, the GitHub CLI login or a token
variable. Run `/copilot:setup` to check it.

### Can I continue a task in the Copilot CLI?

Yes, for a `--write` task. Run the `copilot --resume=<session id>` command that `/copilot:result`
shows. Read-only jobs show only their session id. See
[docs/operations.md](docs/operations.md#resume-a-task).

### Can I use my own model provider?

Yes. Set `COPILOT_PROVIDER_BASE_URL` and the other `COPILOT_PROVIDER_*` variables in the
environment that starts Claude Code. See [docs/configuration.md](docs/configuration.md).

## Differences from the Codex plugin

- There is no `/copilot:transfer`. Copilot cannot import a Claude Code session.
- Reviews are read-only because the Copilot CLI's own controls block writes: only Copilot's read
  tools are available, and the plugin's own Copilot folder is used. Codex uses its read-only sandbox
  mode.
- The plugin needs Node.js 22, not 18.18, because the Copilot CLI needs Node 22.
- The plugin runs `copilot` once for each job, with the prompt on stdin and
  `--output-format json`. Codex runs a long-lived app server. Copilot's other interface, ACP, runs
  the repository's own hooks, so it is not safe for reviews.
- Copilot publishes no schema for its JSON output, so the types in
  `scripts/lib/prompt-mode-protocol.d.ts` are written by hand. Codex generates its types with
  `codex app-server generate-ts`, so `npm run build` has no `prebuild` step here.
- The plugin splits Copilot's JSON output into events only at a line feed, and drops a carriage
  return before it. Codex reads its app server with `readline`, which also ends a line at a lone
  carriage return and at the line and paragraph separators (U+2028, U+2029). JSON allows both
  separators inside a string, so a run whose output held one failed. The reason is correctness.
- Copilot cannot start its own subagents in a run, because its `task` tool is not in any permission
  profile. Codex can, and the plugin reports their progress.
- There is no shared broker process (upstream `app-server-broker.mjs`, `broker-endpoint.mjs` and
  `broker-lifecycle.mjs`). Each `copilot` run stands alone, so there is nothing to share.
- CI runs the tests on Ubuntu and Windows, not only Ubuntu, because the plugin must work the same on
  Linux, macOS and Windows. The macOS job is paused, because GitHub often gave it no machine. CI
  also runs on each push to `main`, not only on pull requests, so the merge commit that a release
  tag points to is tested. CI does not install a real CLI. The tests use a fake `copilot`. The
  checkout does not keep the GitHub token, so code under test cannot read it.
- The plugin never starts a command through a shell, on any system. On Windows it starts `npm` and
  `copilot` from their npm `.cmd` files by running the script inside with `node`. Codex uses a
  shell on Windows, which could run text from the repo as a command. The tests start their commands
  without a shell too, so paths with spaces work.
- On Windows, the plugin does not run a `git` or `taskkill` program from the working folder, only
  from the PATH. The working folder can be the repo under review, so a program in it could run with
  your rights. The reason is security.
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
- A review does not list a file whose only change is a new timestamp. The plugin does not let `git`
  refresh the index, so it compares the content instead.
- A branch review in a clone whose `origin/HEAD` names a branch with no local copy, such as one
  made with `git clone -b <other branch>`, compares against `origin/<name>`. Codex uses the name
  from `origin/HEAD` as a local branch, so `git merge-base` fails. The reason is correctness.
- A review against the default branch still uses that branch when a tag has the same name, such as
  `main`. Codex gives git the short name, and git takes the tag first, so the review can be wrong or
  empty. With `--base main` git still takes the tag. Use `--base refs/heads/main` for the branch. The
  reason is correctness.
- With `--scope auto`, a review from a subfolder also sees new (untracked) files elsewhere in the
  repo, so it reviews the working tree. Codex looks for new files only in the current folder. When
  they are the only change, it reviews the branch, which can be empty. The reason is correctness.
- With `--scope auto`, an untracked folder that is a git repo of its own does not count as a change,
  because a review skips it. When it is the only new entry, the plugin reviews the branch. Codex
  reviews the working tree, which then has nothing to review. The reason is correctness.
- With `--base` or `--scope branch`, the plugin does not read the working tree to choose the target.
  Codex reads it first, so an error there stops the branch review. The reason is correctness.
- On macOS and Linux, the plugin's state folders and new job files are readable only by you, also
  inside the data folder that Claude Code gives the plugin ([Folders](docs/configuration.md#folders)
  gives which folders, and what stays as it is). The job files hold your prompts and Copilot's answers. Codex makes them with the default
  mode, so other users on a shared host may read them, depending on that data folder.
- A task's Copilot session name, made from the start of its prompt, has a space in place of each
  double quote and ASCII control character. Copilot CLI refuses a name that holds one, so the task
  would fail before it starts. Codex takes any name. The prompt itself is unchanged. The reason is
  correctness.
- A review reads no untracked file whose real path is outside the repo or in a `.git` folder: not
  the target of an untracked symlink, and not a file behind a folder link or, on Windows, a
  directory junction. The link can point outside the repo, for example at a key file, or at
  `.git/config`, which can hold a token. Codex puts the target's text in the prompt.
- An untracked folder link or junction is shown once, as skipped, with no name or text of the files
  behind it, also when it points at a git-ignored folder in the repo. Git for Windows lists the
  files behind a junction; the review drops them, and their Git Status lines too. A tracked file
  reached through a junction keeps its name and diff. Codex shows the names and reads the files
  that git lists. The reason is safety. Two limits stay: git still walks into a junction, so a
  junction to a big folder can make a review slow; and Copilot's own `view` tool can open a file
  through a folder link or junction in the repo (seen on Windows with a junction). The plugin cannot
  stop that, except for a link into `.git`, which Copilot now refuses (also seen on Windows with a
  junction).
- A review reads an untracked file whose name has non-ASCII letters, a tab or a newline. It shows a
  non-ASCII name as it is (`core.quotePath=false`) in the status, the file lists and the patches.
  Codex shows git's quoted form, such as `"caf\303\251.js"`, and skips such an untracked file as
  unreadable. The reason is correctness. A file name can also hold hidden Unicode characters, such
  as a right-to-left override (U+202E) or a zero-width space. The review shows them as they are and
  does not escape them. This risk is accepted: Copilot reads each character, not the text as a
  terminal shows it.
- The Git Status section of a review shows each line as `git status --short` prints it, and no
  section loses the white space at the end of its last line. Codex removes the leading space of the
  first status line, so an unstaged change there looks staged, and cuts white space from the end of
  a file name. The reason is correctness.
- A review shows the text of a new (untracked) text file of at most 24 KB with the white space and empty
  lines at its end. When the file has no final new line, the line `\ No newline at end of file` follows
  its text. The first line of the diff stat keeps its leading space. Codex removes all of these, so a
  review cannot see such defects. The reason is correctness.
- The lines of backticks around the text of a new (untracked) file are longer than any run of
  backticks in that text. Codex always uses three, so a code block in the file ends the block early,
  and the rest looks like text of the review or like another file. The reason is correctness.
- A review runs `git` with no colour, also when your git config has `color.ui=always` or
  `color.diff=always`. With Codex, the colour codes are then in the review text. Here they would also
  stop the split of a large diff into one file per changed file. The reason is correctness.
- A review puts the whole diff and the text of new (untracked) files in the prompt when both are
  at most 256 KB together, whatever the number of changed files. Codex counts only the diff, not the
  text of new files. It puts the diff in the prompt only up to 2 files and runs read-only `git`
  commands itself above that. Copilot's reviews have no shell, and its `view` tool cuts each read of
  a large file at about 40 KB, so a review of one large patch file depended on Copilot asking again
  after each cut. Copilot CLI 1.0.129 also refuses to open a file of more than about 20 KB when the
  read names no line range.
- When the diff and the text of new files are above 256 KB together, the plugin writes the exact
  patches to a folder in its own job storage, one file per changed file (split at each file,
  submodule or merge conflict header), lists each file in the prompt with its line count and the
  change it holds, lets Copilot read that folder (`--add-dir`), and deletes the folder after the
  review. The text of the new files is there in parts of at most 20 KB, `untracked.md`,
  `untracked-002.md` and so on, so that Copilot can read each part in one step. The text of one new
  file is never divided, so a file with more text than that has a larger part of its own. The prompt
  only names the new files. `/copilot:cancel` also deletes the folder, once the job's processes have
  stopped. If the folder cannot be deleted, the review keeps its result and names the folder
  ([Logs and state](docs/operations.md#logs-and-state)).
- `/copilot:review` sends Copilot's `/review` command with the diff in the prompt. Codex uses its
  built-in reviewer, which collects the diff itself. Copilot's `/review` collects the diff with
  `git` in a shell, and reviews have no shell.
- A job's summary in `/copilot:status` skips heading lines, bold labels, rules and code fences,
  such as `## Review`, `**Findings**` or `---`, and takes the first line that says something. A bold sentence is kept without its
  `**`. Copilot's `/review` changes its format from run to run and often starts with such a line.
  Codex's review starts with a plain sentence, so Codex takes the first line. The reason is
  correctness.
- The active jobs table in `/copilot:status` doubles the backslashes just before a `|` in a cell,
  then escapes the `|`, so a value that holds `\|` stays in its own cell. Codex escapes only the
  `|`, so `\|` ends the cell or loses its backslash, depending on the Markdown viewer. The reason is
  correctness.
- When the log of a job cannot be read, `/copilot:status` shows that job with no progress lines. In
  Codex, the read error ends the command, so it shows no job at all. The reason is correctness.
- Copilot has no setting for an output schema. So `/copilot:adversarial-review` puts the schema in
  the prompt, also accepts the JSON inside exactly one code fence, also with text before or after
  it, and checks the answer against the schema.
  An answer that does not match fails the job and keeps Copilot's text. Codex makes its answer match
  the schema itself. The prompt asks for the JSON as plain text in the final message, and says not
  to call a tool for it, because Copilot sometimes called a tool named `json` and the read-only run
  stopped. Only the answer in Copilot's last turn counts. If that turn has no answer, the review asks
  once more in the same session, and the output says so. If the second try has no answer either, the
  review fails with a clear error. It never shows an earlier message as the result. Upstream's prompt
  says "Return only valid JSON matching the provided schema". The reason is correctness.
- Copilot keeps every review session. Codex can run a review in a thread that it does not keep. The
  sessions stay in the plugin's own Copilot folder, so they are not in your own session list.
- Job state lives in `~/.copilot-companion/state` when Claude Code does not give a plugin data
  folder. Codex uses the shared temp folder, where another user on the same computer could create
  the folder first and plant job records.
- A folder has one job list, also when you open it by a link or by a short Windows name. The name of
  its state folder comes from the real path, and its readable part has at most 64 characters. Codex
  takes the readable part from the path as given, with no limit. So a folder outside git that is
  opened by a link gets a second job list there, and a folder with a very long name cannot save a job.
  The plugin still uses a state folder that an older version named after a link, when there is none
  with the real name. The reason is correctness.
- Two companion processes can save job state at the same time without losing a job. Each save
  holds a lock file, and pruning never removes a queued or running job. Codex can lose a job in that
  case, and cancel then cannot find the process to stop. When another program holds the lock file for
  a moment, which happens on Windows, the plugin tries again to delete it, also in the next save of
  the same process. The lock needs a volume with hard links. On Windows, a save on a volume without
  them ends at once with an error that says so.
- When a file of a removed job cannot be deleted, for example because another program has it open on
  Windows, later saves of the job state try again until the file is gone. Codex tries once, so the
  file stays for good. The files can hold prompts, answers and code. The reason is safety.
- Cancel waits up to 5 seconds and then force-stops a process that ignores the stop signal. It also
  stops a process that Claude's Bash tool started, which leads no process group. On macOS it
  accepts the error that macOS gives for a process group whose members have exited.
- A job that was cancelled, or a job whose Claude session has ended, never starts and is never
  marked as running again.
- Job reports show a `copilot --resume=<id>` command only for `--write` tasks. Read-only jobs run
  in the plugin's own Copilot home, so the report shows only their session id.
- Setup needs Copilot CLI 1.0.93 or later and refuses older versions. Copilot publishes no schema for
  its JSON output, so the plugin supports only the versions it was tested on.
- Setup reads your own model provider (BYOK) from the `COPILOT_PROVIDER_*` variables. Codex reads
  its provider from its config file.
- When Copilot is not logged in, setup also suggests `!copilot login --device-code` for a blocked
  browser flow, and `COPILOT_GITHUB_TOKEN` when `copilot login` stored the token in a plaintext
  config file.
- Setup checks the login with one small read-only prompt, which counts toward your Copilot usage. Copilot
  has no other way to report a login. Codex reads the account from its app server.
- Reviews and read-only tasks run with the plugin's own Copilot folder (`COPILOT_HOME`) and only
  Copilot's read tools. So the repo's hooks and MCP servers, and your own saved approvals, do not
  apply. The plugin also removes `COPILOT_ALLOW_ALL` from Copilot's environment, and for these runs
  `RIPGREP_CONFIG_PATH`, because a ripgrep config file can make a text search run a program. A
  read-only run that starts any other tool is stopped. Before each such run, the plugin copies the
  names of your logged-in accounts (`host` and `login`, never a token) into that folder, because some
  Copilot versions find a login in the credential store only through these names.
- In reviews and read-only tasks, Copilot's read tools cannot open the `.git` folder. The plugin passes
  two deny rules for it. The reason is safety: `.git/config` can hold a token, and Copilot's answer goes
  into the job files. Codex has no such rule in its plugin, because its reviews run in Codex's own
  sandbox. [Permission profiles](docs/configuration.md#permission-profiles) gives the rules and their
  limits, such as `--write` tasks, which can still read `.git`.
- A helper command, such as `git`, that is stopped by a signal counts as failed. Codex counts it as
  a success (exit code 0).
- When the companion is stopped with `SIGTERM` or `SIGINT`, it first stops its Copilot process and
  that process's children.
- `/copilot:rescue` has no `spark` model name. Copilot has no such model. So the plugin has no table of short
  model names (upstream `MODEL_ALIASES`), because the table would be empty.
- The argument hints and the usage text name every option that you can use, such as `--model` for a review.
  The hint of `/copilot:rescue` leaves out the options that its subagent sets or does not know. Codex leaves
  out more options.
- `/copilot:rescue --resume` continues only a task of the same mode: a read-only task continues a
  read-only task, and a `--write` task a `--write` task. Each mode keeps its sessions in a different
  Copilot folder. If there is no such task, the error says to use `--fresh`. The rescue command tells
  the subagent the mode of the task it continues, so the subagent adds `--write` only for a
  `--write` task.
- `/copilot:rescue --resume` finds the last task in the plugin's own job records. Codex asks its app
  server for its list of threads. Copilot has no such list. So the plugin has no `findLatestTaskThread`:
  without a Claude session, it would only read the same job records a second time.
- A `--write` task runs shell commands in Copilot's sandbox (`--sandbox`). The sandbox lets commands
  write in the working folder, the temp folder and your user folder, so it is wider than Codex's
  `workspace-write`. Where your system cannot run the sandbox, Copilot either refuses shell commands
  (Copilot 1.0.94 on Windows 11 23H2: "Windows sandboxing requires BaseContainer") or, as its docs
  say, runs them with your full rights. The plugin cannot detect which.
- Cancel cannot ask a running Copilot to stop its turn, because Copilot has no interrupt that another
  process can send. Cancel stops the process tree instead. So the plugin has no match for upstream
  `interruptAppServerTurn`. In the JSON output, `turnInterruptAttempted` and `turnInterrupted` stay, because
  scripts can read them. Both are always `false`.
- `/copilot:status <job id> --wait --timeout-ms 0` looks once and does not wait. Codex takes 0 as no value and
  waits up to 4 minutes. The reason is correctness.
- Cancel first marks the job cancelled, then stops its processes. It stops the companion and the
  Copilot process itself at the same time, so a Copilot process whose companion was killed is still
  stopped, and a process that ignores the stop signal costs one 5-second wait, not two. On Windows,
  Copilot's stop starts when the companion's stop has ended, or after 1 second at most.
  Codex stops the process first and marks the job after, so a job that starts between the two steps
  can keep running. If one of the job's own processes cannot be stopped, by cancel or at the end of
  a run, the job keeps that process id, and you can run `/copilot:cancel <job id>` again.
- Cancel and the end of a Claude session stop a saved process id only while it still belongs to the
  job. When a companion is killed outright, its job keeps the id, and the system can give that id to
  another program. So the plugin saves with each id how to recognise the process: on Windows a named
  pipe that ends with it, elsewhere its start time. Where that is not enough, it compares the start
  time with the time of the save, on Windows through PowerShell. When the id belongs to another
  program, that program is not stopped, and cancel says so. When the plugin cannot check it, nothing
  is stopped, cancel says why, and the job keeps the id. The owner of the state lock is checked in the same way,
  without PowerShell. Codex stops whatever process has the id. The reason is correctness.
- On Windows, when `taskkill` fails, the plugin checks whether the process and each process that
  `taskkill` could not stop are still alive, for up to 5 seconds (when a Claude session ends, until
  the hook's deadline). Only one that is still alive
  counts as a failed stop. When a child that the job does not track is left after its parent
  exited, a new cancel cannot reach it, so cancel names it and says to end it in Task Manager if
  it is still a Copilot or gh process. The job then keeps no pid for that stop. When this happens
  as a Claude session ends, the job stays, and `/copilot:result` shows the same note. Copilot starts
  short-lived `gh.exe` children that exit while `taskkill` stops the tree, and Codex reports such a
  cancel as failed. The reason is correctness.
- On a Windows that is not in English, a process that had already ended counts as stopped. `taskkill`
  answers in the language of the system, so the plugin also looks at its exit code, at the numbers in its
  answer, and at whether the process still runs. Codex knows only English texts, so in another
  language it reports such a cancel as failed. The reason is correctness.
- On Windows, each `taskkill` has a time limit: the hook's own deadline when a Claude session ends,
  and 5 seconds for every other stop, such as cancel or the stop of Copilot after a run. A
  `taskkill` that does not end in time is stopped. When the hook has no time left, no `taskkill`
  starts. If the process is still alive, the stop did not finish, so the job keeps its process id
  and you can run `/copilot:cancel <job id>` again. A process that has exited counts as stopped,
  but a child that `taskkill` named and that is still alive is named, as above. Codex waits for
  `taskkill` with no limit, so a `taskkill` that stalls holds cancel or the hook. The reason is
  correctness.
- A background task's record is written before its worker starts. Codex starts the worker first, and
  a worker that finds no record leaves the job queued forever. If the worker cannot start, or stops
  with an error before its run ends, the job is marked failed. When the launch fails before the job is in the
  list, for example because its Claude session has closed, the plugin removes the job file and the log that it
  made. A file that cannot be deleted then stays. Codex leaves both files, and the job file holds the text of the
  request.
- A task that fails after Copilot has answered, for example when a read-only task starts a write
  tool, shows the answer and then why the run failed, also in `/copilot:result`. Codex shows only
  the answer, which reads like a success.
- `/copilot:cancel <job id>` with the full id of a finished job says that the job has finished. Codex
  can pick a different, running job whose id starts with the same text.
- `/copilot:result <job id>` matches the id against every job, as `/copilot:cancel` does, so the full
  id of a queued or running job says that the job is still queued or running. Codex matches only
  finished jobs, so it can show the result of a different job whose id starts with the same text,
  or say that no job was found. A short prefix that fits both a finished and a running job is
  ambiguous here. The reason is correctness.
- The rescue skill rule that defaults to `--write` repeats the exceptions for review, diagnosis and
  research without edits, and the prompt recipes run diagnosis without edits read-only. The Codex
  skill lists the exceptions in one rule but not in the other, and its recipes run diagnosis in
  write mode.
- When the rescue subagent's `task` call fails, it returns the command's output as it is. So a
  missing or too old Copilot shows the error and `/copilot:setup` as the next step, and a
  foreground run that fails at once, for example without a login, shows Copilot's error. The Codex
  subagent returns nothing, so the user gets an empty answer, and its rescue command has a
  `/codex:setup` rule that its helper can never trigger. The reason is correctness.
- A run that fails because Copilot is not logged in adds "Run `/copilot:setup`" to Copilot's own
  error, in a task, a review, `/copilot:result` and the review gate. Setup knows more than
  Copilot's login steps, for example a token for a system with no credential store. The review
  gate's message gives a failed run's reason from the task's JSON output. The task's JSON output
  has a `failureMessage` field for this. The reason is correctness.
- The plugin replaces the job state and job files through a temp file and a rename, so a reader
  never sees half a file. Codex writes over the file. On Windows a rename fails while another
  process reads the file, and a reader can miss the file during a rename, so the plugin retries both
  for up to 2 seconds. For correctness, the plugin saves the final status of a job in the job state
  also when the job file cannot be written. Otherwise a finished job would stay `running`. In that case
  a cancel also still stops the job's processes, and a background worker that stops early still marks
  its job `failed`. Also for correctness, a run goes on when its progress cannot be written to the
  log. A run that shows its progress on stderr shows the first such error there too.
- The review gate puts the working-tree diff and the text of new files in its prompt, because
  Copilot's reviews have no shell to run `git`. Above 256 KB together it writes one exact patch per
  changed file, and the text of the new files in parts, to a folder in the plugin's job
  storage, lets Copilot read that folder, and deletes it when the hook ends. Codex runs `git` itself.
- The review gate sends its prompt to the companion on stdin. Claude's last message can be longer
  than the Windows command-line limit. Codex passes the prompt as an argument.
- The review gate stops its review 14 minutes after the hook starts, not 15, so that the hook can
  still clean up and answer inside Claude Code's 15-minute hook timeout. On that limit, or when the
  hook itself is stopped, it stops the companion, the Copilot process and their children, and marks
  the job cancelled. Codex stops only the companion and leaves the job marked as running.
- When the review gate is on and its review cannot run, for example because `git` fails, the gate
  blocks the stop and says why. Codex's hook fails with an error that Claude Code does not treat as
  a block, so the stop goes through unreviewed. A Copilot that setup would not accept (missing, an
  unsupported version, or a version check that fails) still gives only a note, as an unavailable
  Codex does.
- When `git` fails, the plugin uses the nearest folder above that holds `.git` as the workspace,
  not the current folder. So the hooks still find the plugin's state for that repository when
  Claude works in a subfolder. Codex uses the current folder.
- `/copilot:rescue --resume` never continues the review gate's session. In Codex it can.
- If a review gate hook is killed outright, or cannot delete its patch folder, a later gate tries to
  delete the folder. A folder that cannot be deleted does not stop the gate.
- When a Claude session ends, the plugin first marks the session closed and its active jobs
  cancelled, in one step. A companion that started before the session ended cannot start a job for
  it, and neither can a companion that a review gate hook from before that time starts later. A
  background worker does not claim a queued job when its session closed after the job was made. Such a job
  stays queued until it is cancelled, and its log says why. Codex does not record closed sessions, so it
  has no such check. The reason is correctness. Then the plugin stops the jobs' processes by one shared deadline, up to 2 seconds away, which also bounds each `taskkill` on Windows, and
  removes the session's finished jobs and the jobs it stopped. A job that another session, or the
  same session after `claude --resume`, starts in the meantime stays. A job whose processes could
  not be stopped keeps its record, so `/copilot:cancel` can try again. All of this ends inside the
  hook's 5-second timeout. The hook gives git 1 second to name the repository. If git gives no answer in
  that time, the hook uses the nearest folder that holds `.git`, upwards from the folder where it asked
  git, or that folder itself when there is none. So a git that blocks no longer loses the close. With
  `core.worktree` or `GIT_DIR`, the jobs can be saved under another folder than the one found this way, and
  then the hook misses both the close and the jobs there. Codex waits for git with no time limit. On
  Windows, the `taskkill` calls for all the jobs run at the same time;
  each one takes about a second, and Codex runs them one after another. Codex removes the session's
  jobs from an earlier copy of the state, which can drop a job that was added in the meantime.
- The companion and the hooks read stdin in a way that waits when the pipe has no data yet. Codex
  reads it in one call, which can fail on a non-blocking pipe, for example on macOS, when the input
  is large.
- When the review gate cannot read the plugin's job state, it says so and lets Claude stop. Codex
  treats an unreadable state as "gate off" and says nothing.
- The session start hook does not export a transcript path, because there is no `/copilot:transfer`.
- The session start hook exports the plugin data folder as `COPILOT_COMPANION_PLUGIN_DATA`, not
  `CLAUDE_PLUGIN_DATA`. The Codex plugin exports `CLAUDE_PLUGIN_DATA` to the same shell, and the
  last export wins. With both plugins installed, one plugin's commands would otherwise use the other
  plugin's jobs and review gate setting.
- A long option written as `--name=value` keeps every `=` in its value, so `--base=refs/x=y` gives
  `refs/x=y`. Codex cuts the value at the second `=` without an error.
- The plugin keeps the backslashes, quotes and line breaks in the focus text of
  `/copilot:adversarial-review` and in the request of `/copilot:rescue`. Options count only at the start,
  before the text. The first word that is not an option of the command starts the text, so options after
  it are text too: a `--base` after the focus text does not choose the base. In an option value, a
  backslash stays before a letter, a digit, `_`, `.` or `-`, and at the end of the text. Codex splits the
  whole text like a shell, which removes backslashes and quotes, and reads options anywhere in it. The
  reason is correctness.
- The commands give the text that you type to the plugin on stdin, in a bash heredoc in which bash
  expands nothing. The rescue subagent gives its request in the same way, and typed option values go in
  single quotes. So a `$(...)`, a backtick or a `$VAR` in your text is only text. Codex puts the text on
  the shell's command line, where bash can run a part of it. The reason is security. A hook refuses
  text that would end the heredoc early: a line that is only `COPILOT_ARGUMENTS`, or `COPILOT_REQUEST`
  for `/copilot:rescue`. For `/copilot:status`, `/copilot:result` and `/copilot:cancel` it also refuses
  three backticks in a row. One limit stays: when the hook does not run, only Claude Code's own
  permission check is left to stop such text. This is so when hooks are turned off, when your Claude Code
  version does not have the `UserPromptExpansion` event, when the hook hits its time limit, or when
  Claude calls the command itself. On Windows, all the commands need Git Bash for this.

## Development

See [docs/development.md](docs/development.md) for the workflow,
[docs/conventions.md](docs/conventions.md) for the rules and
[docs/architecture.md](docs/architecture.md) for the code. The project rules are in the
[constitution](.specify/memory/constitution.md).

## License

Apache-2.0. The plugin is based on codex-plugin-cc by OpenAI, also Apache-2.0. See
[LICENSE](LICENSE) and [NOTICE](NOTICE). [UPSTREAM.md](UPSTREAM.md) records the upstream commit that
was last checked.
