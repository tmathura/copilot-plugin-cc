# Review rounds

## Plan review rounds

### Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI approve, 3 findings

```text
Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI approve, 3 findings

fixed: Codex: a file name cannot hold the slash of the closing tag, so the test needs a folder and a file

fixed: Codex: the check of the text after the part cannot pass for the two review prompts, which end with the closing tag

fixed: Codex: the plan does not say that the issue gets no detail and that the release is prepared before the PR

fixed: Codex: the planned sentence on data does not cover the patch files

fixed: Codex: the text on Principle IV promises too much

fixed: Copilot CLI: the check of the text after the part has a meaning only for the gate

fixed: Copilot CLI: the plan does not name the empty reading guide outside Git

fixed: Copilot CLI: no test checks the sentence on data when patch files are used

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2026-12-31, head 98797a81): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review needs-attention, 7 findings; docs check approve

```text
Code review round 1 (2026-12-31, head 98797a81): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review needs-attention, 7 findings; docs check approve

fixed: Codex: the name of the default branch stands in the instruction part of the two review prompts

fixed: Copilot CLI: the name of the default branch stands in the instruction part of the two review prompts

fixed: code-review: the name of the default branch stands in the instruction part of the two review prompts

fixed: code-review: the warning not to open a new file by its own name stands in the part that the prompt now calls data

fixed: code-review: the last message of Claude in the gate's prompt can quote text of the repo and has no tags of its own

fixed: code-review: the sentence on data does not name branch and tag names

fixed: code-review: the changelog does not name commit messages as a way in

fixed: code-review: the docs say that one limit stays, but Copilot also loads the instruction files of the repo

rejected: code-review: switch off the instruction files of the repo for a review (part of the finding above): by design: people use AGENTS.md for review rules and Copilot loads it in each run there, so the docs name the limit

rejected: code-review: a file path with a line break can add a line to the list of patch files: rare case: such a line can only name a file that Copilot may read anyway, and the prompt calls the text of the files data
```

### Code review round 2 (2026-12-31, head 7fb4c385): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 3 findings; docs check approve

```text
Code review round 2 (2026-12-31, head 7fb4c385): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 3 findings; docs check approve

fixed: Codex: the last message of Claude stands inside the task block of the gate's prompt, so a quoted closing tag of that block can seem to end it

fixed: code-review: the sentence on data does not cover a file of the repo that Copilot opens itself

fixed: code-review: the two sentences on data do not name the random tag that closes their part

rejected: code-review: a large review with a committed link to a file outside the repo gives no warning: by design: main does the same, and the docs name the limit that the view tool can follow a link in the repo and that the plugin cannot stop it
```

### Code review round 3 (2026-12-31, head 402d6c97): Codex needs-attention, 2 findings; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

```text
Code review round 3 (2026-12-31, head 402d6c97): Codex needs-attention, 2 findings; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

fixed: code-review: the sentence on data also covers a rules file that AGENTS.md or the user's focus names, so a review can ignore the project's rules

fixed: code-review: the sentence on data does not cover the lines that a search tool returns

rejected: Codex: the gate gives Copilot's explanation to Claude as the reason of a block, and it can quote the repo: by design: Claude must learn what to fix, and main and the documented form of the answer do the same

repeat: Codex: a file path with a line break can add a line to the list of patch files: same reason as round 1: rare case: such a line can only name a file that Copilot may read anyway, and the prompt calls the text of the files data
```

### Code review round 4 (2026-12-31, head 26bc97de): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

```text
Code review round 4 (2026-12-31, head 26bc97de): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

fixed: code-review: the exception for project rules lets the change under review bring a rule that excuses its own problem

fixed: code-review: the sentence names the user's focus, but /copilot:review and the gate have none

repeat: Codex: the gate gives Copilot's explanation to Claude as the reason of a block, and it can quote the repo: same reason as round 3: by design: Claude must learn what to fix, and main and the documented form of the answer do the same
```

### Code review round 5 (2026-12-31, head cb942c5c): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

```text
Code review round 5 (2026-12-31, head cb942c5c): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 2 findings; docs check approve

fixed: code-review: the exception for project rules does not name the rules of the user's focus, which the docs do

fixed: code-review: the exception does not say that project rules cannot change the form of the answer

repeat: Codex: the gate gives Copilot's explanation to Claude as the reason of a block, and it can quote the repo: same reason as round 3: by design: Claude must learn what to fix, and main and the documented form of the answer do the same

loop ended: no finding changed a requirement or a contract
```
