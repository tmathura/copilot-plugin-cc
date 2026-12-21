---
kind: "issue"
number: 191
title: "Resume a ticket whose PR has merged, and stop on a closed issue"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:08Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/191"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,41]
---

# Issue #191: Resume a ticket whose PR has merged, and stop on a closed issue

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/191

## Problem

`workflow-manual` "Input" and "Resume" (`.claude/skills/workflow-manual/SKILL.md:49-89`) never read the issue's state or look for a merged PR. Two cases go wrong:

- A run that ends after `gh pr merge` but before Step 9 points 4 to 8 (cleanup, pull, release run, report) cannot be resumed. A new `/workflow-manual <n>` finds the local branch and worktree and goes on as if the work were open. It may even edit the closed issue in the "Tickets" check.
- A run on a closed issue with no branch plans it again and makes a branch.

Step 9 point 8 (`:305`) reports the issue that `Closes #<n>` closed, but nothing checks that it is closed.

Another repo with a similar workflow added a close step after the merge, and a resume that finds a merged PR goes straight to that step (2026-12-10). A closed ticket ends its run before anything is written.

## Expected behaviour

- `/workflow-manual <n>` on a closed issue with no merged PR of the ticket says so and stops. It changes nothing: no issue edit, no branch.
- `/workflow-manual <n>` when the ticket's PR has merged goes on from Step 9 point 4, from the main checkout: cleanup, pull `main`, the release run if the PR raised the version, then the report. Each part is safe to run again.
- After a merge, the run checks that the issue is closed (`gh issue view <n> --json state`). If it is open, it closes it with a comment that names the PR.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-manual` "Input" and "Resume": read `gh issue view <n> --json state` and the ticket's PRs (`gh pr list --state all` on the branch names `feature/<n>-*` and `bugfix/<n>-*`) before the "Tickets" check and before any worktree is entered.
- Step 9 point 3 or 8: the closed-issue check and the fallback close.
- The release run on resume follows `RELEASE.md` "Record". Never run a release twice.
- Say what `workflow-auto` does for such a ticket. Today it skips closed issues (`workflow-auto/SKILL.md:41`), and its start-up version check catches a release that never ran.
- #194 and #109 also edit Step 9: run them one after the other.

## Acceptance criteria

- [ ] A resume on a closed issue with no merged PR stops and changes nothing.
- [ ] A resume after a merge finishes the cleanup, the pull and a release run that is due, and creates no worktree or branch.
- [ ] After a merge, the run confirms the issue is closed, or closes it with a comment.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
