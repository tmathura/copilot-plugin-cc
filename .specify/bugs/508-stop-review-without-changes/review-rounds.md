# Review rounds

## Plan review rounds

### Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 1 finding

```text
Plan review round 1 (2027-01-01): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 1 finding

fixed: Codex: the command files tell Claude to return stdout only, so nothing tells it to pass on the message of an empty review

fixed: Codex: the branch check does not say that it uses the full name of the default branch, and no test has a tag with that name

fixed: Codex: the plan does not say why a new folder that is a git repo of its own is no change with an explicit scope

fixed: Codex: the Constitution Check says that the check only reads, but clean filters can run, and the plan does not name the four commands that must pass

fixed: Copilot CLI: the plan does not name the four commands that must pass

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head a19377d0): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 1 finding; docs check approve

```text
Code review round 1 (2027-01-01, head a19377d0): Codex needs-attention, 1 finding; Copilot CLI approve; code-review needs-attention, 1 finding; docs check approve

fixed: code-review: with the git setting diff.relative on, a review from a subfolder is refused as empty although a file elsewhere in the repo has a change

fixed: Codex: the same finding; the fix is one shared git option, so that the choice of the scope auto is right too
```

### Code review round 2 (2027-01-01, head 0f586926): Codex needs-attention, 1 finding; Copilot CLI approve; code-review approve; docs check approve

```text
Code review round 2 (2027-01-01, head 0f586926): Codex needs-attention, 1 finding; Copilot CLI approve; code-review approve; docs check approve

rejected: Codex: with the git setting diff.ignoreSubmodules=all, a change of only a submodule pointer counts as no change: by design: the user tells git to hide such changes, and a trial shows that the review itself then reads 0 files and 0 bytes, so there is nothing to review

loop ended: no finding changed a requirement or a contract
```
