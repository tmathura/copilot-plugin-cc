# Research: Keep typed command text away from the shell

## §1 Transport

**Decision**: a heredoc with a quoted end word, read by the companion from stdin
([contracts/typed-arguments.md](contracts/typed-arguments.md)).

**Why**: bash expands nothing between the lines of such a heredoc. It needs no file and no cleanup,
and `status`, `result` and `cancel` still run at once, before Claude reads the command.

**Rejected**:

| Option | Why not |
| --- | --- |
| Claude writes the text to a file, and the companion reads it (`--args-file`; Copilot's blind plan) | It needs a file and its cleanup, and `status`, `result` and `cancel` would need a Claude turn before they run. (Claude copies the text for `review`, `adversarial-review` and `setup` in the chosen form too.) |
| A `UserPromptExpansion` hook writes the text to a file (Codex's blind plan) | A private file for each call, its cleanup, and a way to give its path to the command. The hook alone, as a check, is enough (§5) |
| `'$ARGUMENTS'` in single quotes | An apostrophe in the text ends the quotes. Claude Code has no escaping for the text |

## §2 The stdin option

**Decision**: a new last argument, `--args-stdin` (the contract gives its rules). `task` needs no new option:
with no prompt argument it reads its prompt from stdin already, unsplit.

**Why an option and not "read stdin when there is any"**: `claude -p`, a hook or a test can leave stdin open
or connected, and the companion would then wait for it.

## §3 What Claude Code does with the text (tried on 2026-12-25, Claude Code 2.1.358, Windows, Git Bash)

A small test plugin printed what it got.

- `"$ARGUMENTS"` with `$(echo RAN)` and backticks: Claude Code's own check refused the command as one that it
  cannot parse. With an allow-all permission mode there is no such check.
- A ` ```! ` block with the heredoc: the text arrived with no character changed, also several lines, `\n`,
  quotes and an empty text.
- Text that looks like a Claude Code command line (an exclamation mark and a backtick): Claude Code puts a
  backslash before the exclamation mark, and nothing ran.
- Text with three backticks, also in the middle of a line: the block ends there, so the rest of the text is
  lost. Nothing ran.
- A whole typed ` ```! ` block, in a command file with no such block of its own: the same backslash, and
  nothing ran.
- Text with a line equal to the end word: the lines after it are shell commands. Claude Code's permission check
  refused them.
- A paste of 31 lines in an interactive session: the hook and the command both got the whole text, with no
  line added, although the screen showed `[Pasted text #1 +30 lines]`.
- An end word with the session id in it does not help: `${CLAUDE_SESSION_ID}` in the typed text is replaced too.
  So Claude Code's own variables in the typed text do not arrive as typed. The plugin cannot change that.

## §4 Windows without Git Bash

Claude Code then runs these lines in PowerShell. Tried with `shell: powershell`: `status` as it is on `main`
is refused, because the command file allows only `Bash(node:*)`. So the heredoc takes nothing away there.
**Decision**: FR-006. Claude Code then says that the command needs bash. The heredoc form is
for bash only, so the other commands and rescue need Git Bash too, and the README says so (FR-007).

## §5 Text that would end the heredoc or the block early (added on 2026-12-25, plan review round 1)

**Decision**: a `UserPromptExpansion` hook checks the typed text and refuses it (FR-005). It gets the command
name and the typed text as JSON on stdin, so no shell reads the text. Tried in Claude Code 2.1.358 with a test
plugin: both texts of FR-005 were refused before the command line was built, and other text went through.

**Rejected**:

| Option | Why not |
| --- | --- |
| Only state the limit in the README | With the permission checks off, the text after the end word runs |
| `exec node ...`, so that nothing after the heredoc can run | Works in bash, but Claude Code's permission check refuses `exec` ("can run other commands") |
| `<<'END'; exit` | Works in bash, but Claude Code's permission check refuses text after the heredoc start |

**Limit**: when the hook does not run (hooks turned off, a Claude Code version without this event, a hook that
hits its time limit, or a call that Claude makes itself, see "Assumptions" in the spec), only Claude Code's own permission check is left. It refused such text in the test
of §3. So pasted text runs only when the hook and the permission checks are both off, and the text holds the
end word on its own line. Before this change, any `$(...)` was enough when the checks were off. A form with
no such limit needs the private file of §1, and then no command works when the hook is off. The changelog
does not name the version that added the event.
