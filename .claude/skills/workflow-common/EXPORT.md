# workflow: history export and sensitive text

In this file, "Naming", "Worktrees", "Commands" and "Commit and push rules" are sections of
`REFERENCE.md`; "PR review loop" is in `PR-REVIEW-LOOP.md`; `workflow-manual` Step 9 is in
`.claude/skills/workflow-manual/pr-and-merge.md`. What to do when a step goes wrong is in
`EXPORT-RECOVERY.md`: read the section that a step names, only when its case comes up.

## History export

This section is the last step of a ticket: the export PR. "History" in `docs/development.md` says what
the files in `docs/history/` and `docs/decisions/` are.

**When.** After the ticket's PR is merged and its cleanup is done (`workflow-manual` Step 9,
points 4 to 7), after its release run and its release if it is a release, whatever the result
of that run, and after the ticks (point 9). Run every command from the main checkout unless a step names the export worktree.

**Rules.**

- The branch, the worktree, the commit subject and the PR title are in "Naming", with the ticket's own
  issue number.
- The export PR holds only files that `npm run history -- export` wrote. Never edit a file in the
  export worktree by hand. A fix to the command, or to a page it builds, needs its own ticket.
- It has no plan, no blind plan and no local review rounds. CI must pass, and the online reviewers
  still review it ("PR review loop"). The PR body says which loops did not run and why.
- The merge answer of the ticket covers it ("Commit and push rules"). Do not ask again. The one
  exception: an export that `workflow-auto` runs at its start for a recovered release run, under
  `--ask-merge`, asks once before its merge.
- An export PR is not exported itself. The command still checks its text, so a secret posted on one
  later stops the export.
- If the export PR cannot be made or merged, the ticket is still done. Report it. The next export makes
  its files. The one exception is "A public secret".
- The files of an export do not count toward the 3-file limit of `workflow-manual` Step 4.

**Steps.**

1. **Make the worktree.** When `<scratchpad>/export-<n>.md` exists, make no second export: with no
   `closed:` line, take "An export with an open record" in `EXPORT-RECOVERY.md`; with one, only report its
   result. The one exception: when it is `closed: failed` or `closed: stopped` and the owner asks for the
   export again, go on with the checks below, and write a new record over the old one. What a stopped export left
   must be gone first: name it to the owner, who removes it. Then do these checks in this order. When one of them
   says to make no export, create nothing, delete nothing, report it, and leave the export for a later run:
   - The file `$WT_ROOT/history-hold.md` exists: make no export. A public secret is not cleared yet
     ("A public secret"); the export waits until the owner deleted the file.
   - **The merged-PR lookup.** A ticket has one export PR at most. Run
     `gh pr list --state merged --base main --head "export/<n>-history" --json isCrossRepository --jq '[.[] | select(.isCrossRepository | not)] | length'`.
     It prints anything but `0`, or fails twice: make no export.
   - Run `git -C "$MAIN" fetch origin`. Then
     `git -C "$MAIN" ls-remote origin "refs/heads/export/<n>-history"` prints a line: the branch
     belongs to another run, so make no export.
   - `git -C "$MAIN" branch --list "export/<n>-history"` prints a line, or the folder
     `$WT_ROOT/export-<n>-history` exists and is not empty: they belong to another run too, so make
     no export.

   Then write the record of this export, `<scratchpad>/export-<n>.md`, with the ticket, the commit of
   `origin/main`, and `ask before the merge` when the exception in "Rules" applies (add the answer when it comes).
   A session that lost its memory in a summary goes on from it. Add a line right after each of these is done: the
   worktree is made; installed; the commit, with its sha; `pushing <sha>` before each push and `pushed <sha>` after
   it; the PR, with its number; `merged <sha>`; `CI rerun <run id>`. Before anything else that a failure or a public
   secret asks for, also before the hold file, add `failed: <reason>` or `public secret`. When step 4 finds nothing
   to export, add `no export needed` before its cleanup. Every end of the export, also a stop, writes the last line,
   after the cleanup: `closed: merged`, `closed: failed`, `closed: no export needed` or `closed: stopped, <reason>`.

   Then run
   `git -C "$MAIN" worktree add --no-track -b "export/<n>-history" "$WT_ROOT/export-<n>-history" <the recorded commit>`.
   When it fails, take "A failed worktree add" in `EXPORT-RECOVERY.md`. The export worktree gets no
   `.env` copy.
2. **Install and enter:** `npm ci --include=dev --prefix "<worktree path>"`, then enter the
   worktree ("Worktrees").
3. **Export:**

   ```bash
   npm run history -- export --finds "<scratchpad>/export-finds-<n>-3-<k>.json"
   ```

   `<k>` counts the runs of this step, so each run has its own finds file. Add
   `--terms "$WT_ROOT/history-terms.txt"` and
   `--acknowledged "$WT_ROOT/history-acknowledged.json"` for each of the two files that exists. Right
   after the command returns, also on a failure, add its finds to the list of the run ("Sensitive
   text"). Handle the exit code:
   - 0: go on. If it wrote the `--finds` file, see "Sensitive text".
   - 4: a secret is public, on GitHub or in a kept copy, and no file of this run was written: "A
     public secret".
   - any other code: the export failed (below).
4. **Look at the result.** `git status --porcelain`: when it is empty, there is nothing to export.
   Leave the worktree, remove it and the branch (as in "A failed export"), and report "no export
   needed". When a path outside `docs/history/` and `docs/decisions/README.md` changed, the export
   failed.
5. **Test.** Run the commands from "Commands". A failure is a failed export; it is not fixed here.
6. **Commit** with `workflow-commit`, the description `Export the history of #<n>` and the file
   list `docs/history` and `docs/decisions/README.md`.
7. **Push.** Before each push, check for `$WT_ROOT/history-hold.md`: when it exists, take "A public
   secret".
   - **The first push** creates the remote branch only when the remote has none, so it can never
     overwrite a branch of another run:

     ```bash
     git push --porcelain --force-with-lease=refs/heads/export/<n>-history: -u origin HEAD
     ```

     The branch is this run's when the line for `refs/heads/export/<n>-history` in its output
     starts with `*` (a new branch). For any other output, "An unclear first push" in
     `EXPORT-RECOVERY.md` says whether it is. Only when it is, go on: run the merged-PR lookup of
     step 1 again, because another run can have merged its export in the meantime. When it prints
     anything but `0`, or fails twice, take "An export that is not wanted" in `EXPORT-RECOVERY.md`.
   - **A later push** (when step 10 or step 11 sends the export through steps 5 to 9 again) is
     `git push --porcelain origin HEAD:refs/heads/export/<n>-history`. When it fails, take "A failed
     later push" in `EXPORT-RECOVERY.md`.
   - **The PR state on a later pass.** Read `gh pr view <pr> --json state,baseRefName,headRefOid`
     before and right after each later push (after one that failed, only once the pushed sha is
     settled), and also whenever the run finds no open export PR into `main`: in step 8, in the PR
     review loop of step 9, in step 11's readiness checks, and before the failure rule. `OPEN` with
     the base `main`: go on. Anything else: no more pushes and no new PR; take "The PR state on a
     later pass" in `EXPORT-RECOVERY.md`.
8. **Open the PR** with `workflow-pr`. It writes the export PR body (below). Only this first call may
   create the PR. When its `gh pr create` fails, take "A failed PR create" in `EXPORT-RECOVERY.md`.
   Every later call of `workflow-pr` (a later pass, or the PR review loop) edits only this run's PR.
   When its lookup finds no open PR, "The PR state on a later pass" in step 7 applies.
9. **Run the PR review loop** ("PR review loop"), with these changes:
   - A finding on wording that a raw copy under `docs/history/github/`, or the table in a release
     run entry, holds as its source holds it (a typo in an issue comment) is rejected by rule,
     with the reason "the text is a copy of GitHub". A finding that asks for other work is rejected too: an export PR
     holds only files that the command wrote.
   - A confirmed finding on a defect that the export made (in the command, a page, an entry
     header or field, or a raw copy that differs from its source) is a failed export (below).
     Create the ticket for the fix with `workflow-ticket` (under `workflow-auto`, "After each
     merge" approves the draft; otherwise the owner approves it), and name it in the report.
   - A finding that the copied text holds a secret or a private detail is checked. When it is
     true, nothing of it may merge, and no reply or comment names the find, its kind or its
     place. A secret: "A public secret". A private detail: the export failed (below); the comment
     that closes the PR says only "The export is stopped. The owner is told why."; tell the owner,
     and add the word to `$WT_ROOT/history-terms.txt`, so that the next export replaces it.
   - Steps 5 and 6 of the loop (the local review round, `code-review`) do not run.
   - No round makes a record commit: its record goes only into the PR body, and `<k>` counts the records there.
   - A reviewer that the loop marks not available ("Wait and retry" in its file), such as a CodeRabbit
     that has used up its free reviews, is named in the PR body and does not fail the export. A poll that
     times out twice fails the export. It never starts the "Not done" steps of `workflow-auto` for the
     ticket, which is merged.
10. **Prove that the branch holds only generated changes,** just before the merge:
    - First, before any code of the branch runs, check with git alone: `git status --porcelain` is
      empty, and every path that `git diff --name-only --no-renames -z origin/main...HEAD` lists
      (written to a file and read as "Sensitive text" says for `-z` lists) is under `docs/history/`
      or is `docs/decisions/README.md`. Anything else is a failed export.
    - Then check the live title as step 11 says. When it is not the export title, do "Title repair"
      in `EXPORT-RECOVERY.md` before you go on.
    - Then run this, with the same `--terms` and `--acknowledged` options as in step 3, and add its
      finds to the list of the run:

      ```bash
      npm run history -- export --finds "<scratchpad>/export-finds-<n>-10-<k>.json" --export-base origin/main
      ```

      It must end with exit 0, and `git status --porcelain` must then be empty. If GitHub changed in
      the meantime, the status is not empty: do steps 5 to 9 again for the new files. Exit 4 is "A
      public secret"; exit 5, and any other code, is a failed export.
    - Then write the body's Testing line about this step ("The export PR body"), with the checks of
      "Sensitive text" on the body.
11. **Merge** by the readiness checks and the merge points 1 to 3 of `workflow-manual` Step 9, with
    no question (see "Rules" for the one exception). The readiness checks leave out the local review
    loop: the online reviewers' loop ended, CI passed, the state checks pass, and step 10 passed on
    the head. When "Wait for CI" there ends with any result but "passed", the
    export failed. Its one rerun is allowed. Ask nothing and fix nothing. A branch that is behind `main` takes
    "Behind main" (below). An export makes no empty commit for a missing CodeQL scan.
    - The live title, checked as "Each read of GitHub text" says, must be the export title in
      "Naming" exactly, because a later export knows an export PR by it. If not, do "Title repair" in
      `EXPORT-RECOVERY.md`.
    - Check for `$WT_ROOT/history-hold.md` right before the merge: when it exists, take "A public
      secret".
    - When the branch is behind `main` or conflicts with it, do "Behind main" in
      `EXPORT-RECOVERY.md`.
    - When point 3 finds the PR merged into another base than `main`, take "The PR state on a later
      pass" in `EXPORT-RECOVERY.md`.
    - A failed merge after the one retry that point 1 of `workflow-manual` Step 9 gives is a failed
      export; it never makes the merged ticket Not done.
12. **Clean up:** `ExitWorktree` (`keep`), the "Cleanup" commands of `workflow-branch` for the
    export worktree and branch (its worktree may be removed with `--force`), then
    `git -C "$MAIN" pull --ff-only origin main`. Check that the CI run on `main` for the export's
    merge commit ended with `success`, as "Step 9 of the release run" in `RELEASE-RECORD.md` does, with its
    one rerun. For a red run, `workflow-auto` takes "A red CI run on `main`" there.

From the merge on, the export PR is a merged change like any other. A failed pull or a red CI
run on `main` follows the after-merge rules of `workflow-manual` and `workflow-auto`, not the
failure rule below.

**A failed export** (any step before the merge). Remove only what a command of this run created, as
"A failed export" in `EXPORT-RECOVERY.md` says, and report the failure and its reason
(`workflow-manual`: the Step 9 report; `workflow-auto`: "For you"). The ticket stays done, and the
next export makes the files again.

**The output of `gh pr merge` and `gh pr close`** holds the live title, which can change after the
check. Send it (stdout and stderr) to a scratchpad file (of an export PR: `export-<n>-merge.txt` or
`export-<n>-close.txt`), check the state with `gh pr view <pr> --json state`, and show the file only after
`scan` and a read. A secret there takes "A public secret" for the merged ticket, and "Output of merge and close" in
`EXPORT-RECOVERY.md` gives the cleanup. Rename the file of an export PR to `export-<n>-merge-checked.txt` or
`export-<n>-close-checked.txt` only when its finds are on the list ("Sensitive text") and the owner was told about a
secret in it. Until then, a recovery checks it again.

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
<the closing records and the records of rounds that changed nothing, "PR body" in `REFERENCE.md`>

Refs #<n>
```

It has `Refs #<n>`, not `Closes`: the issue is closed already. Write the Testing line about
`--export-base` after step 10 ran, by a body edit before the merge.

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
  pattern. `npm run history -- check`, which `npm test` runs, does the pattern check on all of
  `docs/history/` and `docs/decisions/`.
- **Where the checks run.**
  - Before each commit: each staged text file (a file is text by its content, not by
    `.gitattributes`, so the review page is checked too), the staged path names
    (`git -c core.quotePath=false diff --cached --name-only`, written to a scratchpad file) and
    the message file. A find in the review page is fixed in the files it is built from, and the
    page is built again.
  - Before each text that the run writes to GitHub: an issue body or comment, a PR title, body
    or comment, a review reply, the release notes file, and the release run table. Before an
    edit, the live text is checked too.
  - Before the merge: the live PR title and body, after the last body edit. The merge passes
    that checked text (`workflow-manual` Step 9).
  - **Each read of GitHub text** (an issue, a review, a thread, a comment, a release run table):
    write the text to a scratchpad file with `gh ... --jq`, and run
    `scan --place <its URL> --public true` on it, with `--acknowledged` when the list exists.
  - Before a reviewer starts (a blind plan, a plan review, `task --prompt-file`, a working-tree
    or branch review): the prompt file, the focus text, and each file that one of them tells the reviewer
    to read. The local reviewers are outside
    services. A transcript or a memory file is never put in a prompt. For a working-tree review, also
    check what the reviewer gets of the changes. Below, `git` is `git -c core.quotePath=false`. (The
    repo has no submodules; a ticket that adds one checks its files by hand.)
    - Write to scratchpad files `git diff --cached --no-ext-diff --submodule=diff` and
      `git diff --no-ext-diff --submodule=diff` (the staged and the unstaged changes, also removed
      lines), the same two with `--no-textconv` added (the raw lines of a file that a `textconv`
      driver converts), and `git status --short --untracked-files=all` (the path names).
    - A binary file, and a file that `.gitattributes` marks `-diff` (such as the review page), shows
      there only as `Binary files ... differ`, but the reviewer still gets it, its old text too. So
      also check in full each text file (text by its content) among: the staged copies
      (`git show :<path>` of each path from `git diff --cached --name-only -z --diff-filter=du`, not
      a submodule); the changed files on disk (`git diff --name-only -z --diff-filter=d`); the
      untracked files (`git ls-files -z --others --exclude-standard`); and the copies in the last
      commit (`git show HEAD:<path>` of each path from `git diff HEAD --name-only -z --no-renames`
      that the commit holds, deleted ones too, not a submodule).
    - **`-z` lists.** Write a list to a scratchpad file (`git ... -z > <file>`), then read it with
      `while IFS= read -r -d '' p; do ...; done < <file>`, never with `$(...)`, which drops the
      NULs. `git ls-tree -z HEAD -- ":(literal)$p"` says whether the commit holds a path: no output,
      it does not; a `commit` entry is a submodule. A git command or a read that fails stops the
      check.
    - A find on a removed line (`-`) is text of the last commit or of the index, not of a file: put
      it on the list with that place, and stop before the call. A secret that is pushed takes "A
      public secret"; for anything else, the owner decides.
- **A find.** In text that is not on GitHub yet (a new body, a prompt, a staged file, a commit
  message): replace the value with `[removed: <kind>]`, put the find on the list, and check again
  before the write, the commit or the call. A file that is redacted before a commit is staged again, and
  its staged copy (`git show :<path>`) is checked. A redaction in a staged file also runs the Commands
  again (and `npm run history -- build` when a record file changed). A skip word is reworded. In live text
  on GitHub: a public secret takes "A public secret" before any edit; a private detail goes on the
  list as public, with no edit, and the ticket waits for the owner (an export PR: a failed export).
- **Never print a found value:** not in chat, a commit message, a PR, an issue or a log. Say
  only its kind and where it is.
- **In an export,** the command checks the text before it writes. A private detail is replaced
  by `[removed: <kind>]` and the export goes on. A secret that is public and not acknowledged
  stops the export with exit 4, before any history file is written. Text that only its author sees (a
  draft release, a pending review or review comment) is checked too, and never copied: its finds have
  `public: false` and stop nothing. A find in a kept copy (an item that GitHub no longer has) is
  handled the same way; its place is the item's source on GitHub and the line in the file, and its
  secret is public in the history of `main`.
- **`--finds`** names a file outside the repo. The command writes there each find that is new:
  its kind, its place, its line in a kept copy, the SHA-256 of its value and `public`, never the
  value. `scan --place ... --finds <path>` writes the same form. Each run gets its own path. Right
  after each run returns, add its finds to one list for the whole run,
  `<scratchpad>/sensitive-finds.md`, with kind, exact place and whether it is public.
- **Tell the owner about every new find,** with its kind and exact place, in chat, and give the full
  list at the end. The PR and the issue get only the count by kind and the words "reported to the
  owner". Do not edit or delete the issue, PR or comment that holds a find; the owner decides that.
- **`$WT_ROOT/history-acknowledged.json`** is the list of the finds that the owner was told
  about (the same form as the `--finds` file; git ignores the folder). After you told the owner,
  add the new finds of a private detail to it. Add a secret only after the owner answered that
  it is revoked. A find is acknowledged only when its kind, its place, its SHA-256 and its
  `public` field are all in the list. A find on the list is reported and holds no ticket again; this
  holds for every read of GitHub text, as in the export.
- **`$WT_ROOT/history-terms.txt`** is a list of private words on this machine, one on each line:
  a user name, a machine name, an employer, a customer, another project. The repo cannot hold
  this list. The export replaces each word with `[removed: private term]`, and `scan` and `check`
  find it. Add a word that only a read found, and say in the report that the lasting fix is an edit of
  the text on GitHub, which is the owner's step.
- **A push that GitHub's push protection refuses** stops the run: "Commit and push rules".

### A public secret

Exit 4 of an export, a public secret that a read or a review finds, or one in the output of
`gh pr merge` or `gh pr close`. In this order:

1. When an export runs, write `public secret` to its record first. Write `$WT_ROOT/history-hold.md` with the date
   and the kind of the find, never its value or its place. While the file
   exists, no export runs, and `workflow-manual` and `workflow-auto` stop at their start and before each ticket.
2. Tell the owner at once, in chat and with a notification if the session can send one, and then add `owner told` to
   the record of the export. Post nothing about it on GitHub.
3. The ticket:
   - **A merged ticket** (the find came in its export): its PR stays merged. When the export PR
     is open: `ExitWorktree` (`keep`), remove the export worktree (`--force`) and local branch
     (`-D`) from `$MAIN`, then from `$MAIN` comment only "The export is stopped. The owner is
     told why." and run `gh pr close <pr>`, with its output to `export-<n>-close.txt`, which keeps the branch (a
     close that fails: "A failed export" in `EXPORT-RECOVERY.md`). Then delete the remote branch with the lease, as
     "A failed export" in `EXPORT-RECOVERY.md` says. When the export PR is merged or closed, do only the cleanup
     that is left ("Output of merge and close" in `EXPORT-RECOVERY.md`). With no export PR yet, remove what the run
     made, as for a failed export, with no comment.
   - **A ticket PR that is not merged yet:** post no comment or reply, make no edit, label,
     draft change or merge, and keep the PR, branch and worktree (`ExitWorktree` with `keep`).
4. List the ticket under "Not done" (`workflow-auto`: without its "Not done" steps 2, 3 and 5,
   and with the rest of the queue; `workflow-manual`: the Step 9 report), and stop the run.
   Name the ticket by its number and link. Give a title only after `scan` and a read of that
   title, with each find replaced by `[removed: <kind>]`, because the find can be in the title.

Only the owner deletes the hold file: after the secret is revoked and, when the text is on GitHub
or in a kept copy, after the text is gone from there or the export no longer stops on it (the
find is in `history-acknowledged.json`). For a secret that is only in the git history, the
revocation is enough. A secret that only a read found matches no pattern: its hold clears after the
revocation and either the text is gone from its source or a new pattern finds it. `workflow-manual`
goes on past a hold only when the owner confirms that the secret is revoked and that the current
ticket clears the hold, for example by adding a pattern; `workflow-auto` never goes on.
