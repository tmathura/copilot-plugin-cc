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
3. Settle first each change of the scope that a `workflow-auto: waits for the owner` comment on the PR or the issue
   names ("Checking review findings" in `REFERENCE.md`). Only comments of the owner's login count, for the answer
   too ("Each ticket" in `workflow-auto`). Then find where the run stopped: read
   `git status --porcelain --untracked-files=all`, `git log origin/main..HEAD` and
   `gh pr view <n> --json number,state,url,isDraft,headRefOid` for the PR of the branch (having none is fine), and
   take the first row that fits in "Where to go on", below. A review loop whose record has an end line that counts
   is not opened again ("Resume" under "No requirement or contract change" in `REVIEW-LOOP.md`).
4. If the worktree has no `.claude/skills/workflow-common/REFERENCE.md` or no
   `.claude/skills/workflow-common/EXPORT.md`, bring them in before anything else:
   - `git status --porcelain` must be empty. If not, stop and ask.
   - Run `git fetch origin`, then `git merge origin/main`. If the merge stops on a conflict, run
     `git merge --abort`, then stop and report.
   - Check that both files now exist. If not, stop and report.
   - Do point 3 again: the merge commit starts a new review loop, after Step 5.
5. Say in one line which row fits and where you resume, for example "Resuming #12 at Step 7 (row 9): 2 commits, no
   PR yet."
   Then go on from that step. If the work touches the plugin and has no planning notes, stop and ask
   (REFERENCE.md "Planning mode").

## Where to go on

The first row that fits wins. `<folder>` is the planning folder of the ticket. An "entry" is one in
`<folder>/review-rounds.md` ("The record file" in `REVIEW-LOOP.md`). Never run `/speckit-specify` or
`/speckit-bug-assess` over a folder that has its `spec.md` or `assessment.md` already.

| Row | State | Go on with |
| --- | --- | --- |
| 1 | A change that is not committed and that you cannot place: no file of `<folder>`, not the page, and not work of this ticket | Stop and ask |
| 2 | More than one code or PR round entry that is not committed, or one whose number is not the newest one on the branch plus one | Stop and ask |
| 3 | Only `<folder>/review.html` is not committed | "Spec review page" in REFERENCE.md, then the push that was cut off: Step 8, or with an open PR step 7 of the PR review loop and its replies |
| 4 | One code or PR round entry that is not committed | That round: finish its fixes, run its checks, and commit it as round `<k>` with the description of its loop. An entry of a plan review or an analyze run is not meant here |
| 5 | The planning is not complete | The first planning row of the mode that fits, below |
| 6 | Other changes of the ticket that are not committed | Step 5, then Step 6 |
| 7 | An open PR, and `HEAD` is not level with the PR head ("The PR head" in `PR-REVIEW-LOOP.md`) | What is left of the round (Steps 5 and 7, or steps 5 and 6 of the PR review loop), then the push, then Step 8b |
| 8 | An open PR, and `HEAD` is level with the PR head | Step 8b. When the PR review loop has ended for this head: Step 9 |
| 9 | Commits of the ticket, no PR, and no code review loop that ended | Step 5 when the checks did not run on `HEAD`, then Step 7 |
| 10 | Commits of the ticket, no PR, and the code review loop ended | Step 8 |
| 11 | Anything else | Stop and ask |

**Planning rows.** The `Plan review:` line at the end of `## Plan comparison` in the issue says that the plan review
ended ("The end line" in `REVIEW-LOOP.md`).

| Mode | State | Go on with |
| --- | --- | --- |
| Bug triage | No `assessment.md` | `/speckit-bug-assess` |
| Bug triage | No Constitution Check in `assessment.md` | Write it |
| Bug triage | The Constitution Check ends with `Mode: spec flow` | The question of `BUG-TRIAGE.md` for that mode. Never the fix |
| Bug triage | No `Plan review:` line | The next round of the plan review |
| Bug triage | An upstream port with the verdict `invalid`, not committed | Step 6, with no fix and no test |
| Bug triage | No `fix.md` (not for an `invalid` port) | Step 4 |
| Bug triage | `fix.md` says `partial` or `not-applied` | Stop and ask, as `BUG-TRIAGE.md` says |
| Bug triage | No `test.md` | Finish the change of the fix and its entry ("Edits" in `BUG-TRIAGE.md`), then Step 5 |
| Bug triage | A `test.md` that does not say `verified` | Step 5 |
| Spec flow | No `spec.md` | `/speckit-specify` |
| Spec flow | No `plan.md` | `/speckit-plan` |
| Spec flow | No `tasks.md` | `/speckit-tasks` |
| Spec flow | No record of a clean pass that counts ("Analyze until clean" in REFERENCE.md), and no commit of code yet | `/speckit-analyze` |
| Spec flow | No `Plan review:` line | The next round of the plan review |
| Spec flow | A task in `tasks.md` without its tick | Step 4 |
| Plan mode | No `## Plan comparison` in the issue | Plan |
| Plan mode | No `Plan review:` line | The next round of the plan review |
| Plan mode | No commit and no change of the ticket | Step 4 |

A comparison from before that line has the line `loop ended: ...`, or commits of the ticket after it: then the plan
review ended.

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
