# workflow: manual, resume

## Resume

First check the issue against "Tickets" and fix it, as for a ticket id with no branch ("Input" in
`SKILL.md`). Keep the text of its scope lines and its folder line; only move them if needed, so that
the folder line is the last line and the scope lines are above it. A fix does not rename the branch or
the planning folder.

1. Find the branch by the number, whatever its slug. If a command fails twice, stop and report:

   ```bash
   git -C "$MAIN" fetch origin
   git -C "$MAIN" branch --list "feature/<n>-*" "bugfix/<n>-*"
   git -C "$MAIN" ls-remote --heads origin 'refs/heads/feature/<n>-*' 'refs/heads/bugfix/<n>-*'
   git -C "$MAIN" worktree list --porcelain
   ```

   The same name here and on GitHub is one branch. Leave out a branch that a merged head holds ("Input" in
   `SKILL.md`). More than one name is left: stop and ask (`workflow-auto`: Not done).
2. Invoke `workflow-branch` with the name that was found, also when it has a worktree. It takes over the
   commits that are only on GitHub, and installs and enters the worktree.
3. Find where the run stopped from `git status`, `git log origin/main..HEAD` and
   `gh pr view --json number,state,url,reviewDecision,isDraft`. Having no PR is fine. A review loop
   whose record has an end line that counts is not opened again ("Resume" under "No requirement or contract
   change" in `REVIEW-LOOP.md`). When the newest `workflow-auto: waits for the owner` comment names review
   findings, settle each one first, as "Checking review findings" in `REFERENCE.md` says: follow the owner's answer,
   and ask when there is none. "Each ticket" in `workflow-auto` says what counts as an answer. Only comments of the
   owner's login count, here too.
4. If the worktree has no `.claude/skills/workflow-common/REFERENCE.md` or no
   `.claude/skills/workflow-common/EXPORT.md`, bring them in before anything else:
   - `git status --porcelain` must be empty. If not, stop and ask.
   - Run `git fetch origin`, then `git merge origin/main`. If the merge stops on a conflict, run
     `git merge --abort`, then stop and report.
   - Check that both files now exist. If not, stop and report.
   - Do point 3 again: the merge commit starts a new review loop, after Step 5.
5. Say in one line where you resume, for example "Resuming #12 at Step 7: 2 commits, no PR yet."
   Then go on from that step. If the work touches the plugin and has no planning notes, stop and ask
   (REFERENCE.md "Planning mode").

## A merged ticket

"Input" in `SKILL.md` sends you here with the merged PRs of the ticket. The change is on `main`, and only a
part of the work after the merge can be missing. Work from the main checkout. Make no ticket branch and no
ticket worktree. Read `pr-and-merge.md` first. Then do this for each merged PR, the oldest first. Skip a part
that is done already:

1. The check of the issue: Step 9, point 4. An issue with open work ("Input") stays open.
2. Cleanup. Touch nothing when an open PR, into any base, has the branch as its head: this prints another number
   than `0` then, or fails:
   `gh pr list -R tmathura/copilot-plugin-cc --state open --head <branch> --json isCrossRepository --jq '[.[] | select(.isCrossRepository | not)] | length'`.
   Get the merged head with `git -C "$MAIN" fetch origin refs/pull/<PR number>/head`. Only when it holds the local
   tip of the branch ("Input"), remove first the worktree, if `git -C "<worktree>" status --porcelain` is empty, and then the
   local branch, if no worktree has it any more. Delete the remote branch only when
   `git -C "$MAIN" ls-remote origin "refs/heads/<branch>"` shows the head sha. Leave the rest as it is, and
   name it in the report.
3. The pull: Step 9, point 7.
4. The release run, when the PR raised the version: Step 9, point 8. "Record" and "Setup step 1" in
   `RELEASE-RECORD.md` say if a run is due. No version is run or published twice: with no release and no record
   here, first look for the run table on the PR (the query in "Table as proof" there). When there is one, the
   version ran in another checkout: claim nothing, run nothing, and report it. Do the same when there is no
   table and the PR was merged less than 2 hours ago, because another checkout can still be at work on it. A
   stop in this part ends only this part, but a public secret stops the run at once.
5. The history export: Step 9, point 9. Skip it when
   `git -C "$MAIN" grep -lF -e "- PR: [#<PR number>]" origin/main -- docs/history` prints a file. Step 1 of
   `EXPORT.md` makes no second export. When this run has no answer yet that allows a merge for this ticket, ask
   before the export starts: **Make the export PR and merge it (Recommended)** / **Skip the export**. The first answer covers the
   merge of that PR.
6. The report: Step 9, point 10.
