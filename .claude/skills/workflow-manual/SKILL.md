---
name: workflow-manual
description: Run one copilot-plugin-cc ticket from the issue to the merge (plan, branch, build, test, review, PR), and its release if the plugin changed. Asks before the merge and before a release is published. Use to start new work or to go on with a ticket in copilot-plugin-cc.
argument-hint: "[issue number | new <task>]"
---

# workflow: manual

Run the steps of "Ticket workflow" in `docs/development.md`. Read that file first. It is the only copy of the rules.

`$ARGUMENTS` is an issue number, or `new` with a task. For a new task, write the issue first and show it to the owner.
For an issue that has a branch, look at the branch, the PR and the issue, and go on from there.

## Ask the owner

- to approve a new issue, and the plan of a plugin change;
- when a requirement is unclear, or the scope must change;
- before the merge, and before a release is published.

Do everything else without asking. Starting this skill allows the commits, the pushes, the PR and the export of the
ticket. When something goes wrong, find the cause and handle it. When it cannot be undone or you are not sure, ask.

## Reviewers

Start both local reviewers at the same time, in the background. `<script>` is in the newest folder of:

- Codex: `~/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs`
- Copilot CLI: `~/.claude/plugins/cache/tmathura-copilot/copilot/*/scripts/copilot-companion.mjs`

```bash
node "<script>" setup --json                                   # "ready": true
node "<script>" task --prompt-file "<file>"                    # a plan, or a review of a plan
node "<script>" adversarial-review --wait --base origin/main '<what to check>'   # the committed branch
```

Give them the plan, and ask if the work does what the plan says and nothing more.

After a push, wait in the background for the reviewers on GitHub:
`node .claude/skills/workflow-common/poll-reviews.mjs <head sha> <pr>`. The head of that file explains its exit codes.
Do not push while a review runs, because that cancels it. Read the review bodies as well as the threads.

## Report

Say what changed, what was checked and what was not, the rejected findings, and what the owner must do.
