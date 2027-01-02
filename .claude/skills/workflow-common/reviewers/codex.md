# reviewer: Codex

A local reviewer ("Reviewers" in `REFERENCE.md`). The shared rules are in `REVIEW-LOOP.md`.

## Readiness check and its fix

Find the newest installed folder once per run:

```bash
ls -d ~/.claude/plugins/cache/openai-codex/codex/*/ | sort -V | tail -1
```

If the command prints nothing, Codex is not installed. The user installs it with:
`/plugin marketplace add openai/codex-plugin-cc`, then `/plugin install codex@openai-codex`.

Then call the script with the literal folder path that was printed, because in a ticket worktree the
worktree guard refuses `node "$VAR"`. Below, `$CODEX` stands for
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

`task` without `--write` is read-only and starts a fresh thread. In a working-tree review, Codex gets
the converted text of a file that a `textconv` driver shows.

## Background call

`exec node "$CODEX" <the arguments above>`, as "Background calls" in `REVIEW-LOOP.md` says. Start a
foreground call with `exec` too, because it can become a background call.

## Wait and recover

Do what "Wait and recover" in `REVIEW-LOOP.md` says, with `$CODEX` as its `<reviewer script>`.

## Verdict words

`approve` and `needs-attention`. A `task` call gives only the words that its prompt asks for.

## Skip records

- Not installed or not ready: the PR names it as not available, by its record name `Codex`, in the
  `Review round` line of **Review rounds**.
- No blind plan: the plan comparison says that the plan is missing, and why.

## Config folder

Codex reads its own `~/.codex` (or `CODEX_HOME`). The plugin keeps its jobs in
`~/.claude/plugins/data/codex-openai-codex/`, or in `codex-companion` in the temp folder when
`CLAUDE_PLUGIN_DATA` is not set.

## Clean-up checks

A call that was stopped can leave a Codex process: report it as "Background calls" in `REVIEW-LOOP.md` says.

**End the server of a worktree.** Codex starts a server for each folder that it works in. The server goes on after the
review, and on Windows it locks the folder. Before a worktree is removed, run this from the main checkout, with the
path of the worktree and the folder that the readiness check prints. When that check prints nothing, leave it out.

```bash
(cd "<worktree path>" && { test -f .git || { echo "No worktree here."; exit 0; }; } && node --input-type=module -e '
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
const codex = await import(pathToFileURL(process.argv[1]));
setTimeout(() => { throw new Error("A Codex server still runs."); }, 10000).unref();
let ended = 0;
for (const data of new Set([process.env.CLAUDE_PLUGIN_DATA ?? "", homedir() + "/.claude/plugins/data/codex-openai-codex", ""])) {
  process.env.CLAUDE_PLUGIN_DATA = data;
  const server = codex.loadBrokerSession(process.cwd());
  if (!server) continue;
  if (await codex.waitForBrokerEndpoint(server.endpoint, 300)) {
    await codex.sendBrokerShutdown(server.endpoint);
    while (await codex.waitForBrokerEndpoint(server.endpoint, 100)) await new Promise((r) => setTimeout(r, 200));
    codex.clearBrokerSession(process.cwd());
    ended += 1;
  }
}
console.log("Codex servers ended:", ended);
' "<printed folder>scripts/lib/broker-lifecycle.mjs")
```

- It asks Codex to end the server and uses no process number: the number in an old record can be another program now.
- It looks in each folder where Codex can keep the record, because one worktree can have more than one server.
- In a folder with no `.git` file it does nothing. Codex would find the server of the main checkout there.
- It cannot find a server with no record. Codex leaves one when a new server needs more than 2 seconds to start. Its folder
  then stays locked ("Cleanup" in `workflow-branch`).
- When it fails, go on with the cleanup, and name the failure in the report.

## Outside this file

- `.specify/memory/constitution.md`, "Development workflow" (the merge rule and the export PR rule) and
  Principle II. A change there needs a new version of the constitution.
- `tests/collect-rejected.test.mjs`: the name in sample records. They stay when the reviewer is removed.
- No script and no CI job names Codex as a reviewer.
