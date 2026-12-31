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
