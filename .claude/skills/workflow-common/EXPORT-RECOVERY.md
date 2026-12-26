# workflow: history export, recovery

Read the section that `EXPORT.md` names, only when its case comes up. A step number here is a step of
"History export" in `EXPORT.md`. "Sensitive text" and "A public secret" are in `EXPORT.md` too. "The
pushed sha" is this run's last pushed commit.

## An export with an open record

After a summary, or at the start of a step that finds `<scratchpad>/export-<n>.md` with no `closed:` line. The
export is this run's. Read the record. Then look at what is really there: the hold file, the worktree, the local
branch, the remote branch (`git -C "$MAIN" ls-remote origin "refs/heads/export/<n>-history"`) and the PRs with the
lookup of "A failed PR create". Take the first case that fits:

1. The record says `public secret`: go on in "A public secret" with what is not done. The hold file is then this
   run's own. With no such line, a hold file stops the export, as in step 1.
2. The record says `failed:`: go on in "A failed export" with what is not done.
3. The PR is merged into `main`: step 12, only the parts that are not done. Look at the worktree and the branch
   apart. Do not repeat a rerun that the record names.
4. The PR is open into `main`, and its head is the last sha of the record: do steps 5 to 7 first when the
   worktree has a newer commit or a change that is not committed. Then go on at step 9.
5. No PR of any state, and the remote branch is at the last sha of the record: step 8.
6. No remote branch, and the export commit is only local: step 7, with its merged-PR lookup first.
7. A worktree with no commit of its own: enter it and install (step 2). Put it back with
   `git restore --staged --worktree -- docs/history docs/decisions/README.md` and
   `git clean -fd -- docs/history`. Then step 3.
8. Only the local branch, at the commit of `origin/main` that the record names: delete it with
   `git -C "$MAIN" branch -d "export/<n>-history"`. Then step 1, without its first sentence.
9. No worktree and no branch: step 1, without its first sentence.
10. Anything else (another sha, another base, a change outside the paths of the export): stop. Delete nothing, and
    name it in the report.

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

Step 7, when the merged-PR lookup after the first push prints anything but `0` or fails twice. Delete
this run's branch on the remote, only while it still holds this run's commit:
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
   again (step 3): it removes that raw copy (`pull-<pr>.md` under `docs/history/github/`), also when
   `main` holds it.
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
  `gh pr close <pr>`, which keeps the branch;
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
