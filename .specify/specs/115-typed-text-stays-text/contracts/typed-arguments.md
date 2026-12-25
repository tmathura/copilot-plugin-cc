# Contract: typed arguments

## In a command file

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" <command> [<fixed options>] --args-stdin <<'COPILOT_ARGUMENTS'
$ARGUMENTS
COPILOT_ARGUMENTS
```

- The end word is in single quotes, and alone on its line with no indent.
- `status`, `result` and `cancel` hold it in a ` ```! ` block, which Claude Code runs itself.
- `review`, `adversarial-review` and `setup` hold it in text that Claude runs. A background call is the same
  command, given to the Bash tool with `run_in_background: true`; the file shows the command once and says so.

On Windows this form needs Git Bash (FR-006, FR-007).

## In the companion

- `--args-stdin` counts only as the last argument, only for the six commands, and not after a `--`. In every
  other place it is text, as today. The arguments before it stay as they are, and the split text from stdin
  comes after them.
- The companion removes one line break (LF or CRLF) at the end of the text, the one that the heredoc adds.
- An empty text, or a terminal as stdin, gives no more arguments.
- The same word inside the typed text is not an option of the companion.

## In the hook

`plugins/copilot/scripts/typed-text-hook.mjs` runs on `UserPromptExpansion` for the six commands and
rescue, with a time limit of 5 seconds. The matcher is `^copilot:(status|...)$` with the seven names, because
Claude Code reads it as a regular expression. The hook reads `command_name` (`copilot:status`) and
`command_args` from its JSON input. It ends with exit 2 and a message on stderr for the two cases of FR-005,
and with exit 0 and no output for every other text. White space around the end word on its line counts as the end word too. The end word is
`COPILOT_ARGUMENTS` for the six commands and `COPILOT_REQUEST` for rescue. An input that it cannot read, and
any other error in the hook, is refused too, because Claude Code goes on after every exit code but 2.

## In the rescue agent and the runtime skill

The routing options are on the command line (typed values as FR-009 says), and the request is the heredoc:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/copilot-companion.mjs" task [<options>] <<'COPILOT_REQUEST'
<request>
COPILOT_REQUEST
```

- The heredoc adds one line break at the end of the request.
- With no request (only `--resume`), there is no heredoc, so that `task` uses its own text to continue.
