# Quickstart: Keep typed command text away from the shell

1. `node --test tests/runtime-typed-arguments.test.mjs tests/commands.test.mjs tests/runtime-setup.test.mjs`
2. In a throwaway repo, with the plugin of this branch:
   `claude -p --plugin-dir <checkout>/plugins/copilot '/copilot:status $(>marker)'`. The answer says that
   there is no job `$(>marker)`, and no file `marker` exists (SC-003). The first part is the proof: before
   this change Claude Code's own check refuses the command.
3. In the same way, `/copilot:adversarial-review --wait` with a focus text that holds `$(touch marker)`: the
   review runs, and no file `marker` exists.
4. In the same way, `/copilot:rescue --wait` with a read-only question that holds `$(touch marker)`: Copilot
   answers, and no file `marker` exists.
5. In the same way, `/copilot:status` with a text of three lines, `a`, the end word and `touch marker`: the hook
   refuses it. The same for a text with three backticks in the middle of a line.
