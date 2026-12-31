---
name: workflow-auto
description: Fix the open copilot-plugin-cc tickets of the owner, or one of them, from plan to merge without asking. With "new" and a task, it makes the ticket first. It skips what needs a decision of the owner, and reports it. Use only when the owner asks for an automatic run.
argument-hint: "[issue number [instructions] | new <task>] [--ask-merge]"
disable-model-invocation: true
---

# workflow: auto

Run `workflow-manual` for each ticket, and do not stop to ask. Read `docs/development.md` and the `SKILL.md` of
`workflow-manual` first.

`$ARGUMENTS`: nothing for all open tickets, an issue number for one, or `new` with a task. Text after a number is an
instruction of the owner for that ticket. With `--ask-merge`, ask before each merge and each release.

1. Take only open issues that the owner opened (`gh issue list --author @me`), because nobody reads the change before
   the merge. Leave out the ones with the label `question`, `wontfix`, `duplicate` or `invalid`.
2. Look at CI on `main`, and handle the open Dependabot PRs.
3. Start with what blocks other work, then what harms users most, then the smallest.
4. Run one ticket at a time. Merge only when the rules in `docs/development.md` allow it.
5. When only the owner can decide, leave the branch as it is, write the question on the issue, add the label
   `question`, and go on with the next ticket.
6. Export the history once, at the end.

Then report: what is merged, what is not done with the decision that it needs, the choices you made for the owner, and
anything that you noticed. When ten releases were published since the last audit, say that `/workflow-audit` is due.
