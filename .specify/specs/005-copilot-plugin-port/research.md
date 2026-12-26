# Research: Copilot transport and review design

Ticket 1 of the Copilot plugin port. This file holds the facts behind the transport decision. The
call-site map is in [call-site-map.md](call-site-map.md).

Sources:

- Official docs, read on 2026-10-08:
  [programmatic reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-programmatic-reference),
  [command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference),
  [ACP server](https://docs.github.com/en/copilot/reference/copilot-cli-reference/acp-server),
  [hooks reference](https://docs.github.com/en/copilot/reference/hooks-reference),
  [install](https://docs.github.com/en/copilot/how-tos/set-up/install-copilot-cli),
  [allowing tools](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/allowing-tools),
  [running programmatically](https://docs.github.com/en/copilot/how-tos/copilot-cli/automate-copilot-cli/run-cli-programmatically).
- `copilot help`, `copilot help permissions`, `copilot help sandbox` and `copilot help environment`
  from Copilot CLI 1.0.93.
- The Copilot CLI changelog (`github/copilot-cli`, `changelog.md`), for the version in which each
  feature came.
- Live checks with Copilot CLI 1.0.93 on Windows 11, in a throwaway git repository. Each result
  below that says "tested" comes from these checks.

## 1. Copilot CLI setup

- **Decision**: Install with `npm install -g @github/copilot`. Node 22 or later is needed.
- **Facts**:
  - Copilot CLI 1.0.93 was installed on Node 24.21.0. A read-only call (`--available-tools=view`)
    returned the expected answer. The user was already logged in, so no `/login` was needed.
  - The login is stored in the OS credential store. An empty `COPILOT_HOME` still finds it (tested).
    An invalid `COPILOT_GITHUB_TOKEN` did not cause an error either; Copilot fell back to the stored
    login (tested). So the real "not logged in" output could not be seen in ticket 1.
  - Copilot also uses the GitHub CLI login (`gh auth login`), from the credential store (tested
    2026-10-08, ticket 4). On the owner's machine `/logout` said: "/logout only manages OAuth
    sessions created with /login. You are signed in as tmathura (via gh)." An empty `GH_CONFIG_DIR`
    did not hide that login either.
  - The real "not logged in" output (recorded 2026-10-08, ticket 4, Copilot CLI 1.0.93): with no token
    variable and `COPILOT_GH_HOST` set to a host that has no stored login, Copilot exits with code 1,
    prints nothing on stdout and no premium request is used. Stderr starts with
    `Error: No authentication information found.` and lists `/login`, the token variables and
    `gh auth login`. The fake CLI copies this text.
  - Token variables, in order: `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN`. Classic `ghp_`
    tokens do not work.
  - On Windows, `copilot` on the PATH is the npm shim `copilot.cmd`. It runs
    `node <npm-root>/@github/copilot/npm-loader.js`. The package also ships a native
    `copilot.exe`. A WinGet install puts `copilot.exe` on the PATH.

## 2. Options compared

| Option | What it is |
| --- | --- |
| **A. ACP** | Start `copilot --acp --stdio`. Talk JSON-RPC 2.0, one JSON message per line, over stdin and stdout. |
| **B. Prompt mode** | Start `copilot --output-format json` once for each run. Send the prompt on stdin. Read one JSON event per line until the `result` event. |

The community ports, read for ideas only:

| Repo | Stars | Last push | How it calls Copilot | Notes |
| --- | --- | --- | --- | --- |
| wagnersza/copilot-plugin-cc | 45 | 2026-04-02 | `@github/copilot-sdk` npm package (says "ACP") | Approves every permission request (`onPermissionRequest` returns `approved`). Needs a runtime npm package. Both break the constitution (Principles II and IV). |
| chinlung/copilot-plugin-cc | 0 | 2026-04-04 | `copilot -p`, JSON output | Uses `shell: true` on Windows. Read-only mode passes no flags. `--write` passes `--allow-all`. |
| apappascs/copilot-plugin-cc | 0 | 2026-08-12 | `copilot -p`, JSON output | Always passes `--allow-all-tools`. Read-only adds `--deny-tool write --deny-tool shell`. Keeps `transfer`. |

GitHub search (repos, more than 20 stars, pushed on or after 2026-07-08): no other Claude Code to
Copilot CLI plugin matched. The hits with more than 20 stars (superpowers-zh, squeez, Formic) are
not delegation plugins. The other `copilot-plugin-cc` repos have fewer than 20 stars.

Evidence, run on 2026-10-08:

- `gh search repos "claude code copilot cli" --stars ">20" --updated ">=2026-07-08"` returned
  `jnMetaCode/superpowers-zh` (8268 stars, pushed 2026-10-04), `claudioemmanuel/squeez` (216,
  2026-10-07) and `rickywo/Formic` (41, 2026-07-13). None hands reviews or tasks from Claude Code to
  the Copilot CLI.
- `gh search repos "copilot-plugin-cc"` returned 24 repos. Only `wagnersza/copilot-plugin-cc` has
  more than 20 stars (45), and its last push is 2026-04-02.
- `gh api repos/<owner>/copilot-plugin-cc` gave the star counts and push dates in the table above.
- The live checks used Copilot CLI 1.0.93 in a throwaway git repo:
  - `copilot --output-format json` with the prompt on stdin, with `--available-tools=view` and with
    `--available-tools=view,create` (denied `create`: `"code":"denied"`).
  - A `.github/hooks/*.json` hook that writes a file, in prompt mode (not run) and in ACP mode (run).
  - `--resume=<id>` in a new process.
  - An ACP client written for the check: `initialize`, `session/new`, `session/prompt`,
    `session/request_permission` (rejected), `session/cancel` (`stopReason: "cancelled"`) and
    `authenticate`.
  - `--deny-tool='shell(git push)'` against `git -C . push` and `git -c core.askPass=x push`
    (both denied).
  The event names and fields in §7 are copied from those runs.

### Comparison on the points of Principle III

| Point | A. ACP | B. Prompt mode |
| --- | --- | --- |
| **Tool permissions** | Server flags `--available-tools`, `--excluded-tools`, `--allow-tool` and `--deny-tool`. ACP also asks the client before each tool call that needs approval (`session/request_permission`). Tested: the client rejected a file create, and no file was written. | The same flags, on each run. A tool call that needs approval is denied at once, because nobody can answer. Tested: `create` was denied with "Permission denied because no interactive user response was available". |
| **Code from the repository under review** | **Runs.** Tested: a `.github/hooks/*.json` file in a folder that was never trusted ran its `sessionStart` and `userPromptSubmitted` commands, with only read tools available. It still ran with `GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS=false` and an empty `COPILOT_HOME`. No documented flag turns hooks off for one run. | **Off by default.** Prompt mode "gates repo hooks and workspace MCP behind opt-in env vars for secure-by-default behavior" (changelog 1.0.40). Repo hooks load only when the folder is trusted (changelog 1.0.49), or when `COPILOT_ALLOW_ALL` or the opt-in variables are set. Tested: the same hook file did not run. |
| **Saved approvals and user config** | Saved approvals in `permissions-config.json` apply (changelog 0.0.400). User hooks and plugin hooks run. | The same with the default `COPILOT_HOME`. A plugin-owned `COPILOT_HOME` has no saved approvals, no trusted folders, no user hooks and no user MCP servers. The login still works from the credential store (tested). |
| **Sandbox** | Same for both. `--sandbox` (1.0.70 and later) puts shell commands in an OS sandbox. By default the sandbox can read and write the working folder, and a flag cannot make the folder read-only. Tool filtering must make a review read-only. | Same. |
| **Streaming** | `session/update` notifications. The open ACP spec documents them. Tested. | JSON events such as `assistant.message_delta`, `assistant.message`, `tool.execution_start`, `tool.execution_complete` and a final `result` with `sessionId`, `exitCode` and `usage.codeChanges.filesModified`. Tested. The docs say only "JSONL, one JSON object per line". They do not document the event names or fields. |
| **Cancel** | `session/cancel` stops a turn cleanly (tested), but only the process that owns the pipe can send it. `/copilot:cancel` runs in another process, so it kills the process tree. | Kill the process tree (`taskkill /T /F` on Windows, process group `SIGTERM` elsewhere). The docs give exit code 130 for `SIGINT` or `SIGTERM`. |
| **Sessions** | `session/new`, `session/load`, `session/list`, `session/close`. Tested. | `--resume=<id>`, `--continue`, `--session-id=<uuid>` (sets the id of a new session before it starts), `--name`. Tested: a new process resumed a session by id and remembered the last answer. |
| **Windows** | Needs a no-shell launcher for the `.cmd` shim (section 4). The prompt goes over stdin. | Same launcher. The prompt must go on stdin, not in `-p`, because Windows limits a command line to about 32,000 characters and review prompts hold diffs up to 256 KB. Tested: a stdin prompt with `--output-format json` works. |
| **Login check** | `authenticate` returned success even for an unknown method id (tested), so it proves nothing. | No login request. A tiny prompt is the only sure check; it costs one premium request. |
| **CLI versions** | `--acp` since 0.0.397; tool flags work in ACP from 1.0.60. The docs mark ACP as **public preview, subject to change**. | `--output-format json` since 0.0.422; `--available-tools` since 0.0.370. The documented automation path, not marked preview. The event format has no published schema. |
| **Closeness to upstream** | Close: JSON-RPC client, threads to sessions, turns to prompts, `turn/interrupt` to `session/cancel`. | Further: one process per run. `app-server.mjs`, the broker files and the notification routing become one JSON event reader. |
| **Code size** | A JSON-RPC client like upstream's: `app-server.mjs` at commit `db52e28` is 354 lines (`wc -l`), plus a permission handler. Not measured for the port, because no code exists yet. | A line reader for JSON events and no request handling. Expected to be smaller than the client on the left; not measured, because no code exists yet. |

### What neither option can do

- **Codex's built-in reviewer.** Upstream `/codex:review` calls `review/start`. Copilot has a
  built-in `/review` agent, but it collects the diff with `git` in the shell. Tested: with only
  `view`, `glob` and `grep`, `/review` could not see the diff. A shell allow-list such as
  `shell(git diff)` is not safe. Copilot matches only the first subcommand, so
  `git diff --output=<file>` would be allowed and could write a file. Tested: `/review` with the diff
  in the stdin prompt, and only read tools, gave a normal review.
- **Upstream's "self-collect" mode.** Upstream lets Codex run read-only `git` commands for large
  diffs. Without a shell, Copilot cannot do this. Reading only the current files would lose deleted
  code, the staged and unstaged split, and the merge-base. So the port keeps upstream's inline limit,
  and above it the companion writes the exact patches (the same `git diff` commands upstream inlines:
  staged, unstaged, untracked files, or the branch range) to a new folder for the run. It passes that
  folder with `--add-dir`, which lets the `view` tool read it, names the files in the prompt, and
  deletes the folder after the run. Git writes each patch straight to its file, so a patch has no
  size limit and its bytes are exact. The folder is `jobs/<job id>.patches` in the plugin's job
  storage (changed 2026-10-09, PR review). Reason: constitution IV, "the only files a review may
  write are the plugin's own job files". Rejected alternative: a new folder in the OS temp folder.
  While the folder exists, the companion handles `SIGTERM` and `SIGINT`: it deletes the folder, and
  it exits itself only when prompt-mode's handler is not active, so a signal before Copilot starts
  is covered too. Limit (2026-10-09, ticket 5 code review): a companion killed outright (`SIGKILL`,
  or `taskkill /F` on Windows) leaves the folder, and its job stays `running`. Removing the job record
  removes the folder: pruning of a finished job, or the `SessionEnd` cleanup (§7, hook time budgets),
  which removes the session's jobs. Rejected alternative (PR review, Codex): pruning a `running` job
  whose `pid` is dead; that changes the job lifecycle for every job type, and a `pid` can be reused.
  Rejected alternative: a sweep of old patch folders at the next review, which could delete the
  folder of a review that is still running.
- **Untracked files above the inline limit** (decided 2026-10-09, PR review): `untracked.md` holds
  the same text as the inline context (`formatUntrackedFile`: no symlink targets, no binary files,
  at most 24 KiB each). Copilot's working folder is the repository, so the `view` tool can read any
  other untracked file in place. Rejected alternative: a binary-safe copy of every untracked file,
  which would duplicate files that Copilot can already read.
- **A shared runtime.** Upstream's broker shares one `codex app-server` per Claude session. Prompt
  mode has no server to share. The broker files are not ported.
- **Policy hooks.** An administrator can install machine-wide policy hooks. They run in every mode
  and nothing can turn them off. They are the administrator's choice, like git hooks set by policy.
  The README says so.
- **Session import.** Copilot 1.0.85 and later has `copilot sessions import <transcript.jsonl>`. It
  reads Copilot's own "semantic session JSONL" format, not a Claude transcript. `transfer` stays out,
  as the constitution says. A future spec can look at it again.

## 3. Read-only and write runs

This section is the one place that lists the Copilot arguments and environment of each run. The
data model, the contracts, the plan and the tasks link here.

- **Decision (every run, both profiles)**:
  - `--output-format json`, with the prompt on stdin.
  - `--no-ask-user`, so the model never waits for an answer, and `--no-auto-update`, so the version
    that setup checked is the one that runs.
  - `--secret-env-vars=GH_TOKEN,COPILOT_PROVIDER_API_KEY,COPILOT_PROVIDER_BEARER_TOKEN`. Copilot
    redacts `GITHUB_TOKEN` and `COPILOT_GITHUB_TOKEN` by default, but not these.
  - `--session-id=<new uuid>` for a new run, or `--resume=<id>` (§7). `--model=<m>`,
    `--reasoning-effort=<e>` and `--name=<n>` when set. Each value is joined to its flag with `=`
    (decided 2026-10-08, ticket 4). Reason: security. A value in its own argument that starts with
    `-` could be read as a flag. Rejected alternative: `--model <m>` as two arguments.
  - Tested 2026-10-08 (ticket 4): the `result` event's `sessionId` is the id passed with
    `--session-id`.
  - The child environment drops `COPILOT_ALLOW_ALL`, `GITHUB_COPILOT_PROMPT_MODE_REPO_HOOKS`,
    `GITHUB_COPILOT_PROMPT_MODE_WORKSPACE_MCP` and `GITHUB_COPILOT_PROMPT_MODE_EXTENSIONS`. An
    inherited `COPILOT_ALLOW_ALL` would otherwise give allow-all to any run.
- **Decision (read-only runs: reviews, the review gate and tasks without `--write`)**:
  - `--available-tools=view,glob,grep`. Tools not in this list do not exist for the model. This
    removes `bash`, `powershell`, `create`, `edit`, `apply_patch`, `web_fetch`, `task`, memory and
    every MCP tool. Tested: the GitHub MCP tools were listed as disabled, and the model saw one tool
    (`tool_count: 1`) when only `view` was listed.
  - `--deny-tool=write,shell,memory` as a second layer. The command reference says: "For multiple
    tools, use a quoted, comma-separated list". Deny rules win over `--allow-all` and over saved
    approvals.
  - `COPILOT_HOME` set to a plugin-owned folder: `<plugin data>/copilot-home`, or
    `~/.copilot-companion/copilot-home` when no plugin data folder is set. `<plugin data>` is
    `COPILOT_COMPANION_PLUGIN_DATA`, then `CLAUDE_PLUGIN_DATA` (changed 2026-10-11, ticket 8; §7,
    data folder export; earlier: `$CLAUDE_PLUGIN_DATA/copilot-home`). It is never in the
    shared temp folder, where another user could prepare it. It has no trusted folders, so
    repository hooks and workspace MCP servers stay off. It also has no user hooks, no saved
    approvals, no user MCP servers and no user plugins.
  - Login: the plugin home has no stored login file. The login still works when it is in the OS
    credential store (tested), comes from the GitHub CLI login (tested, ticket 4), or is in a token
    variable (`COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN`), which the child environment keeps. Without a credential store, `copilot login`
    saves the token in a file under the user's `COPILOT_HOME` (command reference), which the plugin
    home cannot see. For that case, setup tells the user to set `COPILOT_GITHUB_TOKEN` to a
    fine-grained token with the "Copilot Requests" permission. The plugin never copies a login file.
  - A review above the inline limit also gets `--add-dir=<patch folder>` (§2).
- **Decision (when a read-only run refuses to run)**: spec FR-018 applies in two cases.
  - Before the prompt: the Copilot version is below the floor, or Copilot exits with an error
    before the first event. The run stops with that error.
  - During the run: Copilot starts a tool other than `view`, `glob` or `grep`
    (`tool.execution_start`). The run stops, the process tree is killed, and the failure names the
    tool. This should never happen with these flags. It guards against a Copilot change.
- **Decision (`--write` tasks, chosen by the owner)**:
  `--available-tools=view,glob,grep,create,edit,apply_patch,<shell>`, `--allow-tool=write,shell`,
  `--deny-tool=shell(git push)` and `--sandbox`. `<shell>` is `bash` on macOS and Linux, and
  `powershell` on Windows. Upstream `workspace-write` lets Codex run commands and edit files inside an
  OS sandbox, so the shell is needed for parity (tests, builds).
  - `shell(git push)` also blocks a push with git's global options. Tested: `git -C . push` and
    `git -c core.askPass=x push` were both denied by this rule.
  - The file tools stay in the working folder, because `--allow-all-paths` is never passed.
  - Shell commands run inside Copilot's OS sandbox (`--sandbox`, 1.0.70 and later). Its default
    policy lets commands write in the working folder, the temp folder and the user profile, so it is
    wider than Codex's `workspace-write`.
  - Where the host cannot run the sandbox, Copilot warns and runs shell commands with the user's
    full rights. The docs give no reliable check for this, so the plugin cannot refuse. The README
    says so. Found 2026-10-11 in the ticket 8 manual run: on Windows 11 23H2 Copilot 1.0.94 refused
    the shell command instead ("Windows sandboxing requires BaseContainer"), and the task could only
    edit files. The README now names both outcomes. The earlier text, which named only the first,
    is kept above.
  - Write tasks use the user's own
  `COPILOT_HOME`, so the user's settings, hooks and trusted folders apply, as they would if the user
  ran Copilot by hand.
- **Never passed**: `--allow-all-tools`, `--allow-all`, `--yolo`, `--allow-all-paths`.
- **Rationale**: Principle IV. The CLI's own controls must make reviews read-only: tool filters,
  deny rules and the documented `COPILOT_HOME`. The sandbox cannot make the working folder read-only.
- **Alternatives rejected**:
  - ACP: it runs the reviewed repository's hooks (section 2).
  - `--allow-all-tools` with deny rules (apappascs): the constitution names `--allow-all-tools` as
    needing approval, and deny rules miss MCP tools from the user's config.
  - No flags (chinlung read-only): it depends on saved approvals not existing.
  - Approve everything (wagnersza): not safe.

## 4. Starting Copilot and npm without a shell

- **Decision**: One helper, `resolveLauncher(name)` in `scripts/lib/process.mjs`, turns a command
  name into a program and leading arguments. Setup uses it for `npm`; the adapter uses it for
  `copilot`.
  - On macOS and Linux: the name itself.
  - On Windows, the first match on the PATH:
    - `<name>.exe`: spawn it directly (for example a WinGet install of Copilot).
    - `<name>.cmd` written by npm for a global package: spawn `node` (`process.execPath`) with the
      script the shim names after `%dp0%`. For Copilot this is
      `<shim folder>/node_modules/@github/copilot/npm-loader.js` (seen on this machine).
    - `npm.cmd` from the Node install: spawn `node` with `<shim folder>/node_modules/npm/bin/npm-cli.js`
      (seen on this machine).
    - Anything else: the command counts as not found, with a message that it cannot start without a
      shell.
    - A name that is already a path (it contains `\` or `/`) is not searched for. A `.cmd` or
      `.bat` path goes through the same shim rules in its own folder; any other path is used as
      given. An `.exe` or `.cmd` suffix on a bare name is dropped before the search (added
      2026-10-08, PR review).
  - Never pass `shell: true`.
- **Rationale**: Principle IV ("If Windows needs a `.cmd` shim, it MUST live in one helper").
  Upstream uses a shell on Windows. Node refuses to spawn a `.cmd` file without a shell, and with a
  shell `cmd.exe` would read the arguments. Tested: `spawnSync("npm", ["--version"], { shell: false })`
  fails with `ENOENT` on Windows, so setup needs the helper for `npm` too.
- **Alternatives rejected**: `shell: true` (unsafe), `cmd.exe /c` with escaping (fragile), and
  hard-coding `copilot-win32-x64/copilot.exe` (it ties the plugin to one npm package layout and CPU).
- **Test helper**: `run()` in `tests/helpers.mjs` never uses a shell. Decided 2026-10-08, after the
  ticket 2 code review. Reason: correctness and Principle IV. Upstream turns the shell on for a bare
  command name on Windows. Node then joins the arguments without quotes, so a temp path with a space
  splits in two, and `&` or `^` in a path runs as shell text. `node` and `git` start without a shell
  on every system. A test that must start `npm` or `copilot` goes through `resolveLauncher`.
  `tests/helpers.test.mjs` checks that spaces and shell characters reach the child unchanged.
  Rejected alternative: upstream's shell on Windows, kept for parity.

## 4b. Git calls that write nothing and start no hooks

- **Decision**: every `git` call in `scripts/lib/git.mjs` passes the global options
  `--no-optional-locks -c core.fsmonitor=false -c diff.autoRefreshIndex=false`, and every `git diff`
  call also passes `--no-textconv` next to upstream's `--no-ext-diff`. The git commands that
  `commands/review.md` and `commands/adversarial-review.md` give Claude for the size estimate get the
  same options. The unstaged file list comes from `git diff --numstat --no-renames`, not
  `git diff --name-only`.
- **Rationale (index)**: correctness. `git status` can refresh cached file data in `.git/index`
  while it reads; `--no-optional-locks` stops that (git-status manual). A review must leave the
  repository byte for byte the same (spec User Story 2).
- **Changed 2026-10-08** (ticket 3, found by the T031 index test with git 2.56): `git diff` of the
  working tree still rewrote `.git/index` when a file's cached stat data was stale, even with
  `--no-optional-locks`. Its refresh is controlled by `diff.autoRefreshIndex`, so that option is now
  off on every call. Without the refresh, `git diff --name-only` also lists files whose content
  matches the index (only their stat data changed), which would make a clean tree look dirty and
  pick a working-tree review. `--numstat` compares the content and drops them, and quotes paths as
  `--name-only` does. Rejected alternative: the earlier decision, `--no-optional-locks -c
  core.fsmonitor=false` only, which does not keep the index unchanged.
- **Rationale**: security. `shell: false` stops a shell, but git itself can start a configured
  `core.fsmonitor` hook (on `git status`) or a `textconv` program (on `git diff`). Reviews and the
  gate run these calls before Copilot starts, so no Copilot control covers them. Neither is needed
  for a review, and raw patches are the right input.
- **Limit**: clean and process filters (`filter.<driver>.clean` and `.process`, for example Git LFS)
  still run, as they do in every `git status` or `git diff` the user runs. They are needed for a
  correct diff. Their commands come from the user's own git config; a cloned repository can only name
  a driver in `.gitattributes`, not define its command.
- **Untracked file names** (decided 2026-10-09, ticket 5 Codex review round 3): the untracked
  list comes from `git ls-files -z`. Without `-z`, git quotes a name with non-ASCII letters, tabs or
  quotes, and the review skips that file as unreadable. Rejected alternative: upstream's list
  without `-z`.
- **Untracked symlinks** (decided 2026-10-08, ticket 3 Codex review round 4): the review context
  shows an untracked symlink as `(skipped: symlink)` and never reads its target. Reason: security.
  A link can point outside the repository, for example at a key file, and upstream would put that
  file's text in the prompt before any Copilot control applies. A broken link keeps upstream's
  text. Rejected alternative: upstream, which follows the link.
- **Limit (submodules)**, found in the ticket 3 code review (2026-10-08): `--submodule=diff` makes git
  start a second `git diff` inside each changed submodule. Command-line flags such as `--no-textconv`
  and `--no-ext-diff` do not reach it (the `-c` options do), so a textconv program set in the user's
  own config for that submodule still runs. As with filters, a cloned repository cannot define the
  command. Kept as upstream, because the inline submodule diff is review input. Rejected
  alternative: `--submodule=short`, which drops that input.
  **Changed 2026-12-26** (#337): this limit is gone. Reviews use `--submodule=log`, which shows the commits
  of a submodule and starts no second diff. Git also fetches no missing object
  (`.specify/bugs/337-fix-third-security-advisory/assessment.md`).

## 5. Supported Copilot CLI versions

- **Decision**: The lowest supported version is **1.0.93**, the version tested in this ticket. Setup
  checks it with `--no-auto-update --version`, the same flag every run uses. `copilot help
  environment` says `--no-auto-update` "makes launches ignore any newer version already in the
  package cache", so a bare `--version` can report a different build from the one that runs. Setup
  refuses older versions and says how to update. Raise the floor only after a test run on the newer
  version. The check has a 30-second limit, and a check that passes it reports that `--version` did
  not answer (decided 2026-10-08, ticket 4 Codex review). The check is an async child process in a
  group of its own on macOS and Linux, and at the limit `terminateProcessTree` stops its whole tree
  (`SIGKILL` after the wait). Reason: Copilot's npm loader runs the native binary with
  `spawnSync(..., { stdio: "inherit" })` (seen in `npm-loader.js`, Codex review round 3), so a
  stalled binary holds the check's pipes after the loader is killed, and a blocking `spawnSync`
  check would wait for them with no timer or signal handler able to run. Rejected alternatives: no
  limit, as upstream's `binaryAvailable`; `spawnSync` with a `timeout` and `SIGTERM`, and then
  `SIGKILL` (rounds 1 and 2), which stop only the loader. The check runs through `runShortCommand`
  in `prompt-mode.mjs`, so a companion stopped with `SIGTERM` or `SIGINT` during the check stops
  its tree too, as for a run (Codex review round 4).
- **Rationale**: The prompt-mode event format has no published schema, so the plugin claims only what
  was tested. Most users run the newest version, because Copilot updates itself by default.

## 6. Decision: option B, prompt mode

**Chosen by the owner on 2026-10-08.**

The owner first chose ACP. The Codex review of this plan then asked whether hooks bypass the tool
filters. The live check in section 2 showed that ACP runs the reviewed repository's hooks and that
no documented flag stops it. The owner then switched to prompt mode.

Prompt mode is better on the point that Principle III ranks first, permission control. It keeps code
from the repository under review from running, and the plugin-owned `COPILOT_HOME` removes user hooks
and saved approvals too. It is equal on sandbox, cancel, sessions and Windows. It is better on CLI
version support, because it is not marked preview.

What it loses:

- The permission callback. The tool filters and deny rules remain, and an unapproved tool is
  denied because nobody can answer.
- A published event schema. The parser reads only the events it needs (section 7) and ignores the
  rest. A run with no `result` event fails with a clear error.
- Closeness to upstream. The adapter keeps upstream's module boundary and function names (section
  7), but the protocol client becomes a JSON event reader.

## 7. Design rules that follow from prompt mode

Later tickets apply these rules. The call-site map uses them.

- **Names**: change `codex` to `copilot`, `Codex` to `Copilot`, `app-server` to `prompt-mode` and
  `AppServer` to `PromptMode`. Examples: `scripts/lib/app-server.mjs` becomes
  `scripts/lib/prompt-mode.mjs`, and `runAppServerTurn` becomes `runPromptModeTurn`. Job record fields
  keep their upstream names: `threadId` holds the Copilot session id, and `turnId` holds the
  `turnId` of the last `assistant.turn_start` event.
- **One process per run**: `copilot --output-format json` with the flags of section 3, the prompt on
  stdin, and the workspace root as the working folder. `--model=<m>` and `--reasoning-effort=<e>`
  are added when set (§3).
- **Session ids**: a new run passes `--session-id=<new uuid>`, so the job knows its session id before
  Copilot starts. A resumed run passes `--resume=<id>`.
- **Events read**: `assistant.message` (`data.content` of the last one that is not empty is the
  final answer), `assistant.reasoning` (reasoning summary), `assistant.turn_start` (turn id; a run
  can have more than one),
  `tool.execution_start` and `tool.execution_complete` (progress; the complete event has only
  `data.toolCallId`, so the start event's `toolName` is kept by that id, seen in ticket 4), and `result`
  (`sessionId`, `exitCode`, `usage.codeChanges.filesModified`). All other events are ignored. A line that is
  not JSON, or no `result` before the process exits, fails the run with the stderr text.
- **Exit after `result`**: the `result` event ends the run. If the process has not exited 5 seconds
  later, the helper kills the process tree and keeps the result. The `result` event decides success;
  the forced exit does not. There is no other run deadline,
  as upstream has none; cancel and the review gate's 840 s limit stop long runs. The one exception is
  setup's login check, which has a 60 s limit (login check, below). A stdout line that is valid JSON
  but not an object with a `type` is ignored like an unknown event (ticket 4 code review). If the
  helper's tree kill fails, the run still ends, with the error "Copilot could not be stopped" (ticket
  4 Codex review round 6); otherwise a stopped run would wait forever for the child to close.
- **Structured output**: prompt mode has no output schema setting, unlike Codex `turn/start`
  (`outputSchema`). The adversarial-review prompt puts the schema text in the prompt.
  `parseStructuredOutput` also accepts JSON inside one surrounding code fence. Then
  `validateReviewOutput` checks the parsed value against `schemas/review-output.schema.json` (the
  keywords it uses, applied at every level: `type`, `properties`, `enum`, `required`,
  `additionalProperties`, `minLength`, `minimum`, `maximum`, `items`). A value that fails sets `parseError` and fails the job. This does what
  Codex's `outputSchema` did. Upstream's looser shape check in `render.mjs` stays as it is.
- **Native review**: `/copilot:review` sends Copilot's `/review` slash command, followed by the context
  from `collectReviewContext`. The text lives in a new file, `prompts/review.md`. The output stays
  free text, shown by `renderNativeReviewResult` as upstream does.
- **Login check**: setup runs one tiny read-only prompt in a neutral folder (the plugin data folder)
  and reads the `result` event. Each `/copilot:setup` that runs the check costs one request of the
  user's Copilot usage (earlier text: "one premium request for each `/copilot:setup`"; changed
  2026-10-11, ticket 8 PR review, because a BYOK setup runs no check). A BYOK
  provider (`COPILOT_PROVIDER_BASE_URL`) needs no GitHub login, so setup counts it as ready and runs
  no check, as upstream does for a provider that needs no OpenAI login (decided 2026-10-08, ticket 4).
  A failed check is "not logged in" when stderr has Copilot's "No authentication information found"
  text (§1), and only then does setup give the login next steps; any other failure shows the error
  and the cleaned stderr on one line. The check has a 60-second limit, after which the process tree
  is killed and setup reports the timeout (all decided 2026-10-08, ticket 4 code review). Reasons:
  a stalled model request must not hang setup, and a network or quota error must not send the user
  to log in again. A set token variable is reported by name only as "is set", because Copilot falls
  back to a stored login when the token is invalid (§1). Rejected alternatives: no limit, as for
  other runs; the login steps for every failed check; "logged in with <variable>".
- **Recording the "not logged in" output** (changed 2026-10-08, ticket 4): the output in §1 was
  recorded with `COPILOT_GH_HOST` set to a host that has no stored login. Reason: the owner's login
  comes from the GitHub CLI, and `/logout` cannot remove it (§1). Rejected alternative: the owner
  logs out once with `/logout`, runs the check and logs in again; that removes only a `/login`
  session, and logging out of `gh` would also log out the owner's other tools.
- **Sessions are kept**: upstream asks Codex not to keep review threads (`ephemeral`). Copilot always
  keeps sessions. Read-only sessions live in the plugin-owned `COPILOT_HOME`, so they stay out of the
  user's own session list. `docs/operations.md` says how to clean them up.
- **The plugin home stays untrusted**: a folder becomes trusted only when someone runs Copilot
  interactively and accepts the trust prompt. The plugin runs Copilot only in prompt mode, so its
  home never gets a trusted folder. Read-only job reports therefore show only the session id, with
  no resume command, and `docs/operations.md` warns not to start Copilot by hand
  with the plugin home. Where Copilot stores trust is not documented, so the plugin cannot check it.
- **Resume stays in one mode**: a session lives in the home of the mode that made it. `--resume-last`
  only picks a task with the same `write` value as the new run. If there is none, the error says to
  use `--fresh`. `task-resume-candidate` runs before the mode is known, so it reports the
  candidate's `write` value and does not filter. `/copilot:rescue` passes that value on: when the
  request continues a task, also with an explicit `--resume`, it tells the subagent the mode of that
  task, and the subagent adds `--write` only for a `--write` task (added 2026-10-09, ticket 6;
  rejected alternatives: no hint, so the resume fails; the companion takes the mode from the resumed
  job, which would ignore an explicit `--write`).
- **Type check**: upstream type-checks its protocol client with generated types. Copilot has no
  generator. The port hand-writes the few event types in `scripts/lib/prompt-mode-protocol.d.ts` and
  keeps the `tsc` check with `typescript` and `@types/node` as devDependencies.

- **Process groups**: upstream `terminateProcessTree` signals the process group (`-pid`) on macOS
  and Linux, and `taskkill /T` on Windows. `kill(-pid)` signals every process in the group whose ID
  is `pid`, and that group exists only if the process with that `pid` leads it. In Node on macOS and
  Linux, `detached: true` makes the child the leader of a new process group and session, so its
  `pid` is the group ID. So on macOS and Linux every process the plugin may have to stop starts with
  `detached: true`: the background worker (as upstream), each Copilot child of `prompt-mode.mjs`,
  and the companion that the review gate starts. Each companion also handles `SIGTERM` and
  `SIGINT`: it kills its Copilot child's group, then exits. A cancel or gate timeout that stops a
  companion therefore stops its Copilot process and Copilot's own children too. Windows keeps
  `taskkill /T`, which follows the whole tree. The handlers live in `prompt-mode.mjs` and are active
  only while a Copilot child runs, a prompt run or the version check (decided 2026-10-08, ticket 4).
  After the first signal no new Copilot process starts; a start fails with "the companion is
  stopping", because the caller can go on while the stop waits (Codex review round 5). Reason: only that module holds the
  child, and Principle III lets no other module import it. They exit with 143 for `SIGTERM` and 130
  for `SIGINT`. Rejected alternative: handlers in the companion script, which would need the child
  from the transport helper.
- **Limit of stopping a job** (decided 2026-10-08, after Copilot PR review): cancel, the gate and
  `SessionEnd` stop the companion, the Copilot process and every process in their process groups
  (the tree with `taskkill /T` on Windows). On macOS and Linux, a program that a `--write` task
  deliberately detaches (for example with `setsid` or a detached Node child) leaves those groups and
  is not stopped. On Windows, `taskkill /T` follows the parent chain, so a detached child is stopped
  while its parent still runs; a child whose parent has already exited is not. The
  README says so, next to the best-effort sandbox. Rejected alternative: tracking every descendant
  by polling the process table, which is different on each system and races with short-lived
  processes.
- **Stopping a job**: `terminateProcessTree` changes in two ways (correctness, spec SC-007).
  - If the group signal finds no group (`ESRCH`), it signals the process itself. A companion that
    Claude's Bash tool started (a foreground or Bash-background review) is not a group leader, and
    upstream returns without signalling it. Any other group signal error (such as `EPERM`, which
    means no process in the group could be signalled) is thrown, not hidden (added 2026-10-08, PR
    review; upstream then tries the process and can report "not delivered" instead). Changed
    2026-10-09 (ticket 6, macOS CI): macOS answers `EPERM` for a group that holds an exited process
    its parent has not reaped yet, although the other members get the signal. So on macOS only (a
    group `EPERM` on other systems is still thrown), a group `EPERM` signals the leader itself: if the leader is gone, nothing is left to stop; if the leader cannot
    be signalled either, the `EPERM` is real and is thrown. While waiting, a group `EPERM` counts as
    alive only while the leader is, and a group `SIGKILL` that answers `EPERM` goes to the leader
    itself, whose own `EPERM` is thrown. Rejected alternative: throw every group `EPERM`, which
    failed a normal cancel on macOS.
  - It waits up to 5 seconds (an option, so tests can use less). If the process or its group is
    still alive, it sends `SIGKILL` to it. Windows already uses `taskkill /T /F`.
  - A pid that is not a positive integer is never signalled: `kill(0)` would signal the caller's own
    group (added 2026-10-08, PR review; upstream accepts any finite number).
  - The wait does not block the event loop, so `terminateProcessTree` returns a promise (decided
    2026-10-08, ticket 3 code review). Reason: correctness. Node reaps the caller's own exited child
    only from the event loop; until then it still answers a signal check, so a blocking wait always
    ran the full 5 seconds and then sent `SIGKILL`. A caller that stops several processes (such as
    `SessionEnd`) can also wait for all of them at once. Rejected alternative: a blocking wait, as
    upstream's synchronous function would need.
  - The job record also keeps `copilotPid`, the Copilot child's process id, set when the run starts.
    Cancel stops the job's `pid` and the `copilotPid` group, so a Copilot run whose companion was
    killed with `SIGKILL` is still stopped. It stops both at the same time (changed 2026-10-09,
    ticket 6, Ubuntu CI): one after the other, a companion and a Copilot that both outlive `SIGTERM`
    take two 5-second waits, past the 10 seconds of SC-007. Rejected alternative: the companion
    first, then Copilot.
  - Cancel first re-reads the job, marks it `cancelled` and reads its current `pid` and
    `copilotPid` in one `updateState`, and only then sends signals, as `SessionEnd` does (decided
    2026-10-08, after Copilot PR review). The worker claim and the Copilot start use the same lock,
    so a job either was claimed and started before this step (its PIDs are read) or finds itself
    cancelled and never starts. Upstream signals first and saves `cancelled` after (rejected: a job
    that starts between the two steps escapes the kill).
  - The cancelled record keeps its `pid` and `copilotPid` until their stops are done, and cancel
    clears each one only when its own stop is done (per pid added 2026-10-09, PR review). If a signal fails, or the cancel itself is stopped, `/copilot:cancel
    <job id>` can run again on that cancelled job, and pruning keeps it like an active job. Such a
    task also blocks `--resume-last` and is never a resume candidate, because its Copilot may still
    run in that session (decided 2026-10-09, ticket 6 Codex review rounds 1 to 3; correctness).
    The same holds for a run whose own stop of Copilot failed (for example the kill after `result`):
    every normal final status write clears `copilotPid`, but a run that ends because Copilot could
    not be stopped keeps it, with status `failed`. Cancel then stops that Copilot and leaves the job
    `failed` (added 2026-10-09, Codex review round 5). Rejected alternative: clear the pids in the
    locked step, which leaves a live Copilot that no later cancel can find.
  - Cancel matches an explicit job reference against all jobs first (exact id, then a unique
    prefix), then refuses a matched job that is not queued or running (decided 2026-10-09, ticket 6,
    from the Copilot review of PR #15; correctness). Rejected alternative: upstream, which matches
    only active jobs, so the exact id of a finished `task-abc` cancels a running `task-abcdef`.
  - The rule for every stopper (cancel, `SessionEnd`, the review gate): stop the companion, and
    also stop the `copilotPid` of its job record itself. Never rely only on the companion's `SIGTERM`
    handler, because the companion can be killed before the handler finishes. The gate finds the
    record by its run id, `stopGateRunId` (changed 2026-10-11, PR review round 2; rejected
    alternative: the companion's `pid`, which can be reused; see "Gate run limit and stop").
  - The gate on its limit first stops the companion's process tree, so no new Copilot can start.
    Then it finds the job record by its run id and cancels that job as `cancel` does:
    the job becomes `cancelled` with the message "The stop-time review timed out.", its `copilotPid`
    is stopped, and each pid is cleared when its stop is done (decided 2026-10-11, ticket 7;
    correctness). Reason: the timed-out companion never writes its final status, so its record stays
    `running`. It would block every later `--resume-last`, and each later `Stop` would report it as a
    running task. Rejected alternatives: upstream, which leaves the record `running`; a plain kill of
    `copilotPid` that does not change the record.
- **Gate context folder**: the gate hook writes the patch folder (§2) and passes it to the companion
  with the internal `task` option `--context-dir <path>`. The adapter turns it into `--add-dir`. The
  hook removes the folder in a `finally` step, after success, failure or a timeout kill. The folder
  is `jobs/stop-gate-<hook pid>-<random>.patches` in the plugin's job storage, because the hook
  writes it before the companion makes its job. The hook writes and removes it with the companion's
  `withReviewPatches`, as a review does. No job record names the folder, so pruning never removes
  it: at the start of each run, also outside Git, the gate removes each `stop-gate-*` folder whose
  hook pid has ended, which a hook killed outright left behind (also outside Git added 2026-10-11,
  PR review). Outside a Git repository the context says
  that there is no diff, and the gate still runs, as upstream's does (all decided 2026-10-11,
  ticket 7 and its code review). A folder counts as outside Git only when `GIT_DIR` is not set and
  no folder above its real path holds `.git` (real path added 2026-10-11, PR review round 4: git
  looks from the real path, so a repository opened through a link must not pass as outside Git); inside, any git failure (a broken repository, unsafe ownership,
  git missing) blocks the stop, because Git's own message can be translated and so cannot tell
  these cases apart (added 2026-10-11, Codex review round 9; rejected alternative: every
  `ensureGitRepository` failure counts as outside Git, so a broken repository passes as "no diff"). Rejected alternatives: the OS temp folder, because a review writes
  only the plugin's own job files (constitution IV); a folder named by time only, which nothing
  could ever clean up; refusing the gate outside Git, which upstream does not do.
- **Gate run limit and stop** (decided 2026-10-11, ticket 7 code review; correctness): the 840 s
  count from the hook's start, so the version check and the context collection come out of them
  too. The companion leads its own process group on macOS and Linux, so a signal to the hook's
  group does not reach it. The hook therefore handles `SIGTERM` and `SIGINT` while the companion
  runs: it stops the companion and cancels its job, as on the limit, with the message "The
  stop-time review was stopped.", removes the patch folder, and exits with 143 or 130. The handlers
  stay until that cleanup ends, so a second signal during the kill wait changes nothing (added
  2026-10-11, ticket 7 Codex review round 7). The job is cancelled also when the companion's own
  stop fails, because that failure says nothing about Copilot; the reason then names both errors
  (added 2026-10-11, Codex review round 10). Rejected
  alternatives: a limit that starts when the companion starts, which can pass the 900 s timeout;
  no handler, which leaves the companion and Copilot running. When the companion ends on its own,
  the hook also cancels its job if the record still says `running` (the companion died before its
  final status write), with the message "The stop-time review's companion ended before its job
  did.", so its Copilot, in its own process group, is stopped too (added 2026-10-11, ticket 7
  Codex review round 5). With the gate on, an error in the gate run itself (the git context, the
  patch folder, the companion start) blocks the stop with "The stop-time Copilot review task
  failed: <error>", as a failed companion does (added 2026-10-11, Codex review round 8). Rejected
  alternative: upstream's exit 1, which Claude Code treats as a hook error that does not block, so
  the stop goes through unreviewed. A missing or unsupported Copilot still gives only a note, as
  upstream. A job state that cannot be read also gives a note that names the file, and no block,
  because whether the gate is on is then unknown (added 2026-10-11, PR review; rejected
  alternatives: upstream's silent fallback to "off"; a block, which would stop every user, also
  those who never turned the gate on). Each gate run has a random run id, which the hook passes in
  `COPILOT_COMPANION_STOP_GATE_RUN_ID`; the companion's job record keeps it as `stopGateRunId`. The
  hook finds its job by that id, with a strict state read (changed 2026-10-11, PR review round 2;
  rejected alternatives: the companion's `pid`, which can be reused, also with a title and
  `createdAt` check, which a newer gate can still match; a non-strict read, which turns an
  unreadable state into "no job"). The signal handlers are installed before the companion starts,
  so a signal at any moment stops it (PR review round 2). `main` takes the run limit as an option,
  so a test can run the whole hook in a child process.
- **The gate's companion counts from the hook's start** (decided 2026-10-11, ticket 7 Codex review
  round 1; correctness): a session can end while the gate hook still collects the context, and the
  companion that the hook starts after that would pass the closed-session check, which compares
  `closedAt` with the companion's own start. So the hook passes its own start time in
  `COPILOT_COMPANION_LAUNCHED_AT`, and the check uses the earlier of the two times. Rejected
  alternative: the hook reads `closedSessions` before it starts the companion, which leaves a gap
  between the read and the companion's job creation.
- **Workspace when git fails** (decided 2026-10-11, ticket 7 PR review round 5; correctness):
  `resolveWorkspaceRoot` falls back to the nearest folder above the real path that holds `.git`
  when git fails, and only then to the working folder. The state folder is keyed by the workspace,
  and setup saves the gate setting under the repository root. Upstream falls back to the working
  folder, so with git broken and Claude in a subfolder, the gate read a fresh default ("off") and
  `SessionEnd` closed the session in an unrelated state file. Rejected alternative: upstream's
  fallback. The gate's outside-Git check uses the same `findGitMarkerRoot`. A `.git` entry counts
  even when it is a link whose target is gone (`lstat`, not `existsSync`, which follows links), so
  a broken repository is never taken for a plain folder (added 2026-10-11, PR review round 6).
- **The gate's job is never resumed** (decided 2026-10-11, ticket 7 code review; correctness): the
  gate runs as a read-only task titled "Copilot Stop Gate Review". Its session reviews Claude's
  turn, so `--resume-last`, `task-resume-candidate` and `findLatestTaskThread` skip a job with a
  `stopGateRunId`, and a running gate job does not count as a running task for `--resume-last`
  (added 2026-10-11, PR review). The title alone does not mark a gate job, because the companion
  sets it for any prompt that holds the gate's marker sentence, which a user's own task can quote
  (changed 2026-10-11, PR review round 2). Rejected alternative: upstream, where the gate's job can become the task
  that `/copilot:rescue --resume` continues.
- **Reading a prompt from stdin** (decided 2026-10-11, ticket 7 code review and PR review;
  correctness): `readStdinIfPiped` checks for a terminal with `tty.isatty(0)`, and reads with
  `readStdinSync`, which waits 10 ms and reads again on `EAGAIN`. The two hooks read their input
  the same way. Upstream reads `process.stdin.isTTY`, which opens `process.stdin`, and then
  `readFileSync(0)`. A pipe from a Node parent can be non-blocking, on macOS also when
  `process.stdin` was never opened (seen on macOS CI), and `readFileSync(0)` then fails with
  `EAGAIN` when the parent has not written everything yet. The gate's prompt and its hook input
  both hold Claude's last message, so they can be large. Rejected alternative: only the
  `tty.isatty(0)` check, which macOS CI showed is not enough.
- **Background start order** (decided 2026-10-08, after Copilot PR review): `enqueueBackgroundTask`
  writes the `queued` job record, with its stored request, before it starts the worker. Then it
  stores the worker's `pid` through `updateState`, only if the job is still `queued`, so it never
  overwrites a worker that has already moved the job on. Reason: correctness. Upstream starts the
  worker first; a worker that reads the job record before it exists exits at once, and the job stays
  `queued` forever. Rejected alternative: upstream's order, kept for parity.
  If the worker cannot be started (`spawn` reports an error, or gives no `pid`), the companion marks
  the job `failed` through `updateState` with the error, so it never stays `queued`. If the worker
  started but its `pid` cannot be saved, the launch still counts: the worker claims the queued job
  and saves its own `pid` (added 2026-10-09, PR review; rejected alternative: report a failed launch
  while the worker runs the job).
  The worker claims the job inside `updateState`: only if the job is still `queued` does it set
  `running` and its own `pid`. Otherwise (cancelled or missing) it exits without running anything.
  A worker that stops with an error before its run records an outcome (an unreadable record, a
  state lock it cannot take), or whose run could not save its final status, marks its job `failed`,
  if the job is still `queued` or is `running` under its own `pid`; its output goes nowhere, so
  nothing else would (decided 2026-10-09, ticket 6 Codex review rounds 1 and 2; correctness). Rejected alternative: upstream, where such a job stays active and
  blocks every later `--resume-last` until someone cancels it.
  Cancel also changes the job inside `updateState`, so a cancel and a claim never both win. Reason:
  without the claim, a job cancelled before its worker starts would still run, even with `--write`.
  `runTrackedJob` follows the same rule (decided 2026-10-08, after Copilot PR review). Its start
  write goes through `updateState`: it creates a new foreground job, or keeps a job that this
  process claimed, but it never sets `running` on a job that is `cancelled` or gone; then it exits
  without running. Its final write (`completed` or `failed`) also happens only if the job is still
  `running`, so a finished run never overwrites a cancel. Upstream writes `running` and the final
  status unconditionally (rejected: it can revive a job that `SessionEnd` or cancel stopped).
  The progress writes of `createJobProgressUpdater` (phase, session id, turn id) follow the same
  rule: they change only a job that is still `running` (added 2026-10-08, ticket 3). Reason:
  correctness. Upstream writes them with `upsertJob`, which creates the job again if `SessionEnd`
  has removed it. Rejected alternative: upstream's `upsertJob`. A progress write that cannot take the
  state lock is skipped and does not fail the run; the job log still gets the line. The final status
  write runs outside the runner's error handling, so a failed write never turns a finished run into a
  failed one (both added 2026-10-08, ticket 3 code review). If that write fails, the error goes to
  the job log and `runTrackedJob` still returns the run's result (added 2026-10-08, PR review).
  Likewise, if the runner fails and its `failed` status cannot be saved, the caller still gets the
  runner's own error (added 2026-10-08, PR review). A progress value counts as written only
  after its write succeeds, so the next event retries it (added 2026-10-08, PR review).
- **Hook time budgets**: Claude Code stops a hook at its `hooks.json` timeout (`Stop` 900 s,
  `SessionEnd` 5 s, as upstream), and then no cleanup runs. So each hook does its work inside a
  smaller budget.
  - `Stop`: the gate's run limit is 840 s (upstream: 900 s). The other 60 s cover the kill wait,
    removing the patch folder and printing the decision. The 840 s count from the hook's start, so
    the version check and collecting the context come out of them (changed 2026-10-11, ticket 7
    code review; rejected alternative: count from the companion's start).
  - `SessionEnd`: first, inside one `updateState`, it adds the session id to `closedSessions`,
    marks all the session's queued and running jobs `cancelled`, and reads the `pid` and
    `copilotPid` of the running ones. Creating a job, claiming one and starting Copilot all happen
    inside `updateState` and are refused when the companion process started before the session's
    `closedAt`, so a job that a companion was still preparing can never start after the snapshot.
    A resumed conversation keeps its session id (`claude --resume`), but its new companions start
    after `closedAt` and are allowed. Entries stay for 30 days, with no count cap, so newer sessions
    cannot push an entry out early. Not covered: a companion paused for longer than 30 days. The worker claim and
    the Copilot start use the same lock: a companion starts Copilot only inside `updateState`,
    after it checks that its job is still `running`, and it writes `copilotPid` in that same step
    (Node returns the child's `pid` from `spawn` at once). The adapter takes a `guardStart` option
    for this: the companion passes `guardCopilotStart` from `tracked-jobs.mjs`, which calls the
    adapter's start function inside its `updateState`, so only `copilot.mjs` imports
    `prompt-mode.mjs` (added 2026-10-09, ticket 6). The check, the spawn and the save run as
    one synchronous block (synchronous file calls, as upstream `state.mjs` uses), so no signal
    handler runs inside it, and the plugin's own `SIGKILL` comes seconds after its `SIGTERM`. If the
    save fails after the spawn, the companion kills the new Copilot process tree before it reports
    the error. If that kill fails too, the error names the Copilot process id, so the user can stop
    it (added 2026-10-09, ticket 6 Codex review round 4; rejected alternative: keep the pid for a
    cancel retry, which needs the state save that has just failed). So
    every Copilot child either is in the `SessionEnd` snapshot or is never started, and a worker
    either claimed before this step or finds its job cancelled. Not covered: an outside `kill -9`
    that lands inside that block. Rejected alternative: a supervisor process that gates every
    Copilot start, which upstream does not have, for a window of a few milliseconds. Then it sends `SIGTERM` to every recorded `pid` and
    `copilotPid`, waits once, up to 2 s in total, and sends `SIGKILL` to what is still alive. The
    wait leaves 500 ms of the budget for the last update (added 2026-10-11, PR review). Last, it
    removes, through `updateState`, only job ids it captured in the first step (which ones, below),
    so a job that a resumed session starts meanwhile keeps its record. Each lock wait is limited to the time left in
    its budget. It never waits per job. The budget is 3.5 s from the start of the cleanup, inside
    the 5 s timeout, because Node's own start and a slow machine also use that time (changed
    2026-10-11, ticket 7: a held lock took 4.35 s with a 4 s budget on Windows). Rejected
    alternative: the full 5 s, which Claude Code would cut off. The last step removes the session's
    finished jobs and the jobs whose processes all stopped. Both updates also write the job file
    (`jobs/<id>.json`) of each job they change, as cancel does, so the two records agree (added
    2026-10-11, PR review round 4). That write is best effort, and all the job files of one update share
    one limit of at most 200 ms, within the cleanup budget, for the Windows retries of their reads
    and writes: the state entry is what closes the session and stops the jobs, so a job file that
    cannot be written must not stop either (Codex check of that fix; rejected alternative: a failed
    job-file write fails the whole update, so nothing is closed or stopped). A job whose stop failed keeps its
    `cancelled` record with only the pids whose stop failed, as cancel does, because a stopped pid
    can be reused (Codex review round 3), and a cancelled or failed job that already named a pid because
    an earlier stop did not finish is left as it is, so `/copilot:cancel` can stop them later (added
    2026-10-11, ticket 7 code review; correctness). The close is recorded even when the workspace
    has no `state.json` yet, because a companion may still be preparing the first job (added
    2026-10-11, ticket 7 Codex review round 2; correctness; rejected alternative: upstream's early
    return, which lets that companion start after the session ended). So every session end writes
    a small state file in the plugin's data folder. Rejected alternatives: removing every captured
    job, which loses the only record of a process that still runs; also signalling the old pids of
    an earlier failed stop, which may belong to another program by now.

- **Locked state updates** (decided 2026-10-08, after Copilot PR review): `updateState` holds a lock
  file, `state.json.lock`, for the whole read, change, save and prune. It creates the lock with an
  exclusive create (`wx`) and writes its owner into it: its `pid` and a random token. It retries for
  up to 5 seconds by default; a caller can pass a shorter limit. Then it fails with a clear error and
  changes nothing. It reclaims a lock only when
  the owner's `pid` is no longer running, never because of age alone. Reclaiming is serialized by a
  second lock, `state.json.lock.reclaim`, also created with `wx` and holding a `pid` and token. Only
  its holder reads the main lock, checks that its owner is dead, and deletes it. A new main lock can
  only appear after that delete, so the reclaimer never deletes a live lock. If the reclaim lock's
  own owner is dead, the update fails with a clear error that names the file to delete; that needs
  a process to die inside a few lines of code. A holder removes a lock only if the file still holds
  its own token. It writes `state.json` to a temp file in the same folder and
  renames it over the old file, so a reader never sees half a file. Reason: correctness. Two
  companions that save at the same time can otherwise drop each other's job, and pruning then
  deletes that job's record and log, so cancel and `SessionEnd` lose its `pid` and `copilotPid`.
  Pruning keeps every queued or running job and applies the 50-job cap to finished jobs only,
  because upstream's cap counts running jobs too and can delete a long task's record. Every writer,
  `SessionEnd` included, changes state only through `updateState` on the state it read under the
  lock, never by saving an earlier snapshot. So upstream's `saveState`, which saves a snapshot the
  caller read earlier, is not ported (decided 2026-10-08, ticket 3 code review; rejected alternative:
  a locked `saveState`, which still drops a job added after the caller's read). When the lock file
  has no readable owner (no positive integer pid and token), the timeout error says to delete it if
  no companion is running. When the main lock's owner has ended and an unreadable reclaim lock
  blocks freeing it, the error names the reclaim lock to delete instead (added 2026-10-08, PR
  review). A process
  that creates a lock but cannot write its owner removes that lock again, so it never leaves an
  unreadable one (added 2026-10-08, PR review). A session counts as closed for a companion if any
  `closedSessions` entry with its id is newer than the companion's start, so a resumed session that
  closes again is caught (added 2026-10-08, PR review).
  An update that cannot read or parse an existing `state.json` stops with an error that names the
  file and changes nothing; plain readers still fall back to the empty state, as upstream. Pruned
  jobs' files and logs are deleted only after the new `state.json` is saved, and a failed delete
  does not fail the saved update. A job that the same update adds and prunes loses its files too
  (upstream checks only the jobs read before the change; added 2026-10-08, PR review). Reason: correctness (decided 2026-10-08, ticket 3 Codex review).
  Upstream saves the empty default over a file it could not read, and deletes before it saves
  (rejected: a read error or a failed save loses job records, pids and logs). Job files
  (`jobs/<id>.json`) are also written through a temp file and a rename, and the final status write
  rebuilds a job file it cannot read (decided 2026-10-08, ticket 3 Codex review round 2; rejected:
  upstream's direct overwrite, where a failed progress write leaves a broken file that then stops
  the final write).
  Rejected alternative: keep upstream's unlocked update for parity; upstream has the same race, but
  this port relies on the job records to stop processes.
  On Windows a rename cannot replace a file that another process has open (`EPERM`), and a reader
  can miss the file during a rename (`ENOENT`). Measured on Windows 11 (2026-10-09, ticket 6): with
  one process reading `state.json` in a loop, most renames over it failed, and some reads found no
  file. So the state module retries a rename that fails with `EPERM`, `EACCES` or `EBUSY`, and a
  read that fails with one of these or with `ENOENT` while the state lock exists, for up to 2
  seconds (decided 2026-10-09, ticket 6; correctness, platform support). An update can take an
  absolute `deadline`, which also ends these retries; `SessionEnd` passes the end of its budget, so
  a held lock and a busy file together cannot push it past its 5 s timeout (added 2026-10-11,
  ticket 7 Codex review round 4; rejected alternative: a lock wait limit only). Writers replace these
  files only under the state lock, so a missing file is retried only while another process holds
  that lock, or when the file is back by the time the reader checks (the writer has finished); with
  no lock, or with the reader's own lock, the file is missing for real. Rejected alternatives: no retry, where a job fails,
  or a worker misses its job record, when `/copilot:status` reads at the same moment; readers that
  take the state lock too, where every status read writes a lock file and waits for writers.
  Without a plugin data folder (neither `COPILOT_COMPANION_PLUGIN_DATA` nor `CLAUDE_PLUGIN_DATA`;
  earlier text named only `CLAUDE_PLUGIN_DATA`, changed 2026-10-11, ticket 8 PR review; see data
  folder export), the state lives in `~/.copilot-companion/state`, owned by the user,
  as the plugin's Copilot home does (§3). On macOS and Linux, `~/.copilot-companion` is set to
  owner-only (`0700`) before each state write, also when it already exists or when
  `COPILOT_COMPANION_PLUGIN_DATA` names it, so other users cannot
  read the logs or change the recorded pids (added 2026-10-08, PR review). Decided 2026-10-08, after Copilot PR review. Reason:
  security. Upstream uses `<tmp>/codex-companion`, which another local user can create first and
  fill with job records; cancel and `SessionEnd` would then signal PIDs that user chose. Rejected
  alternative: upstream's shared temp folder.

- **Data folder export** (decided 2026-10-11, ticket 8 manual run; correctness): the
  `SessionStart` hook exports the plugin data folder to `CLAUDE_ENV_FILE` as
  `COPILOT_COMPANION_PLUGIN_DATA`, and `resolvePluginDataDir` reads that name before
  `CLAUDE_PLUGIN_DATA`. Claude Code gives each hook its own `CLAUDE_PLUGIN_DATA`, but the Bash tool
  gets the exports of every plugin's `SessionStart` hook, and the last export of a name wins. The
  Codex plugin exports `CLAUDE_PLUGIN_DATA` too. In the manual run with both plugins installed,
  `/copilot:setup --enable-review-gate` wrote the setting to the Codex plugin's folder, so the Codex
  gate blocked the stop and this plugin's gate stayed off. The hooks set the new variable from their
  own `CLAUDE_PLUGIN_DATA` first, so an export inherited from the shell that started Claude, for
  example a nested `claude`, cannot point them, or the companion they start, at another folder
  (added 2026-10-11, ticket 8 code review). A hook without `CLAUDE_PLUGIN_DATA` drops the inherited
  variable and uses the fallback folder, and `SessionStart` exports the folder it resolved, also the
  fallback (added 2026-10-11, ticket 8 Codex review round 1). The fallback folder is made
  owner-only whenever it is the resolved folder, also when the new variable names it (added
  2026-10-11, ticket 8 Codex review round 2; security). The test suite deletes the new variable,
  so tests run from a Claude session never use the real data folder. Rejected alternative:
  upstream's export of `CLAUDE_PLUGIN_DATA`, which also points the Codex companion at this plugin's
  folder when this plugin's export comes last.

## 8. Effect on the ticket split

The 8 tickets stay as planned.

- Ticket 4 holds the prompt-mode helper (the transport helper), the launcher helper and a fake CLI
  that prints JSON events. Ticket 2 adds only the fake's `--version` and `--help` answers.
- Upstream's broker files (`app-server-broker.mjs`, `broker-endpoint.mjs`, `broker-lifecycle.mjs`)
  are not ported. Each one gets a line in "Differences from the Codex plugin".
