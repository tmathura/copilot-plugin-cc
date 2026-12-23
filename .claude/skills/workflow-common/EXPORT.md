# workflow: history export and sensitive text

Ported from the "History export" section of tmathura/claude-runway's `REFERENCE.md` (#162).
"Reading these files" in `REFERENCE.md` says when to read this file. In this file, "Naming",
"Worktrees", "Commands" and "Commit and push rules" are sections of `REFERENCE.md`; "PR review
loop" is in `PR-REVIEW-LOOP.md`; "step 9 of the release run" is in `RELEASE-RECORD.md`; `workflow-manual`
Step 9 is in `.claude/skills/workflow-manual/pr-and-merge.md`.

## History export

The repo keeps its own history in `docs/history/` and `docs/decisions/`. What each file is, and
who writes it, is in "History" in the repo's `docs/development.md`. This section is the last
step of a ticket: the export PR. It is the one case in which a ticket has a second branch and
PR, and the constitution names its limits ("Development workflow").

**When.** After the ticket's PR is merged and its cleanup is done (`workflow-manual` Step 9,
points 4 to 6), and after its release run and its release if it is a release, whatever the result
of that run. A release that waits for the owner, or a failed release run, still gets its export,
so that the run table reaches the repo; the entry then says "not released", and a later export
refreshes it. Run every command from the main checkout unless a step names the export worktree.

**Rules.**

- The branch, the worktree, the commit subject and the PR title are in "Naming". They carry the
  ticket's own issue number.
- The export PR holds only files that `npm run history -- export` wrote. Never edit a file in
  the export worktree by hand. A fix to the command, or to a page it builds, is a hand-written
  change: it needs its own ticket.
- It has no plan, no blind plan and no local review rounds. CI must pass, and the online
  reviewers still review it ("PR review loop"). The PR body says which loops did not run and
  why, as the constitution asks.
- The merge answer of the ticket covers it ("Commit and push rules"). Do not ask again. The one
  exception: an export that `workflow-auto` runs at its start for a recovered release run, under
  `--ask-merge`, asks once before its merge, because no ticket merge answer covers it.
- An export PR is not exported itself; the command leaves it out. It knows an export PR by its
  branch, its title, its files, its head repo (this repo) and its base (`main`). It still reads
  and checks the text of an export PR, so a secret posted on one later stops the export. Its
  record is its squash commit.
- The command reads all items each time, so a ticket whose export failed, or that was merged by
  hand, is picked up by the next export.
- If the export PR cannot be made or merged, the ticket is still done. Report it. The one
  exception is a public secret: "A public secret" below.
- The files of an export do not count toward the 3-file limit of `workflow-manual` Step 4.

**Steps.**

1. **Make the worktree.** If the file `$WT_ROOT/history-hold.md` exists, make no export: a
   public secret is not cleared yet ("A public secret"). Report the hold, and leave the export for
   a run after the owner deleted the file. A ticket has one export PR at most (the constitution):
   when `gh pr list --state merged --base main --head "export/<n>-history" --json isCrossRepository --jq '[.[] | select(.isCrossRepository | not)] | length'`
   prints anything but `0`, make no export, and report it (a PR from a fork, or one into another
   branch, does not count); the next ticket's export copies what changed
   since (a run table too). If the command fails twice, make no export and report it. Otherwise
   run `git -C "$MAIN" fetch origin`. Then look at the remote first: when `git -C "$MAIN" ls-remote origin "refs/heads/export/<n>-history"` (the full ref name, so a branch whose name only ends the same is not matched)
   prints a line, the branch belongs to another run. Create nothing, delete nothing, report it,
   and leave the export for the next run. Then check the local side: when
   `git -C "$MAIN" branch --list "export/<n>-history"` prints a line, or the folder
   `$WT_ROOT/export-<n>-history` exists and is not empty, they belong to another run too: create
   nothing, delete nothing, report it, and leave the export for the next run. (An empty folder
   can stay behind on Windows after a cleanup; git uses it.) Only when neither is there, run
   `git -C "$MAIN" worktree add --no-track -b "export/<n>-history" "$WT_ROOT/export-<n>-history" origin/main`.
   When that command fails, git can have made the branch, and even the worktree, before it
   stopped (on a folder or checkout error, a folder that is there already, or a `post-checkout`
   hook that fails). If its error does not say "a branch named ... already exists", what git
   made is this run's: when `git -C "$MAIN" worktree list --porcelain` has a block with the line
   `branch refs/heads/export/<n>-history`, remove that worktree with
   `git -C "$MAIN" worktree remove --force "<the path on the block's worktree line>"` (that
   path, not `$WT_ROOT`, which Git Bash on Windows writes in another form); then, when
   `git -C "$MAIN" branch --list "export/<n>-history"` prints a line, delete it with
   `git -C "$MAIN" branch -D "export/<n>-history"`. The error "a branch named ... already
   exists" means another run made the branch in the meantime: it stays. Report the failure, and
   leave the export for the next run.
   The export worktree gets no `.env` copy.
2. **Install and enter:** `npm ci --include=dev --prefix "<worktree path>"`, then enter the
   worktree ("Worktrees").
3. **Export:**

   ```bash
   npm run history -- export --finds "<scratchpad>/export-finds-<n>-3-<k>.json"
   ```

   `<k>` counts the runs of this step, so each run has its own finds file. Add
   `--terms "$WT_ROOT/history-terms.txt"` and
   `--acknowledged "$WT_ROOT/history-acknowledged.json"` for each of the two files that exists
   ("Sensitive text", below). Right after the command returns, also on a failure, add its finds
   to the list of the run ("Sensitive text"). Handle the exit code:
   - 0: go on. If it wrote the `--finds` file, see "Sensitive text".
   - 4: a secret is public, on GitHub or in a kept copy, and no file of this run was written: "A
     public secret".
   - any other code: the export failed (below).
4. **Look at the result.** `git status --porcelain`: when it is empty, there is nothing to
   export. Leave the worktree, remove it and the branch (as in the failure rule), and report "no
   export needed". When a path outside `docs/history/` and `docs/decisions/README.md` changed,
   the export failed.
5. **Test.** Run the commands from "Commands". A failure is a failed export; it is not fixed
   here.
6. **Commit** with `workflow-commit`, the description `Export the history of #<n>` and the file
   list `docs/history` and `docs/decisions/README.md`. Its checks before the commit
   ("Sensitive text") read the staged diff.
7. **Push.** The first push uses a command that creates the remote branch only when the remote
   has none. Git then creates the branch or rejects the push in one step, so the push can never
   overwrite a branch of another run:

   ```bash
   git push --porcelain --force-with-lease=refs/heads/export/<n>-history: -u origin HEAD
   ```

   The branch is this run's only when the line for `refs/heads/export/<n>-history` in its output
   starts with `*` (a new branch). A rejected push (a `!` line that is not marked
   `[remote failure]`, below), or a line that starts with `=` (another run
   pushed the same commit first, so git made nothing), is a failed export, and the remote branch
   is not this run's. A push whose output has no line for the branch, or a `!` line marked
   `[remote failure]` (the connection dropped, and GitHub may have made the branch), is checked with `git ls-remote origin refs/heads/export/<n>-history`, run once more if it
   fails: a branch at this run's commit (`git rev-parse HEAD`) is this run's, as for `*`; no
   branch is a failed export with nothing on the remote; another commit is not this run's; a
   second failure is a failed export, with the branch named in the report. After the first
   push, run the merged-PR lookup of step 1 again: another run can have merged its export and
   deleted its branch between step 1 and this push. When it prints anything but `0`, or fails
   twice, this run's branch is not wanted: delete it on the remote, only while it still holds
   this run's commit
   (`git push --force-with-lease=refs/heads/export/<n>-history:<the pushed sha> origin :refs/heads/export/<n>-history`),
   leave the worktree with `ExitWorktree` (`keep`), remove the worktree and the local
   branch as in the failure rule, and report it.
   When step 10 or step 11 sends the export through steps 5 to 9 again, this step is
   `git push --porcelain origin HEAD:refs/heads/export/<n>-history`, which names the branch, so
   it works also when a recovered first push never recorded the upstream. Before each
   push, check for `$WT_ROOT/history-hold.md`: when it exists, take "A public secret".
   **The PR state on a later pass.** Read `gh pr view <pr> --json state,baseRefName,headRefOid`
   before and right after each later push (this one, or step 11's; after a push that failed,
   only once its `git ls-remote` check below has settled the pushed sha), and also whenever
   the run finds no open export PR into `main`: in step 8, in the PR review loop of step 9, in
   step 11's readiness checks, and before the failure rule. Anything but `OPEN` with the base
   `main` ends the run with no more pushes and no new PR; `OPEN` with another base is a failed
   export. Merged (the owner merged it by hand): a push
   after the merge may have made the deleted branch again, so delete it with the lease on the
   pushed sha (as the failure rule does) when `headRefOid` is not the pushed sha; then, with the
   base `main`, do all of step 12 for that merge (it leaves the worktree first, pulls `main` and
   checks the CI run on the merge commit), and with another base, take step 11's rule for that
   case. The report says whether the merged head is the pushed commit (then it reached `main`
   without step 10's proof) or an older one (the newer changes wait for the next export).
   Closed: a failed export. On a later pass, step 8 only edits this PR, and never creates one. A later
   push (this one, or step 11's) that fails is checked with the same `git ls-remote`, run once
   more if it fails: a branch at the commit it pushed means the push is done, and that commit is
   the pushed sha from then on. Every other result is a failed export: the commit that was there
   before (the push did not happen), no branch, another commit (not this run's), or a second
   failed `ls-remote` (the branch is named in the report).
8. **Open the PR** with `workflow-pr`. It writes the export PR body (below), and finds an open
   export PR by `gh pr list --head export/<n>-history --base main --state open`, so the closed
   PR of a failed attempt is never edited. A `gh pr create` that fails (GitHub may have made the
   PR and lost the answer) is followed by the same lookup with `--state all`, no `--base`, and
   the fields `number,state,baseRefName,headRefOid,headRepository,headRepositoryOwner`, run once
   more if it fails: exactly one PR from this repo (the head repo check of `workflow-pr`) whose
   `headRefOid` is the pushed sha is this run's PR; more than one is a failed export, with each
   named in the report. Open with the base `main`: go on as if the create had worked; any
   other state or base: "The PR state on a later pass" in step 7 applies to it. None is a failed export; a second failed lookup is a failed export, with the branch
   and a possible PR named in the report. Only this first call may create the PR; every later
   call of `workflow-pr` (a later pass, or the PR review loop) edits only this run's PR, and when
   the lookup finds no open PR, "The PR state on a later pass" in step 7 applies.
9. **Run the PR review loop** ("PR review loop"), with these changes:
   - A finding on wording that a raw copy under `docs/history/github/`, or the table in a release
     run entry, holds as its source holds it (a typo in an issue comment) is rejected by rule,
     with the reason "the text is a copy of GitHub".
   - A confirmed finding on a defect that the export made (in the command, a page, an entry
     header or field, or a raw copy that differs from its source) is a failed export (below).
     Create the ticket for the fix with `workflow-ticket` (under `workflow-auto`, "After each
     merge" approves the draft; otherwise the owner approves it, as for any new ticket), and name
     it in the report. Never fix it by hand on the export branch.
   - A finding that the copied text holds a secret or a private detail is checked. When it is
     true, nothing of it may merge, and no reply or comment names the find, its kind or its
     place. A private detail: the export failed (below); the comment that closes the PR says only
     "The export is stopped. The owner is told why."; tell the owner, and add the word to
     `$WT_ROOT/history-terms.txt`, so that the next export replaces it. A secret: "A public
     secret".
   - Steps 5 and 6 of the loop (the local review round, `code-review`) do not run, because
     no file is changed by hand: in step 11, the export itself removes the raw copy of the export
     PR.
   - A reviewer that the loop marks not available ("Wait and retry" in its file) is named
     in the PR body and does not fail the export. A poll that times out twice fails the export.
     It never starts the "Not done" steps of `workflow-auto` for the ticket, which is merged.
10. **Prove that the branch holds only generated changes,** just before the merge. First, before
    any code of the branch runs (the title repair and the command below run the branch's own
    `scripts/history.mjs`), check with git alone that the branch changes nothing else:
    `git status --porcelain` is empty, and every path that
    `git diff --name-only --no-renames -z origin/main...HEAD` lists (from the merge base, so
    a later change on `main` is not counted; with `--no-renames`, so a moved file shows its old
    path too; written to a file and read as "Sensitive text" says for `-z` lists) is under
    `docs/history/` or is `docs/decisions/README.md`. Anything else is a failed export. Then
    check the live title, and repair it and its copy, as step 11 says: else each run of this
    step copies the renamed PR again, and the steps 5 to 9 that follow never reach step 11.
    With the title set back, the export removes the PR's own copy (`pull-<pr>.md` under
    `docs/history/github/`) that an export wrote while the title was another, also when `main`
    holds it. Then:

    ```bash
    npm run history -- export --finds "<scratchpad>/export-finds-<n>-10-<k>.json" --export-base origin/main
    ```

    with the same `--terms` and `--acknowledged` options as in step 3, and its finds added to the
    list of the run. It must end with exit 0, and `git status --porcelain` must then be empty. If
    GitHub changed in the meantime, the status is not empty: do steps 5 to 9 again for the new
    files. Exit 4 is "A public secret"; exit 5, and any other code, is a failed export. Then
    write the body's Testing line about this step ("The export PR body"), with the checks of
    "Sensitive text" on the body.
11. **Merge** by the readiness checks and the merge points 1 to 3 of `workflow-manual` Step 9,
    with no question (see "Rules" for the one exception). An export PR that point 3 finds merged
    into another base than `main` failed, but it is merged, so the failure rule below does not
    apply: leave the worktree with `ExitWorktree` (`keep`), remove the worktree and the local
    branch as step 12 does, and report that the history is not on `main`; the next export copies
    it. The readiness checks for an export PR leave out the local
    review loop: the online reviewers' loop ended, CI passed, the state
    checks pass, and step 10 passed on the head. The live title must be the export title in
    "Naming" exactly, because a later export knows an export PR by it; if someone changed it, first
    check the live title as "Each read of GitHub text" says, then set it back with
    `gh pr edit <pr> --title '<title>'`. An export that ran while the title was another copied
    the open export PR itself (an open PR has no entry): run the export again (step 3), which
    removes that raw copy (`pull-<pr>.md` under `docs/history/github/`), also when `main` holds
    it, commit as steps 5 to 9 say (when `git status --porcelain` is empty after the export,
    because no copy had been written, skip steps 4 to 9: step 4's empty-status rule is for the
    first export only), and do step 10 again. The merge uses the checked title and
    body, as `workflow-manual` Step 9 says. Check for `$WT_ROOT/history-hold.md` right before the merge:
    when it exists, take "A public secret". When the branch is behind `main` or conflicts with
    it: run `git fetch origin` (the fetch of step 1 can be old by now), merge `origin/main`
    (`git merge --no-commit --no-ff origin/main`), take `main`'s side for each conflicted file
    (`git checkout --theirs -- <file>`; for a file that `main` deleted, `git rm -- <file>`), run
    the export again (step 3), and stage its result with
    `git add -- docs/history docs/decisions/README.md`, which also stages the files that the
    export deleted and marks each conflict as resolved. Then run the commands, read the staged
    diff, write the message file (the description `Merge origin/main`, as `workflow-commit`
    writes it) and run the checks of "Sensitive text" before a commit, with the word list, on
    the message file, the staged path names, and the staged files that differ from `main`
    (`git diff --cached --name-only -z --diff-filter=d origin/main`, read as that section says
    for `-z` lists: the export's result and the resolved conflicts; a file that only `main`
    changed is `main`'s text, public already, and is not in the list); a find stops the export
    before the commit. Commit with `git commit -F <file>`,
    check for `$WT_ROOT/history-hold.md` again (when it exists, take "A public secret"), push with
    step 7's later-pass command (`git push --porcelain origin HEAD:refs/heads/export/<n>-history`),
    and do steps 9 and 10 again on the new head. A failed merge after the one retry that
    point 1 of `workflow-manual` Step 9 gives is a failed export; it never makes the merged ticket
    Not done.
12. **Clean up:** `ExitWorktree` (`keep`), the "Cleanup" commands of `workflow-branch` for the
    export worktree and branch (its worktree may be removed with `--force`, because it holds only
    command output), then `git -C "$MAIN" pull --ff-only origin main`. Check that the CI run on
    `main` for the export's merge commit ended with `success`, as step 9 of the release run (`RELEASE-RECORD.md`) does,
    with its one rerun.

From the merge on, the export PR is a merged change like any other. A failed pull or a red CI
run on `main` follows the after-merge rules of `workflow-manual` and `workflow-auto`, not the
failure rule below.

**A failed export** (any step before the merge). Leave the worktree with `ExitWorktree`
(`keep`). Then remove only what a command of this run created, with no question about work that
was never pushed (the files are all generated, so nothing is lost):

- the worktree and the local branch, only when this run's `git worktree add` in step 1
  succeeded: `git -C "$MAIN" worktree remove --force "$WT_ROOT/export-<n>-history"` and
  `git -C "$MAIN" branch -D "export/<n>-history"`;
- the remote branch, only when this run's first push in step 7 printed the `*` line, or step
  7's `git ls-remote` check found the branch at this run's commit (an `=` line is a push that
  exits 0, but the branch is another run's);
- the PR, only when this run opened it: comment the reason (checked as "Sensitive text" says),
  then `gh pr close <pr>`, which keeps the branch. Delete the branch (with a PR or not) only
  while it holds this run's last pushed commit:
  `git push --force-with-lease=refs/heads/export/<n>-history:<the pushed sha> origin :refs/heads/export/<n>-history`.
  When the delete fails, run `git ls-remote origin "refs/heads/export/<n>-history"`. No line (with
  exit 0): the branch is already gone. A line with the commit of this run's last push that
  failed (one that step 7's check could not confirm): that push landed; delete once more with
  that commit as the lease. A line with any other commit: another run moved the branch, so it
  stays and is reported. A line with the pushed commit, or a failed `ls-remote`:
  the delete failed for another reason; try it once more, then report the branch as left.

What this run did not create is left alone and reported. Report the failure and its reason
(`workflow-manual`: the Step 9 report; `workflow-auto`: "For you"). The ticket stays done, and
the next export makes the files again.

`gh pr merge` and `gh pr close` print the live title, which can change after the check. Send
their output (stdout and stderr) to a scratchpad file, check the state with
`gh pr view <pr> --json state`, and show the file only after `scan` and a read. A secret there
takes "A public secret" for the merged ticket. The export PR's state picks the cleanup: `OPEN`
takes the steps for an open export PR (with its close); `CLOSED` or `MERGED` takes only the
steps that are left (the export worktree, the local branch, and for `CLOSED` the delete of the
remote branch with the lease above).

**The export PR body.** `workflow-pr` writes it in this shape, with no other section:

```markdown
## Problem
The history of #<n> and of each item that changed since the last export is only on GitHub.

## Change
The files that `npm run history -- export` wrote: <counts: raw copies, entries, release run
entries>, and the pages it builds. No file was changed by hand<, but the raw copy of this PR
that step 11 removed: name it when step 11 ran>.

## Testing
The commands that ran with their results. `npm run history -- export --export-base origin/main`
ended with exit 0 and changed nothing. Sensitive text: <count of new finds by kind, "reported to
the owner">, or "no new finds".

## Review rounds
This is an export PR. It holds only files that a command wrote, so it has no plan, no blind
plan and no local review rounds (constitution, "Development workflow").
PR review: <n> rounds, <state> (per online reviewer, by its record name). Rejected findings: <reviewer: finding: reason>.

Refs #<n>
```

It has `Refs #<n>`, not `Closes`: the issue is closed already. The Testing line about
`--export-base` is written after step 10 ran, by a body edit before the merge.

## Sensitive text

The repo is public and git keeps each commit for good. So no secret and no private detail may
reach a commit: not in a raw copy, an entry, a decision record, a built page, a commit message or
a PR body. What counts as a secret and as a private detail is in the constitution and in
"History" in `docs/development.md`.

- **Two checks.** The pattern check: `npm run history -- scan <file>...` (exit 1 on a find; it
  prints the kind, the file and the line, never the value). Add
  `--terms "$WT_ROOT/history-terms.txt"` when that file exists, and `--merge-message` for a
  commit message, a PR title or a PR body: it also reports the words that make GitHub skip CI
  (`[skip ci]` and the like). And a read of the text, because a plain password matches no
  pattern. `npm run history -- check` runs the pattern check on all of `docs/history/` and
  `docs/decisions/`, and `npm test` runs `check`.
- **Where the checks run.**
  - Before each commit: each staged text file (a file is text by its content, not by
    `.gitattributes`, so `review.html` is checked too), the staged path names
    (`git -c core.quotePath=false diff --cached --name-only`, written to a scratchpad file) and
    the message file. A find in `review.html` is fixed in the files it is built from, and the
    page is built again.
  - Before each text that the run writes to GitHub: an issue body or comment, a PR title, body
    or comment, a review reply, the release notes file, and the release run table. Before an
    edit, the live text is checked too.
  - Before the merge: the live PR title and body, after the last body edit. The merge passes
    that checked text: `--subject "$(cat "<subject file>")"` and `--body-file <file>`.
  - Each read of GitHub text (an issue, a review, a thread, a comment, a release run table): write the
    text to a scratchpad file with `gh ... --jq`, and run
    `scan --place <its URL> --public true` on it, with `--acknowledged` when the list exists.
  - Before a reviewer starts (a blind plan, a plan review, `task --prompt-file`, a working-tree
    or branch review): the prompt file, the focus text, and for a working-tree review what the
    reviewer gets of the changes. Below, `git` is `git -c core.quotePath=false`, so a path with
    other than ASCII letters is printed as it is. The repo has no submodules (no `.gitmodules`);
    a ticket that adds one checks its files by hand. Write to scratchpad files
    `git diff --cached --no-ext-diff --submodule=diff` and
    `git diff --no-ext-diff --submodule=diff` (the staged and the unstaged changes, also removed
    lines, and the converted text of a file that a `textconv` driver shows),
    the same two with `--no-textconv` added (the raw lines of such a file; "Calls" in each local reviewer's file says which form it gets),
    and `git status --short --untracked-files=all` (the path names). A binary file, and a file that
    `.gitattributes` marks `-diff` (such as `review.html`), shows there only as
    `Binary files ... differ`, but the reviewer still gets it, its old text too. So also check
    in full each text file (text by its content, as before a commit) among the staged copies
    (`git show :<path>` of each path from `git diff --cached --name-only -z --diff-filter=du`,
    not a submodule), the changed files on disk (`git diff --name-only -z --diff-filter=d`,
    which also lists a file with a merge conflict), the untracked files
    (`git ls-files -z --others --exclude-standard`), and the copies in the last commit
    (`git show HEAD:<path>` of each path from `git diff HEAD --name-only -z --no-renames` that
    the commit holds, deleted ones too, not a submodule): a word can come to the list after that
    commit. `-z` gives each path as it is, never in quotes, with a NUL after each: write a list
    to a scratchpad file (`git ... -z > <file>`; a git command that fails stops the check), then
    read it with `while IFS= read -r -d '' p; do ...; done < <file>`, never with `$(...)`, which
    drops the NULs and joins the names. Whether the commit holds a path, `git ls-tree -z HEAD --
    ":(literal)$p"` says (`:(literal)` reads a name that starts with `:` as a name): no output, it does not; a failed command stops the check; a `commit` entry is a
    submodule. Any other failed read stops the check too. A find on a
    removed line (`-`) is text of the last commit or of the index, not of a file: put it on the
    list with that place, and stop before the call. A secret that is pushed takes "A public
    secret"; for anything else, the owner decides. The local reviewers are outside services. A
    transcript or a memory file is never put in a prompt.
- **A find.** In text that is not on GitHub yet (a new body, a prompt, a staged file, a commit
  message): replace the value with `[removed: <kind>]`, put the find on the list, and check
  again before the write, the commit or the call. A redaction in a staged file also runs the
  Commands again (and `npm run history -- build` when a record file changed). A skip word is
  reworded. In live text on GitHub: a public secret takes "A public secret" before any edit; a
  private detail goes on the list as public, and no edit is made: the ticket waits for the owner
  (an export PR: a failed export).
- **Never print a found value:** not in chat, a commit message, a PR, an issue or a log. Say
  only its kind and where it is.
- **In an export,** the command checks the text before it writes. A private detail is replaced
  by `[removed: <kind>]` and the export goes on. A secret that is public and not acknowledged
  stops the export with exit 4, before any history file is written, because removing the text
  does not make it safe. Text that only its author sees (a draft release, a pending review or
  review comment) is checked too, and never copied: its finds have `public: false` and stop
  nothing. A find in a kept copy (an item that GitHub no longer has) is handled the same way; its
  place is the item's source on GitHub and the line in the file, and its secret is public in the
  history of `main`.
- **`--finds`** names a file outside the repo. The command writes there each find that is new:
  its kind, its place, its line in a kept copy, the SHA-256 of its value and `public`, never the
  value. `scan --place ... --finds <path>` writes the same form. Each run gets its own path, and
  right after each run returns, its finds are added to one list for the whole run,
  `<scratchpad>/sensitive-finds.md`, with kind, exact place and whether it is public.
- **Tell the owner about every new find,** with its kind and exact place, in chat. The full list
  goes to the owner at the end. The PR and the issue get only the count by kind and the words
  "reported to the owner", because the place would point to a value that may still work. Do not
  edit or delete the issue, PR or comment that holds a find; the owner decides that.
- **`$WT_ROOT/history-acknowledged.json`** is the list of the finds that the owner was told
  about (the same form as the `--finds` file; git ignores the folder). After you told the owner,
  add the new finds of a private detail to it. Add a secret only after the owner answered that
  it is revoked. A find is acknowledged only when its kind, its place, its SHA-256 and its
  `public` field are all in the list, so a new value in the same place is a new find, and a find
  that was not public is new once it is public. A find on the list is reported and holds no
  ticket again; this holds for every read of GitHub text, as in the export.
- **`$WT_ROOT/history-terms.txt`** is a list of private words on this machine, one on each line:
  a user name, a machine name, an employer, a customer, another project. The repo cannot hold
  this list. The export replaces each word with `[removed: private term]`, and `scan` and `check`
  find it. Add a word that only a read found, so that a later export cannot bring it back. A
  machine without the list copies the word again, so say in the report that the lasting fix is
  an edit of the text on GitHub, which is the owner's step.
- **A push that GitHub's push protection refuses** stops the run: "Commit and push rules".

### A public secret

Exit 4 of an export, a public secret that a read or a review finds, one in the output of
`gh pr merge` or `gh pr close`, or one that the one-time audit finds (#162). In this order:

1. Write `$WT_ROOT/history-hold.md` with the date and the kind of the find, never its value or
   its place. While it exists, no export runs, and `workflow-manual` and `workflow-auto` stop at
   their start and before each ticket.
2. Tell the owner at once, in chat and with a notification if the session can send one. Post
   nothing about it on GitHub.
3. The ticket:
   - **A merged ticket** (the find came in its export): its PR stays merged. When the export PR
     is open: `ExitWorktree` (`keep`), remove the export worktree (`--force`) and local branch
     (`-D`) from `$MAIN`, then from `$MAIN` comment only "The export is stopped. The owner is
     told why." and run `gh pr close <pr>`, which keeps the branch. Then delete the branch only
     while it holds this run's last pushed commit:
     `git push --force-with-lease=refs/heads/export/<n>-history:<the pushed sha> origin :refs/heads/export/<n>-history`;
     when the delete fails, check the branch with `git ls-remote` as the failure rule says. When the export PR is merged or closed
     (the secret was in the output of its `gh pr merge`), do only the cleanup that is left, as
     the paragraph on that output after "A failed export" says. With no export PR yet, remove
     what the run made, as for a failed export, with no comment.
   - **A ticket PR that is not merged yet:** post no comment or reply, make no edit, label,
     draft change or merge, and keep the PR, branch and worktree (`ExitWorktree` with `keep`).
4. List the ticket under "Not done" (`workflow-auto`: without its "Not done" steps 2, 3 and 5,
   and with the rest of the queue; `workflow-manual`: the Step 9 report), and stop the run.
   Name the ticket by its number and link. Give a title only after `scan` and a read of that
   title, with each find replaced by `[removed: <kind>]`, because the find can be in the title.

Only the owner deletes the hold file: after the secret is revoked and, when the text is on GitHub
or in a kept copy, after the text is gone from there or the export no longer stops on it (the
find is in `history-acknowledged.json`). For a secret that is only in the git history, the
revocation is enough. A secret that only a read found matches no pattern, so the acknowledged
list cannot clear it: its hold clears after the revocation and either the text is gone from its
source or a new pattern finds it. `workflow-manual` goes on past a hold only when the owner
confirms that the secret is revoked and that the current ticket clears the hold, for example by
adding a pattern; `workflow-auto` never goes on.
