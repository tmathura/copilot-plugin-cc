# Review rounds

## Plan review rounds

### Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 2 findings

```text
Plan review round 1 (2026-12-31): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 2 findings

fixed: Codex: a byte that is not UTF-8 in a line of others would change

rejected: Codex: a line in exactly the form of our export inside a value of another program is removed (part of the finding above): rare case: both names belong to this plugin, a value that is escaped as the hook does it cannot hold such a line, and a reader for shell text would miss our own old copies after an apostrophe in a comment

rejected: Codex: an export that an older version glued to a line of others is not cleaned: rare case: the hook cannot tell what the line was, the copy does not grow, and the file belongs to one session

fixed: Codex: the rule to write nothing leaves a later export of the same name in another form in force

fixed: Codex: the notes do not name the comment on the upstream report and the other upstream PRs

fixed: Codex: no test for a failed read, and the four commands are not named

rejected: Copilot CLI: a line of another program in exactly the form of our export is removed: rare case: both names belong to this plugin, a value that is escaped as the hook does it cannot hold such a line, and a reader for shell text would miss our own old copies after an apostrophe in a comment

fixed: Copilot CLI: the rule to write nothing leaves a later export of the same name in another form in force
```

### Plan review round 2 (2026-12-31): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 1 finding

```text
Plan review round 2 (2026-12-31): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 1 finding

fixed: Codex: the write helper writes a string as UTF-8, so the plan must give it a buffer

fixed: Codex: the plan does not say which tests fail before the fix

fixed: Copilot CLI: the write helper writes a string as UTF-8, so the plan must give it a buffer

loop ended: no finding changed a requirement or a contract
```

## Code review rounds

### Code review round 1 (2027-01-01, head de06f406): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 1 finding; docs check 1 finding

```text
Code review round 1 (2027-01-01, head de06f406): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 1 finding; docs check 1 finding

fixed: code-review: on Windows the hook fails and writes no export while another program has the env file open

fixed: docs check: the changelog says that the variables were added again at each start and resume, and the real trial shows it only after a summary

rejected: Codex: the two exports are written one after the other, so a failed second write leaves a new session id with an old data folder: by design: main writes them one after the other too, with the same result after a failed second write, the data folder does not change within a session, and the hook still ends with an error

repeat: Copilot CLI: a line in exactly the form of our export inside a value of another program is removed: same reason as plan review round 1: rare case: both names belong to this plugin, a value that is escaped as the hook does it cannot hold such a line, and a reader for shell text would miss our own old copies after an apostrophe in a comment
```

### Code review round 2 (2027-01-01, head 34a454f1): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 2 findings; code-review 1 finding; docs check approve

```text
Code review round 2 (2027-01-01, head 34a454f1): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 2 findings; code-review 1 finding; docs check approve

fixed: Codex: an error of the temporary file can start the write in place, which empties the env file, and a second error then loses the lines of others

fixed: Copilot CLI: the write in place empties the env file, so a reader or a second error can see or leave half a file

rejected: Copilot CLI: an old export that ends in CRLF is not taken out: wrong: the hook writes only LF, the file belongs to one session, and no program that changes its line ends is known

rejected: code-review: the hook fails when another program holds the file for more than half a second and lets nobody write: by design: main fails at once in this case, so the hook is better than before, and a longer wait for two variables does not fit in the time limit of the hook
```

### Code review round 3 (2027-01-01, head 2d062d52): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 2 findings; docs check approve

```text
Code review round 3 (2027-01-01, head 2d062d52): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 2 findings; docs check approve

fixed: Copilot CLI: while the env file cannot be replaced, each run adds the same export again

fixed: code-review: while the env file cannot be replaced, the exports pile up again and nothing says so

rejected: Codex: on a full disk, an append that stops halfway leaves an open quote in the env file, and the next run does not take it out: rare case: main adds its lines in the same way and leaves the same half line on a full disk, and the env file belongs to one session

rejected: code-review: on a full disk, an append that stops halfway leaves an open quote in the env file: rare case: main adds its lines in the same way and leaves the same half line on a full disk, and the env file belongs to one session
```

### Code review round 4 (2027-01-01, head 590392f7): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 2 findings; docs check approve

```text
Code review round 4 (2027-01-01, head 590392f7): Codex needs-attention, 1 finding; Copilot CLI needs-attention, 1 finding; code-review 2 findings; docs check approve

fixed: Codex: while the env file cannot be replaced, the hook adds nothing although a later export with other spacing, or a comment, follows its own export

fixed: Copilot CLI: while the env file cannot be replaced, a later export with other spacing keeps its old value

fixed: code-review: while the env file cannot be replaced, a later change of the variable in another form wins over the hook

fixed: code-review: while the env file cannot be replaced, the hook takes a comment with its export for the export
```

### Code review round 5 (2027-01-01, head d5497e8e): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 1 finding; code-review approve; docs check approve

```text
Code review round 5 (2027-01-01, head d5497e8e): Codex needs-attention, 2 findings; Copilot CLI needs-attention, 1 finding; code-review approve; docs check approve

rejected: Codex: a replacement that works after a retry can drop lines that another program wrote in that half second: by design: Claude Code gives each hook an env file of its own, so no other program writes to it in this time, as the assessment says

rejected: Codex: the hook fails when another program lets others write to the env file but not read it: rare case: no such program is known, and the hook ends with an error that names the cause

rejected: Copilot CLI: while the env file cannot be replaced, a later line that loads another script can change the variable without its name, and the hook adds nothing: rare case: both names belong to this plugin, and the next run that can replace the file puts the export at the end again

loop ended: no finding changed a requirement or a contract
```
