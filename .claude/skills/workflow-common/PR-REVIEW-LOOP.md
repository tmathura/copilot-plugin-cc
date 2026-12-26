# workflow: PR review loop

## PR review loop

Online reviewers review a PR that is not a draft. Treat every reviewer's findings the same way. An
export PR runs this loop with the changes in `EXPORT.md` step 9.

**Sensitive text** (`EXPORT.md`, read before steps 3, 4 and 8). The commands of step 3 list ids and
URLs only. Before you read a review, a thread or a comment, write its text to a file of its own, and
check that file with `scan --place <its url> --public true`, with `--acknowledged` when the list exists
(never the JSON output, which escapes quotes and backslashes):

- a review: `gh api repos/tmathura/copilot-plugin-cc/pulls/<pr>/reviews/<databaseId> --jq .body`;
- a thread comment: `gh api repos/tmathura/copilot-plugin-cc/pulls/comments/<databaseId> --jq .body`,
  and its file path: the same call with `--jq .path`, to a file of its own;
- a PR comment: `gh api repos/tmathura/copilot-plugin-cc/issues/comments/<id> --jq .body`.

A secret in any of them takes "A public secret" at once, with no reply on it; a private detail goes on
the finds list. A reply or comment never quotes sensitive text from a finding. A find that is in
`$WT_ROOT/history-acknowledged.json` is listed and holds nothing. A value still in a live title or body
that would enter a squash commit is never merged: the owner removes it first.

Each round:

1. **Request.** Get the head SHA (`git rev-parse HEAD`) and the PR number. For each online reviewer,
   read its file in `reviewers/` (the second table in "Reviewers" in `REFERENCE.md`), and do what
   "Request a review" there says for this head. A `--requested-at` time from an earlier head is not used
   for a new one.
2. **Wait for every online reviewer on the current head.** One poll waits for all of them, in the background
   (`run_in_background: true`). You are called again when it ends:

   ```bash
   node .claude/skills/workflow-common/poll-reviews.mjs <head sha> <pr number> [<flags from a reviewer's file>]   # 60 tries, 30 s apart
   ```

   Exit 0: every reviewer is done. Exit 1: timed out; it prints which reviewer is still pending.
   Exit 2: bad arguments (the SHA must be the full 40 characters), or `gh` failed for 10 minutes in a
   row; it then prints the last error. The poll waits through a shorter outage. Any other exit code
   belongs to one reviewer: "Wait and retry" in its file says what to do. A CodeRabbit that has used up
   its free reviews (exit 5) is skipped for a head that Copilot reviews; its file gives the rule.

   A not-run record, here or after a timeout, goes into the PR body with `gh pr edit`, as in step 4. Do not
   use `workflow-pr` for it: it also pushes, and it stops on fixes that are not committed yet.

   Never push while a reviewer is still working, also between a poll that ended early and the next one:
   a push can cancel its review. Make fixes locally and push after the poll ends.
3. **Read everything.** For each online reviewer, "Read its review" in its file says where its
   findings live. Read the whole body of every online review since the last round, on any commit,
   because a body can hold findings with no thread. Read each reviewer's summary comment too. Then read
   every thread, resolved or not:

   ```bash
   gh api graphql -F owner=tmathura -F repo=copilot-plugin-cc -F n=<pr> -f query='
     query($owner:String!,$repo:String!,$n:Int!,$r:String,$t:String){ repository(owner:$owner,name:$repo){ pullRequest(number:$n){
       reviews(last:100, before:$r){ totalCount pageInfo{ hasPreviousPage startCursor }
         nodes{ databaseId author{login} commit{oid} state url } }
       reviewThreads(last:100, before:$t){ totalCount pageInfo{ hasPreviousPage startCursor }
         nodes{ id isResolved isOutdated line
           comments(last:50){ totalCount pageInfo{ hasPreviousPage startCursor } nodes{ databaseId author{login} url } } } } } } }'
   gh api repos/tmathura/copilot-plugin-cc/issues/<pr>/comments --jq '.[] | select(.user.type == "Bot") | {id, login: .user.login, html_url}'
   ```

   The answer holds the newest 100 threads and reviews. While `hasPreviousPage` of the threads is true, run
   the query again with `-f t=<startCursor>`. For the reviews, use `-f r=<startCursor>` until a page holds a
   review that the last round has read, or none is left. While `hasPreviousPage` of a thread's comments is true,
   read the older ones of that thread:

   ```bash
   gh api graphql -F id=<thread id> -f c=<startCursor> -f query='
     query($id:ID!,$c:String){ node(id:$id){ ... on PullRequestReviewThread{
       comments(last:50, before:$c){ totalCount pageInfo{ hasPreviousPage startCursor } nodes{ databaseId author{login} url } } } } }'
   ```

   Then count the different ids: there must be `totalCount` threads, and `totalCount` comments in each thread.
   If not, read them all once more. If the count is still wrong, stop and report.

   When **State** in the PR body has a line `Replaces #<old PR>` ("PR body" in `REFERENCE.md`), read that PR too,
   with all pages and with the comments of the owner, and check its open findings in step 4. A finding there is
   open until a commit of the branch or the PR body says that it was fixed or rejected. Its threads get no reply.

   A finding that lives only in a review body gets one PR comment (`gh pr comment <pr> --body-file
   "<file>"`) that says what happened to it.
4. **Check the findings** ("Checking review findings" in `REFERENCE.md`). Fix the confirmed ones, here
   and in steps 5 and 6, as "Subagents" in `REFERENCE.md` says. Run the commands from "Commands" there.
   If nothing was changed (every finding was rejected, or there were none), skip steps 5 to 7. When there were
   findings, commit the record of the round ("The record of a round" in `REVIEW-LOOP.md`) with `--allow-empty` and
   the description `Record PR review round <k>`. Do not push it alone, because a push starts new reviews for no
   change; a later push takes it along. A clean review gets the closing record in the PR body. Then reply and
   resolve (step 8), update the PR body, which also gets the record, with `gh pr edit <n> --body-file "<file>"` (nothing to push), and
   check the loop's end rule below. The body keeps every rejected finding ("PR body" in
   `REFERENCE.md`, also its check that the PR is still open). Check it for sensitive text and skip words
   before the edit, and check the live title and body first too ("Sensitive text" in `EXPORT.md`): a new
   find in them stops the edit.
5. **Run a local review round on the fixes** (`REVIEW-LOOP.md`). An untracked file that is not the
   ticket's must be gone first, because the reviewers would get its text: stop and ask. Then: each ready
   local reviewer, with the
   working-tree call of its file and the findings as the focus. Check its findings too. If you fix any
   of them, run the commands again. Repeat this step until the loop ends by the end conditions of
   `REVIEW-LOOP.md`. Each pass commits its fixes and its record at once, with the description
   `Address PR review round <k>`, and is not pushed. The record of the first pass also has the findings of the
   online reviewers. When condition 3 ends the loop, its end line goes in the commit of the last pass. When a change of
   the scope holds the ticket ("Checking review findings" in `REFERENCE.md`), steps 5 and 6 run no more reviews:
   commit the pass, then go on at step 7.
6. **Review the diff.** Read "Code review round" in `REVIEW-LOOP.md` before this step. Run `code-review`
   on the range from the head that the online reviewers saw to `HEAD`, with the list of rejected findings, then the docs check of `workflow-manual` Step
   7 and, with Spec Kit feature planning, its `/speckit-analyze`. All skip the spec review page ("The spec
   review page is not reviewed" in `REVIEW-LOOP.md`). Check the findings, fix the confirmed ones, run the
   commands again, and repeat until no confirmed finding is left. A finding with a `not applied:` line
   from step 5 is not applied here either, and this step does not repeat because of it. If it comes back
   with new evidence, handle it as a new finding, but a fix that the owner refused still needs the owner's
   answer. Each pass **commits** its fixes and its record as in step 5, also a pass with no finding.

   When step 7 stops on a change that is not committed, do what `workflow-manual` Step 8 says for it, with
   the commands and steps 5 and 6 here in place of its Steps 5 to 7.
7. **Push and rewrite the PR body.** Do "Spec review page" in `REFERENCE.md`, then invoke
   `workflow-pr`.
8. **Reply to every thread and resolve it.** Say what was done, or why the finding was rejected. Only
   the thread of a finding that holds the ticket stays open ("Checking review findings" in `REFERENCE.md`). Write
   the reply to a file, check it for sensitive text, and pass it with `-F body=@<file>`:

   ```bash
   gh api -X POST repos/tmathura/copilot-plugin-cc/pulls/<pr>/comments/<comment databaseId>/replies -F body=@"<file>"
   gh api graphql -f query='mutation($id:ID!){ resolveReviewThread(input:{threadId:$id}){ thread{ isResolved } } }' -F id=<thread id>
   ```

9. If a change of the scope holds the ticket, stop here. If you pushed, the push starts new reviews: go back to
   step 1.

If the poll times out (exit 1), trigger the pending reviewer again once, as "Wait and retry" in its file
says, and poll again. For Copilot, its file says which polls take the
`--requested-at` time. If it still times out, ask: **Wait longer (Recommended)** / **Treat <reviewer> as
unavailable** / **Stop**. An unavailable reviewer counts as done for this head. Name it, as not
available, in the PR body's **Review rounds** right away (step 2): the merge needs it.

The loop ends only when every reviewer is done with the current head, which is the head of the PR on GitHub and not
a local record commit (the poll exits 0, or the
reviewer was marked unavailable for that head, as above or by "Wait and retry" in its file), all its
reviews have been read, and one of these is true:

- No reviewer reported a new finding for that head, and no thread is open. "Nothing left" in each
  reviewer's file says what its clean review looks like.
- Every finding left for that head was rejected with its reason, in this round or an earlier one, or is a repeat,
  each thread got a reply and is resolved, and nothing was pushed after that head.

After an empty commit that starts the CodeQL scan ("Code review round" in `REVIEW-LOOP.md` has the check), the
reviews of its parent hold for the new head, and so does a not-run record of the parent: do not wait for the reviewers
again. ("Wait for CI" waits for the `CodeRabbit` check of the new head, as for each other check.) When that check shows
its limit, write the not-run record for the new head with no poll. The readiness checks in
`workflow-manual/pr-and-merge.md` read the reviews once more.

Keep going without asking while every finding is confirmed and fixed. Ask only for an unclear finding, for a change
of the scope ("Checking review findings" in `REFERENCE.md`), or when 20 rounds have run: **One more round
(Recommended)** / **Reject the open findings, each with its reason** / **Stop**. No finding is open at the merge
("Local review loop" in `REVIEW-LOOP.md`).
