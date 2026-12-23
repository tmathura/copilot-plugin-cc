# reviewer: Codex

A local reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `REVIEW-LOOP.md`.

## Readiness check and its fix

Find the newest installed folder once per run:

```bash
ls -d ~/.claude/plugins/cache/openai-codex/codex/*/ | sort -V | tail -1
```

If the command prints nothing, Codex is not installed. The user installs it with:
`/plugin marketplace add openai/codex-plugin-cc`, then `/plugin install codex@openai-codex`.

Then call the script with the literal folder path that was printed. Inside a ticket worktree, the
worktree guard refuses `node "$VAR"` with a computed path. Below, `$CODEX` stands for
`<printed folder>scripts/codex-companion.mjs`:

```bash
node "$CODEX" setup --json   # must say "ready": true; if not, tell the user to run /codex:setup
```

## Calls

| Review | Call |
| --- | --- |
| Blind plan | `node "$CODEX" task --prompt-file "<scratchpad>/blind-plan-<n>.md"` |
| Plan review, a plan-mode plan or a bug triage assessment | `node "$CODEX" task --prompt-file "<the prompt file>"` |
| Spec review, and other uncommitted work | `node "$CODEX" adversarial-review --wait --scope working-tree '<focus text>'` |
| Branch review, committed code | `node "$CODEX" adversarial-review --wait --scope branch --base origin/main '<focus text>'` |

`task` without `--write` is read-only, and it starts a fresh thread, so it cannot see this session.
In a working-tree review, Codex gets the converted text of a
file that a `textconv` driver shows.

## Background call

`exec node "$CODEX" <the arguments above>`, as "Background calls" in `REVIEW-LOOP.md` says.

## Wait and recover

A foreground call that hits the Bash time limit (600000 ms) can still run: the Bash tool moves it to
the background, and its job goes on. Do not start the review again. In the same checkout:

1. `node "$CODEX" status --json` lists the jobs. The job of the call is the one with its `kind` and with a
   `startedAt` in the seconds after the call began. An earlier round can have a job of the same kind.
   When no single job fits, handle the call as one that was stopped: it does not run again.
2. `node "$CODEX" status <job-id> --wait`, with the longest Bash timeout (600000 ms), waits 240 seconds at
   most. Run it again while the job is still active. "Background calls" in `REVIEW-LOOP.md` sets the
   limit: 30 minutes. A job that is still active then (also one whose process was killed) is a call
   that was stopped.
3. `node "$CODEX" result <job-id>` prints the whole answer.

A job that failed or was cancelled is a call that ended with an error
("Background calls").

## Verdict words

`approve` and `needs-attention`. A `task` call gives only the words that its prompt asks for.

## Skip records

- Not installed or not ready: the PR names it as not available, by its record name `Codex`, in the
  `Review round` line of **Review rounds**.
- No blind plan: the plan comparison says that the plan is missing, and why.

## Config folder

Codex reads its own `~/.codex` (or `CODEX_HOME`). The plugin keeps its jobs in
`~/.claude/plugins/data/codex-openai-codex/`.

## Clean-up checks

None of its own. A call that was stopped can leave a Codex process: report it as "Background calls"
in `REVIEW-LOOP.md` says.

## Outside this file

- `.specify/memory/constitution.md`, "Development workflow" (the merge rule and the export PR rule) and
  Principle II. A change there needs a new version of the constitution.
- `tests/collect-rejected.test.mjs`: the name in sample records. They stay when the reviewer is removed.
- No script and no CI job names Codex as a reviewer.
