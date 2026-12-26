# reviewer: Copilot CLI

A local reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `REVIEW-LOOP.md`.

## Readiness check and its fix

Find the newest installed folder once per run:

```bash
ls -d ~/.claude/plugins/cache/tmathura-copilot/copilot/*/ | sort -V | tail -1
```

If the command prints nothing, Copilot CLI is not installed. The user installs it with:
`claude plugin marketplace add tmathura/copilot-plugin-cc`, then
`claude plugin install copilot@tmathura-copilot`.

Then call the script with the literal folder path that was printed, because in a ticket worktree the
worktree guard refuses `node "$VAR"`. Below, `$COPILOT` stands for
`<printed folder>scripts/copilot-companion.mjs`:

```bash
node "$COPILOT" setup --json   # must say "ready": true; if not, tell the user to run /copilot:setup
```

## Calls

| Review | Call |
| --- | --- |
| Blind plan | `node "$COPILOT" task --prompt-file "<scratchpad>/blind-plan-<n>.md"` |
| Plan review, a plan-mode plan or a bug triage assessment | `node "$COPILOT" task --prompt-file "<the prompt file>"` |
| Spec review, and other uncommitted work | `node "$COPILOT" adversarial-review --wait --scope working-tree '<focus text>'` |
| Branch review, committed code | `node "$COPILOT" adversarial-review --wait --scope branch --base origin/main '<focus text>'` |

`task` without `--write` is read-only and starts a fresh thread. In a working-tree review, Copilot CLI
gets the raw lines of a file that a `textconv` driver converts.

## Background call

`exec node "$COPILOT" <the arguments above>`, as "Background calls" in `REVIEW-LOOP.md` says. Start a
foreground call with `exec` too, because it can become a background call.

## Wait and recover

Do what "Wait and recover" in `REVIEW-LOOP.md` says, with `$COPILOT` as its `<reviewer script>`.

## Verdict words

`approve` and `needs-attention`. A `task` call gives only the words that its prompt asks for.

## Skip records

- Not installed or not ready: the PR names it as not available, by its record name `Copilot CLI`, in the
  `Review round` line of **Review rounds**.
- No blind plan: the plan comparison says that the plan is missing, and why.

## Config folder

The plugin gives Copilot its own folder, `~/.claude/plugins/data/copilot-tmathura-copilot/copilot-home/`,
and keeps its jobs next to it.

## Clean-up checks

None of its own. A call that was stopped can leave a Copilot CLI process: report it as "Background calls"
in `REVIEW-LOOP.md` says.

## Outside this file

- `.specify/memory/constitution.md`, "Development workflow" (the merge rule and the export PR rule). A
  change there needs a new version of the constitution.
- `tests/collect-rejected.test.mjs`: the name in sample records. They stay when the reviewer is removed.
- `RELEASE.md` runs the same plugin as the product under test, not as a reviewer. It stays when the
  reviewer is removed. So does everything under `plugins/copilot/` and its tests.
- No script and no CI job names Copilot CLI as a reviewer.
