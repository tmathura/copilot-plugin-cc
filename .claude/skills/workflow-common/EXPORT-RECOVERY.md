# workflow: history export, recovery

Read the section that `EXPORT.md` names, only when its case comes up. A step number here is a step of
"History export" in `EXPORT.md`. "Sensitive text" and "A public secret" are in `EXPORT.md` too. "The
pushed sha" is this run's last pushed commit.

## An export with an open record

A record `<scratchpad>/export-<n>.md` with no `closed:` line.

"An export commit" below is the commit of a commit, `pushing` or `pushed` line of the record. When the `HEAD` of the
worktree is in no line, its first parent is an export commit or the recorded commit of `origin/main`, and its
subject is the export subject in "Naming" or the one of "Behind main", this run made it: add its line first. A PR is
this run's when the record has its number, or when its head is an export commit.

First do this, in this order:

- Handle each open subagent call ("Subagents" in `REFERENCE.md`). Leave the export worktree if the session is in it
  (`ExitWorktree`, `keep`).
- When `export-<n>-merge.txt` or `export-<n>-close.txt` exists, its check is not done: do it (the end of "History
  export").
- When the record says `public secret` but not `owner told`, do points 1 and 2 of "A public secret". When it does
  not say `public secret`, but `$WT_ROOT/history-hold.md` exists: stop and report it. Change nothing, and leave the
  record open.
- Look for the PR with the call of "A failed PR create". When it is from this repo and its head is an export commit,
  add its number to the record. Look for the remote branch with
  `git -C "$MAIN" ls-remote origin "refs/heads/export/<n>-history"`. When one of these two calls fails twice, change
  nothing more, leave the record open, and report it.
- Below, only a PR of this run counts. When it is merged or closed and it has no output file, also none with
  `-checked` in its name, say so in the report.

Then take the first case that fits. In cases 1 to 3, the cleanup leaves a worktree or a branch that is not at an
export commit or at the recorded commit of `origin/main`: it is the one of another run. Name it in the report.

1. The record says `public secret`: "A public secret", what is not done.
2. The record says `failed:` or `no export needed`: the cleanup of "A failed export", what is not done.
3. The PR is merged, closed, or in another base than `main`: "The PR state on a later pass". For a merge into
   `main`, do only the parts of step 12 that are not done, and no second rerun that the record names.
4. The record has no line that the worktree is made: step 1, from its checks on, without its look for a record. A
   branch or a folder that they find stays, because it can be the one of another run. The new record keeps the line
   `ask before the merge` of the old one, with its answer.

For the other cases, look at the worktree first. Its path is in the block of
`git -C "$MAIN" worktree list --porcelain` that has the line `branch refs/heads/export/<n>-history`. With no such
block, or with a folder that is missing or empty, take case 8. Run the next commands in it, never in the main
checkout. Take case 8 too when none of the cases 5 to 7 fits, when its `HEAD` is not an export commit and not the
recorded commit of `origin/main`, or when no merge is open (`git rev-parse -q --verify MERGE_HEAD` prints nothing)
and `git status --porcelain` names a path that is not in `docs/history/` and is not `docs/decisions/README.md` or a
temporary file of the export next to it (`README.md.partial`, `README.md.pending`, `README.md.pending.partial`).

Then **put the worktree back**. What is not committed is only a copy that the export makes again. Delete the three
temporary files, if they are there. Run
`git add -- docs/history docs/decisions/README.md`. Then, with an open merge, run `git merge --abort`; if not, run
`git restore --staged --worktree -- docs/history docs/decisions/README.md`. When a command fails, or
`git status --porcelain` is not empty after it, take case 8.

5. The PR is open, and its head is an export commit: enter the worktree. When its `HEAD` is a newer export commit
   than the head of the PR, do the later push of step 7. Then go on at step 9.
6. No PR, and the remote branch is at an export commit: enter the worktree, do the merged-PR lookup of step 7, then
   step 8.
7. No PR and no remote branch: when the `HEAD` of the worktree is an export commit, enter it, then step 7. When it is
   the recorded commit of `origin/main`, step 2, then step 3.
8. Anything else: stop. Delete nothing, and name what is there in the report.

## A failed worktree add

Step 1. Git can have made the branch, and even the worktree, before it stopped.

- The error says "a branch named ... already exists": another run made the branch in the meantime. It
  stays.
- Any other error: what git made is this run's. When `git -C "$MAIN" worktree list --porcelain` has a
  block with the line `branch refs/heads/export/<n>-history`, remove that worktree with
  `git -C "$MAIN" worktree remove --force "<the path on the block's worktree line>"` (that path, not
  `$WT_ROOT`, which Git Bash on Windows writes in another form). Then, when
  `git -C "$MAIN" branch --list "export/<n>-history"` prints a line, delete it with
  `git -C "$MAIN" branch -D "export/<n>-history"`.

Report the failure, and leave the export for the next run.

## An unclear first push

Step 7, when the line for the branch does not start with `*`.

- A `!` line that is not marked `[remote failure]` (a rejected push), or a line that starts with `=`
  (another run pushed the same commit first): a failed export, and the remote branch is not this
  run's.
- No line for the branch, or a `!` line marked `[remote failure]`: run
  `git ls-remote origin refs/heads/export/<n>-history`, once more if it fails.
  - A branch at this run's commit (`git rev-parse HEAD`) is this run's, as for `*`: go on in step 7.
  - No branch: a failed export with nothing on the remote.
  - Another commit: a failed export, and the branch is not this run's.
  - A second failure: a failed export, with the branch named in the report.

## An export that is not wanted

Step 7, when the merged-PR lookup after the first push prints anything but `0` or fails twice. First add
`failed: not wanted` to the record. Delete this run's branch on the remote, only while it still holds this run's commit:
`git push --force-with-lease=refs/heads/export/<n>-history:<the pushed sha> origin :refs/heads/export/<n>-history`.
Leave the worktree with `ExitWorktree` (`keep`), remove the worktree and the local branch as in "A
failed export", and report it.

## A failed later push

A later push of step 7 or step 11. Run `git ls-remote origin refs/heads/export/<n>-history`, once more
if it fails. A branch at the commit it pushed: the push is done, and that commit is the pushed sha from
then on. Every other result is a failed export: the commit that was there before (the push did not
happen), no branch, another commit (not this run's), or a second failed `ls-remote` (name the branch in
the report).

## The PR state on a later pass

No more pushes and no new PR.

- **Open with another base than `main`, or closed:** a failed export.
- **Merged** (the owner merged it by hand). A push after the merge may have made the deleted branch
  again: when `headRefOid` is not the pushed sha, delete it with the lease on the pushed sha, as "A
  failed export" does. (Not when `workflow-manual` Step 9 point 3 found the merge: this run merged it.)
  Then:
  - with the base `main`, do all of step 12 for that merge. The report says whether the merged head is
    the pushed commit (then it reached `main` without step 10's proof) or an older one (the newer
    changes wait for the next export);
  - with another base, also when `workflow-manual` Step 9 point 3 finds it: the export failed, but the
    PR is merged, so "A failed export" does not apply. Leave the worktree with `ExitWorktree`
    (`keep`), remove the worktree and the local branch as step 12 does, and report that the history is
    not on `main`. The next export copies it.

## A failed PR create

Step 8. GitHub may have made the PR and lost the answer. Look with
`gh pr list --head export/<n>-history --state all --json number,state,baseRefName,headRefOid,headRepository,headRepositoryOwner`,
once more if it fails. This run's PR is the one from this repo (the head repo check of `workflow-pr`)
whose `headRefOid` is the pushed sha.

- Exactly one, open with the base `main`: go on as if the create had worked. Any other state or base:
  "The PR state on a later pass", above.
- More than one: a failed export, with each named in the report.
- None: a failed export.
- A second failed lookup: a failed export, with the branch and a possible PR named in the report.

## Title repair

Steps 10 (after its git-only check) and 11, when the live title is not the export title in "Naming".

1. Check the live title as "Each read of GitHub text" says, then set it back with
   `gh pr edit <pr> --title '<title>'`.
2. An export that ran while the title was another copied the open export PR itself. Run the export
   again with the command of step 10, which leaves a copy alone when only its time is older. It removes that
   raw copy (`pull-<pr>.md` under `docs/history/github/`), also when `main` holds it.
3. When `git status --porcelain` is empty after the export, no copy had been written: skip steps 4 to
   9 (step 4's empty-status rule is for the first export only). Otherwise commit as steps 5 to 9 say.
4. Do step 10 again.

## Behind main

Step 11, when the branch is behind `main` or conflicts with it.

1. Run `git fetch origin`, then `git merge --no-commit --no-ff origin/main`. Take `main`'s side for
   each conflicted file (`git checkout --theirs -- <file>`; for a file that `main` deleted,
   `git rm -- <file>`).
2. Run the export again (step 3), and stage its result with
   `git add -- docs/history docs/decisions/README.md`, which also stages the files that the export
   deleted and marks each conflict as resolved.
3. Run the commands, read the staged diff, and write the message file (the description
   `Merge origin/main`, as `workflow-commit` writes it).
4. Run the checks of "Sensitive text" before a commit, with the word list, on the message file, the
   staged path names, and the staged files that differ from `main`
   (`git diff --cached --name-only -z --diff-filter=d origin/main`, read as that section says for `-z`
   lists). A find stops the export before the commit.
5. Commit with `git commit -F <file>`.
6. Check for `$WT_ROOT/history-hold.md` again: when it exists, take "A public secret". Push with
   step 7's later push, with its checks of the PR state.
7. Do steps 9 and 10 again on the new head.

## A failed export

Any step before the merge. When this run opened a PR and "The PR state on a later pass" did not send you
here, read that state first (step 7). Leave the worktree with `ExitWorktree` (`keep`). Then remove only
what a command of this run created, with no question about work that was never pushed (the files are
all generated):

- the worktree and the local branch, only when this run's `git worktree add` in step 1 succeeded:
  `git -C "$MAIN" worktree remove --force "$WT_ROOT/export-<n>-history"` and
  `git -C "$MAIN" branch -D "export/<n>-history"`;
- the PR, only when this run opened it: comment the reason (checked as "Sensitive text" says), then
  `gh pr close <pr>`, with its output to `export-<n>-close.txt`, which keeps the branch. When it
  fails, check its output, then try it once more. When it fails again, leave the record open, with no `closed:`
  line, and report it;
- the remote branch (with a PR or not), only when this run's first push printed the `*` line, or the
  `git ls-remote` check of that push found the branch at this run's commit. Delete it only while it
  holds the pushed sha:
  `git push --force-with-lease=refs/heads/export/<n>-history:<the pushed sha> origin :refs/heads/export/<n>-history`.
  When the delete fails, run `git ls-remote origin "refs/heads/export/<n>-history"`:
  - no line (with exit 0): the branch is already gone;
  - the commit of this run's last push that failed (one that "A failed later push" could not
    confirm): that push landed. Delete once more with that commit as the lease;
  - any other commit: another run moved the branch. It stays and is reported;
  - the pushed sha, or a failed `ls-remote`: try the delete once more, then report the branch as left.

What this run did not create is left alone and reported.

## Output of merge and close

A secret was in the output of `gh pr merge` or `gh pr close`, or "A public secret" sent you here. The
export PR's state picks the cleanup:

- `OPEN`: the steps for an open export PR in "A public secret", with its close;
- `CLOSED` or `MERGED`: only the steps that are left: the export worktree, the local branch, and for
  `CLOSED` the delete of the remote branch with the lease ("A failed export").
