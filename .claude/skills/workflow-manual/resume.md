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
   `git status --porcelain --untracked-files=all` and `git log origin/main..HEAD`, look for the open PR into `main` with
   the command of "Create or update" in `workflow-pr` (having none is fine, and one into another base does not count),
   and take the first row that fits in "Where to go on", below. A review loop whose record has an end line that counts
   is not opened again ("Resume" under "No requirement or contract change" in `REVIEW-LOOP.md`).
4. If the worktree has no `.claude/skills/workflow-common/REFERENCE.md` or no
   `.claude/skills/workflow-common/EXPORT.md`, bring them in before anything else:
   - `git status --porcelain` must be empty. If not, stop and ask.
   - Run `git fetch origin`, then `git merge origin/main`. If the merge stops on a conflict, run
     `git merge --abort`, then stop and report.
   - Check that both files now exist. If not, stop and report.
   - Do point 3 again: the merge commit starts a new review loop, after Step 5.
5. Say in one line which row fits and where you resume, for example "Resuming #12 at Step 7 (row 9): 2 commits, no
   PR yet." Then go on from that step.

## Where to go on

The first row that fits wins. `<folder>` is the planning folder of the ticket. An "entry" is one in
`<folder>/review-rounds.md` ("The record file" in `REVIEW-LOOP.md`). An untracked file that is surely not the ticket's
fits no row: name it in the report. Never run `/speckit-specify` or `/speckit-bug-assess` over a folder that has its
`spec.md` or `assessment.md` already.

| Row | State | Go on with |
| --- | --- | --- |
| 1 | A tracked file with a change that is not of the ticket or of an open merge of `origin/main`, or a changed or untracked file whose owner is not clear | Stop and ask |
| 2 | The ticket touches the plugin, and there is a commit of it or a change in a plugin file, but no planning folder | Stop and ask |
| 3 | A merge is open: `git rev-parse -q --verify MERGE_HEAD` prints a commit | When `origin/main` holds that commit: "Bring the branch up to date" in `pr-and-merge.md`, from the conflicts in its point 3 on. Any other merge: stop and ask |
| 4 | More than one code or PR round entry that is not committed, or one whose number is not one more than the newest round commit of its own kind | Stop and ask |
| 5 | Only the page (`<folder>/review.md`, or the removal of an old `review.html`) is not committed | "Spec review page" in REFERENCE.md, then read this table again |
| 6 | One code or PR round entry that is not committed | That round: finish its fixes, run its checks, and commit it as round `<k>` with the description of its loop |
| 7 | A row by mode fits (below) | The first one that fits |
| 8 | Other changes of the ticket that are not committed, or no commit of the ticket yet | Step 4 for what the issue and the plan still ask for, then Steps 5 and 6 |
| 9 | With an open PR or without one: the code review loop did not end by one of its three end conditions, or something after it asks for a new round. That is a merge commit, a new Step 4 change, a restore of the review records, or a change of the scope that this resume settled | Step 5 when the checks did not run on `HEAD`, then Step 7 |
| 10 | No open PR | Step 8 |
| 11 | An open PR, and `HEAD` is not level with the PR head ("The PR head" in `PR-REVIEW-LOOP.md`) | What is left of the round (Steps 5 and 7, or steps 5 and 6 of the PR review loop), then the push, then read this table again |
| 12 | An open PR, and `HEAD` is level with the PR head | What is left after the push: the PR body when it does not describe this head with the record of each round, and the replies. Then Step 8b, or Step 9 when the PR review loop has ended for this head |
| 13 | Anything else | Stop and ask |

**Rows by mode.** Read from the top, and only the rows of the ticket's mode and of `All`.

| Mode | State | Go on with |
| --- | --- | --- |
| All | A bug folder with `Mode: spec flow` in its `assessment.md`, also next to a spec folder | What "Mode: spec flow" in `BUG-TRIAGE.md` says: the question, or what is left of the move. Never the fix |
| All | No planning folder, no `## Plan comparison` in the issue, and no commit of the ticket | The start of Step 4: the planning mode, the blind plans, the plan |
| Bug triage | No `assessment.md` | `/speckit-bug-assess` |
| Bug triage | A result for which "Results" in `BUG-TRIAGE.md` says to stop | Stop and ask |
| Bug triage | No Constitution Check in `assessment.md` | Write it |
| Spec flow | No `spec.md` | `/speckit-specify` |
| Spec flow | One of these: an open question in `spec.md`; no `plan.md`; no `tasks.md` | The next skill in the order of "Spec Kit" in REFERENCE.md |
| Spec flow | No clean pass that counts ("Analyze until clean" in REFERENCE.md), and no commit of the ticket | `/speckit-analyze` |
| All | A planning folder, but no `## Plan comparison` in the issue, and no commit of the ticket | The comparison. The folder shows Claude's plan already, so leave out blind plans that did not run, and say so there |
| Plan mode | The plan is not there any more, and no commit of the ticket | Take the `Plan review:` line (in an older issue: `loop ended:`) out of the issue. Write the plan again from the newest hold comment of the owner's login that has it, or with none from the issue. Bring it in line with the issue as it is now, its comparison, the plan rounds and the owner's later decisions. Then review it |
| All | The plan review has not ended ("Resume" in `REVIEW-LOOP.md`), and no commit of the ticket | The next round of the plan review |
| Bug triage | An upstream port with the verdict `invalid`, and its row in `UPSTREAM.md` is not `skipped` | Step 4 |
| Bug triage | No `fix.md` | Step 4 |
| Bug triage | No `test.md` | Finish the change of the fix and its entry ("Edits" in `BUG-TRIAGE.md`), then Step 5 |
| Bug triage | `test.md` says `failed`, or `partial` with a failed check | Step 5 |
| Spec flow | A task in `tasks.md` without its tick | Step 4 |

The verdict `invalid` of an upstream port is no stop, and the rows on `fix.md` and `test.md` are not for such a port.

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
5. The ticks and the history export: Step 9, point 9, by its rules. Do this once for the issue: with its newest merged
   PR, after part 4 of that PR. Another session can still be at work on a release. So leave both for a later run, and
   give the command `/workflow-manual <n>` in the report, when all of this is true for one of the merged PRs: it raised
   the version, that version has no release, this run did not do its release run, and the merge, the run table or the
   last update of the release run record is less than 2 hours old. A table or an update that this run made itself does
   not count, and neither does a PR whose release run record has the result `failed` or `waits`: that run has ended.
   Skip the export when
   `git -C "$MAIN" grep -lF -e "- PR: [#<PR number>]" origin/main -- docs/history` prints a file. Step 1 of
   `EXPORT.md` makes no second export. When this run has no answer yet that allows a merge for this ticket, ask
   before the export starts: **Make the export PR and merge it (Recommended)** / **Skip the export**. The first answer covers the
   merge of that PR.
6. The report: Step 9, point 10.
