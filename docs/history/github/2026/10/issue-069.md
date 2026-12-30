---
kind: "issue"
number: 69
title: "Add a workflow-auto skill that fixes and releases tickets without stopping"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T22:18:45Z"
updated_at: "2026-12-30T22:37:46Z"
closed_at: "2026-10-14T11:25:41Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/69"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,107]
---

# Issue #69: Add a workflow-auto skill that fixes and releases tickets without stopping

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T22:18:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/69

## Problem

`/workflow-start` runs one ticket and stops to ask at several points: the planning mode, the plan and the issue, the merge, the release, and anything it is not sure of. Each question ends the turn. To fix the backlog overnight, the owner pastes a long prompt that gives the answers in advance. That prompt goes out of date each time the workflow changes. The workflow has already changed since the last one was written: the skills were renamed to `workflow-*`, existing issues now get a planning-mode question, and bug triage added new reasons to stop.

Claude plan mode cannot run unattended: `ExitPlanMode` waits for the owner to approve the plan.

Principle VI (after #68) asks a person to run the plugin by hand before each GitHub release. So an unattended run can merge plugin PRs but cannot publish their releases; they pile up until the owner does each run. Claude can do the same run with the real Copilot CLI, as it did for #12 (PR #24, "Manual run (T083)").

## Expected behaviour

- `/workflow-auto` fixes every open ticket, one at a time, from plan to merge, without asking.
- `/workflow-auto <n>` does the same for one ticket.
- `--ask-merge` makes both ask before each merge and each release, as `/workflow-start` does.
- After a merge that raises the plugin version, Claude does the release run (below) on the merge commit, posts its table on the merged PR, and publishes the release when every step passed.
- At the end, the owner gets a report: the tickets that are not done and why, then every choice the run made for the owner, so the owner can check them.

## Solution requirements

**Reuse the workflow; do not copy it.**

- Add `.claude/skills/workflow-auto/SKILL.md`. For each ticket it invokes `workflow-start` with the issue number. It does not repeat any step of `workflow-start` or a rule of `REFERENCE.md`. It only gives the answers to their questions, so later changes to the workflow apply to it too.
- In `workflow-start`, "When to ask the user" says that when `workflow-auto` runs it, the answers in `workflow-auto` replace the questions. Step 9, point 7: do the release run (`REFERENCE.md`) before **Publish**, and offer **Publish** only when every step passed.
- In `REFERENCE.md` "Commit and push rules", say that starting `workflow-auto` without `--ask-merge` gives permission to merge each PR that Step 9 finds ready, and to publish each release whose release run passed every step. In "Release", add the release run (below), once, before "Publishing".
- In `docs/development.md` "Ticket workflow", name `/workflow-auto` next to `/workflow-start`. In "Release", the run after the merge is done by the owner or by Claude, and its table is a comment on the merged PR.
- In `.specify/memory/constitution.md`, amend Principle VI: the run MUST happen on the owner's system, on the merge commit, before the GitHub release is published, done by the owner or by Claude. Keep what the run covers, the accepted risk, the failure rule and the CI rule. Raise the version to 3.0.0 (MAJOR: a person's run is no longer required).
- This ticket changes 5 hand-written files: the new skill, `workflow-start`, `REFERENCE.md`, `docs/development.md` and the constitution. The owner approved this scope on 2026-10-14, so the 3-file limit does not stop it.

**Release run.** Claude does it as in PR #24, with no new script:

- On the owner's system, with the real `claude` and `copilot` CLIs and the logins already there. Never print or store a token (Principle IV).
- Check out the merge commit in a temporary detached worktree, so the main checkout is not touched. Make a throwaway git repo with one commit, one staged change and one untracked file.
- Run the slash commands with `claude -p --plugin-dir <worktree>/plugins/copilot`. Steps that need several turns in one session call the companion directly with a fixed session id.
- The steps are what Principle VI lists: setup is ready; `review --wait` leaves the repo unchanged (`git status` and `git stash list`); `adversarial-review --wait` returns a verdict; a background task with status and result; cancel, with the child process stopped; and the review gate, both when it blocks a stop and when it lets Claude stop. Judge each step by facts where they exist (exit code, `git status`, the process is gone, the gate's block or allow decision), not only by the model's words. A step that fails on timing is run once more before it counts as failed.
- Post the table (step, pass / fail / unsure, a short note) as a comment on the merged PR.
- At the end, turn the review gate off again and remove the worktree and the throwaway repo, also after a failure.
- Every step passed: publish. A step failed: do not publish; the fix is a new ticket and patch release (Principle VI). A step Claude cannot judge is `unsure`: do not publish; the release waits for the owner.

**Answers to the questions.** `workflow-auto` has one answer for each question that `workflow-start` asks. Check this list against "When to ask the user" in `workflow-start` and the questions in `REFERENCE.md` when you build it:

| Question | Answer in `workflow-auto` |
| --- | --- |
| Planning mode | The mode that REFERENCE.md "Planning mode" picks. For Claude plan mode, do not call `EnterPlanMode`: write the plan to a scratchpad file and have Codex and Copilot review it (`task --prompt-file`). If the rule cannot pick a row: Not done. |
| Approve the plan and create the issue | Yes, for a ticket that the run found itself (see "New tickets") |
| Merge (Step 9) | Merge when Step 9 finds the PR ready. With `--ask-merge`, ask. |
| Publish the release | Do the release run. Every step passed: publish. With `--ask-merge`, ask. A step failed: create the fix ticket with `workflow-ticket`. A step is `unsure`: list the release under "For you". |
| More than 3 hand-written files | Not done, with the proposed split into tickets |
| A test would need changing, an environment problem, or a fix still fails after 3 tries | Not done |
| An unclear review finding | Not done |
| A review loop reaches its round limit | One more round. There is no cap. |
| Untracked files that this ticket did not create | Not done |
| A step skill fails | Retry once, then Not done |
| Bug triage stops (verdict `invalid`, open clarification items, fix `partial` or `not-applied`) | Not done |
| A bot reviewer's poll times out | Trigger it again and poll again. After 3 timeouts in a row for the same head: Not done. |
| The defect also exists upstream (Step 9, point 8) | List the issue and the command under "For you" in the report |
| Any other choice | The (Recommended) option, logged under "To verify" |

**Not done.** When a ticket is not done, leave its branch, worktree and PR as they are, and mark an open PR as a draft. Add it to the report, then go on with the next ticket that does not depend on it. Never end the turn to ask, except for `--ask-merge`.

**Reviews.** Use both loops in full: Codex and Copilot locally, then the bot reviewers on the PR, round after round, until each loop ends by its own rules and every CI check passes. Never change, skip or retry a test to get green. If a CI job fails in a test that the PR did not touch, rerun only that job once (`gh run rerun <run id> --failed`); if it fails again, it is a real failure. If CodeRabbit says it is rate-limited, wait the time it gives, then post `@coderabbitai review`.

**Order.** At the start, read every open issue and rank them: first anything that blocks the others, then by harm to users (everything blocked or data lost, then wrong results, then misleading messages, then cosmetic, then rare edge cases), then the smaller first. Write the order, with one line of reason each, to the report. Rank again after each ticket when tickets were created or changed.

**After each merge:**

- **New tickets.** Look at findings left for their own ticket, real problems outside the ticket's scope, CI failures the PR did not cause, and docs that no longer match. For each: search open and closed issues for a duplicate, add to a related open ticket if one exists, or else create one with `workflow-ticket` in the ticket standard. Something only suspected goes under "Watch". In the backlog run, new tickets join the queue. In a one-ticket run, they are created but not fixed.
- **Ready for the next ticket.** Check: the PR is merged and the issue is closed; the worktree is removed (list an empty folder that the OS locks); the branch is deleted locally and on the remote; `main` is pulled and clean; the CI run on `main` after the merge is green; no review thread is open. Fix what is missing before you go on.

**Report.** Keep it in `<scratchpad>/workflow-auto-report.md`, and update it after each ticket, so it survives when the conversation is summarized. Read it again after a summary. Sections, in this order:

1. Not done: for each ticket, the number, title and link; where it stopped, with its branch, worktree and PR; why, in one or two sentences; the decision the owner must make, the options and the recommendation; and the ticket it waits for.
2. To verify: each choice the run made for the owner, with the ticket and the reason.
3. For you: releases whose run has an `unsure` step, with a link to its table, and upstream reports.
4. Done: the issue, PR, merge commit, release URL and run table link if any, rounds of each loop, and rejected findings with their reasons.
5. New tickets.
6. Order (current).
7. Watch.
8. Leftover folders.

**Stop.** Stop when every open issue is merged or under "Not done". Then send a push notification ("workflow-auto finished: <n> merged, <n> not done") and end with the full report.

**Rules from the repo.** The skill follows REFERENCE.md "Shell and paths": it runs the same on macOS, Linux and Windows. It does not change the plugin, so this is not a release.

Depends on #68 (merged): without it, Principle VI forbids merging a plugin PR before the manual run.

Scope change (2026-10-14): the owner chose to let Claude do the release run and publish, in this ticket. Added the release run, the Principle VI amendment to 3.0.0, and the constitution and `docs/development.md` "Release" to the files (5, was 4). The release was "never publish"; it is now "publish when every step of the release run passed".

## Acceptance criteria

- [ ] `/workflow-auto`, `/workflow-auto <n>` and `--ask-merge` work as "Expected behaviour" says.
- [x] `workflow-auto` copies no workflow step. It gives exactly one answer for each question in `workflow-start` "When to ask the user" and in `REFERENCE.md`, and no question is left without one.
- [x] A ticket that plans with Claude plan mode is planned and reviewed without `EnterPlanMode`.
- [x] `workflow-start` and `REFERENCE.md` point to `workflow-auto` as the requirements say, and `docs/development.md` names it.
- [x] A release is published only after a release run on its merge commit passed every step, and the run's table is a comment on the merged PR. A failed step creates a fix ticket; an `unsure` step lists the release under "For you".
- [x] Principle VI allows the run by the owner or by Claude, and the constitution version is 3.0.0.
- [x] `docs/development.md` "Release" and `REFERENCE.md` describe the release run once, and `workflow-start` Step 9 uses it.
- [x] The report has the sections in the order given, with "Not done" first.
- [ ] A test run of `/workflow-auto <n>` on a small docs ticket goes from the issue to a merged PR with no question. A test run with `--ask-merge` asks before the merge.
- [x] `npm test` passes.

***

**Comment** by `tmathura`, 2026-12-30T22:37:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/69#issuecomment-8236844997

Acceptance criteria that are not met

- `/workflow-auto`, `/workflow-auto <n>` and `--ask-merge` work as "Expected behaviour" says.
  Reason: Runs with no question took place in later tickets, but no record shows that a run with `--ask-merge` was tried.
- A test run of `/workflow-auto <n>` on a small docs ticket goes from the issue to a merged PR with no question. A test run with `--ask-merge` asks before the merge.
  Reason: The two test runs were not done before the merge. Later runs merged tickets with no question, but no record shows a run with `--ask-merge`.
