# workflow: recovery

Read a section here only when its case comes up. "Commands", "Subagents", "Questions to the user" and
"Checking review findings" are sections of `REFERENCE.md`.

## A lost or late report

The timer of a subagent call ended first, or its report is missing. Read the call's
`agent-<task>.txt` and look for the subagent with `ListAgents`. With no such tool, or when it does
not list the subagent, ask its agent ID for the report, once: a message also wakes a subagent that
has ended. `SendMessage` and `TaskStop` take the agent ID.

Take the first case that fits. When you found it but cannot tell if it runs, take it as one that
runs.

- You cannot find it in one of these ways, or it ended and there is no file: do not retry. Stop and
  report it (`workflow-auto`: Not done).
- It runs, and its timer runs too: wait for it. After a summary, stop that timer and start a new one,
  because its end can be in the text that was dropped.
- It runs, its timer has ended, it is an implementation, and the checkout changed since the last
  output in the file: wait for it, with a new timer.
- It runs in any other case: write the reason and `closed` in the file, then stop it with
  `TaskStop`. Do not retry: a command that it started can still run and write. Stop and report it as
  a possible leftover process (`workflow-auto`: Not done).
- It ended: ask it for its report with `SendMessage`. When it gives none, check `HEAD`, the branch,
  the staged changes and the changed files as "Check the report before you use it" says, with its
  rule on a retry. Then handle the call as a step skill that fails ("Questions to the user"). The
  prompt of a retry says which part of the change is there already (compare with the first output in
  the file), and to go on from it. `/speckit-bug-fix` does not run again when `fix.md` exists
  (`BUG-TRIAGE.md`).

## A failed page build

"Spec review page" in `REFERENCE.md` gives `<folder>`, the noted HEAD and the checks of a report. A
failed build is a step skill that fails, but ask only **Retry (Recommended)** / **Abort**: a skipped
refresh would push a stale page.

Before a retry:

1. Run the first check of the report again (HEAD, the branch, and the files that status lists).
2. Put the page back as the noted HEAD has it, and touch no other file. Run
   `git ls-tree --name-only <HEAD> -- <folder>/review.html`.
   - It prints the path: run
     `git restore --source=<HEAD> --staged --worktree -- <folder>/review.html`.
   - It prints nothing: run `git rm --cached -f --ignore-unmatch -q -- <folder>/review.html`, and
     delete the file if it exists.

   If any of these commands fails, stop and report it.
3. Start again at "Before the call" in step 1 of "Spec review page".

## Missing workflow files

`workflow-manual` Resume point 4: the ticket worktree lacks a workflow file that `$MAIN` has. Bring it in
before anything else:

1. `git status --porcelain` must be empty. If not, stop and ask.
2. Run `git fetch origin`, then `git merge origin/main`. If the merge stops on a conflict, run
   `git merge --abort`, then stop and report.
3. Check that the files now exist, but for one that this branch itself deleted. If not, stop and report.
4. Do Resume point 3 again: the merge commit starts a new review loop, after Step 5.
