# workflow: PR review loop

Moved out of `REFERENCE.md`. Its "Reading these files" section says when to read this file.

## PR review loop

Bot reviewers review a PR that is not a draft. Treat every reviewer's findings the same way. Each
reviewer is one row here and one entry in `poll-reviews.mjs`; to add a reviewer, add both. An
export PR runs this loop with the changes in `EXPORT.md` step 9.

**Sensitive text** (`EXPORT.md`, read before steps 2, 3 and 7). Each review, thread and comment
that step 2 reads is checked with `scan --place <its url> --public true` before you read it, with
`--acknowledged` when the list exists. The commands of step 2 list ids and URLs only. Write each
body as text to a file of its own, and scan that file with the item's own URL (JSON output is not
scanned: it escapes quotes and backslashes):

- a review: `gh api repos/tmathura/copilot-plugin-cc/pulls/<pr>/reviews/<databaseId> --jq .body`;
- a thread comment: `gh api repos/tmathura/copilot-plugin-cc/pulls/comments/<databaseId> --jq .body`,
  and its file path: the same call with `--jq .path`, to a file of its own;
- a PR comment: `gh api repos/tmathura/copilot-plugin-cc/issues/comments/<id> --jq .body`. A secret in any of
them takes "A public secret" at once, with no reply on it; a private detail goes on the finds
list. A reply or comment never quotes sensitive text from a finding. A find whose key is in
`$WT_ROOT/history-acknowledged.json` is listed and holds nothing. A value still in a live title
or body that would enter a squash commit is never merged: the owner removes it first.

### Bot reviewers

| Reviewer | Login | Starts | Trigger it again | Findings live in |
| --- | --- | --- | --- | --- |
| Copilot | `copilot-pull-request-reviewer` | Every push. It drops a request that arrives while it still reviews an earlier push; the poll reports that as exit 4 | `gh pr edit <n> --add-reviewer "@copilot"` | Threads; "previously missed" list in the review body |
| CodeRabbit | `coderabbitai` | Pushes, until it pauses itself ("Reviews paused" in its summary comment). A rate-limited CodeRabbit (status "Review rate limited") has not reviewed the head: wait the time its summary comment gives (a background `exec sleep`, as "Background calls" in `REVIEW-LOOP.md` says; a foreground one is blocked), then post `@coderabbitai review` | `@coderabbitai review` as a PR comment (one review of the new commits) | Threads; "outside diff range" comments in the review body; the summary comment |

Each round:

1. **Wait for every reviewer on the current head.** Get the head SHA (`git rev-parse HEAD`) and the
   PR number. If CodeRabbit is paused, post `@coderabbitai review` first. Then wait in the background
   (`run_in_background: true`). You are called again when it ends:

   ```bash
   node .claude/skills/workflow-common/poll-reviews.mjs <head sha> <pr number> [--no-copilot]   # 60 tries, 30 s apart
   ```

   Exit 0: every reviewer is done. Exit 1: timed out; it prints which reviewer is still pending.
   Exit 2: bad arguments (it prints the usage line; the SHA must be the full 40 characters) or `gh`
   failed (it prints "gh failed"). Exit 4: Copilot dropped its request: 2 minutes after the poll
   started, the PR timeline has no `copilot_work_started` event since the request (it prints the
   request time). `--no-copilot` waits for CodeRabbit only. The poll is a Node script because the worktree guard blocks shell loops that
   call `gh`.

   - Exit 4: trigger Copilot again (table above) and poll again. A second exit 4 for the same head:
     Copilot is not available for this head. Name it in the PR body's **Review rounds** as
     "Copilot: not available (request dropped twice)" right away (`workflow-pr`), then poll again
     with `--no-copilot` until CodeRabbit is done. A new head starts with Copilot again. Exit 4 is
     not a timeout, never asks, and is counted apart from the timeout re-trigger below.
   - Never push while a reviewer is still working: a push cancels CodeRabbit's review ("Pull request
     base or head changed"). Make fixes locally and push after the poll ends. This holds between an
     exit-4 poll and the next poll too: CodeRabbit may still be reviewing.
2. **Read everything.** Read the whole body of every bot review since the last round, on any commit,
   not only the head SHA, because a body can hold findings with no thread (see the table). Read each
   reviewer's summary comment too. Then read every thread, resolved or not:

   ```bash
   gh api graphql -F owner=tmathura -F repo=copilot-plugin-cc -F n=<pr> -f query='
     query($owner:String!,$repo:String!,$n:Int!){ repository(owner:$owner,name:$repo){ pullRequest(number:$n){
       reviews(last:20){ nodes{ databaseId author{login} commit{oid} state url } }
       reviewThreads(first:100){ nodes{ id isResolved isOutdated line
         comments(first:50){ nodes{ databaseId author{login} url } } } } } } }'
   gh api repos/tmathura/copilot-plugin-cc/issues/<pr>/comments --jq '.[] | select(.user.type == "Bot") | {id, login: .user.login, html_url}'
   ```

   A finding that lives only in a review body gets one PR comment (`gh pr comment <pr> --body-file
   "<file>"`) that says what happened to it.

3. **Check the findings** (see "Checking review findings" in `REFERENCE.md`). Fix the confirmed ones by hand. Run the commands from
   "Commands" in `REFERENCE.md`. If nothing was changed (every finding was rejected, or there were none), skip steps
   4 to 6: reply and resolve (step 7), update the PR body with `gh pr edit <n> --body-file "<file>"`
   (nothing to push), and check the loop's end rule below. The body keeps every rejected finding
   ("PR body" in `REFERENCE.md`), and is checked for sensitive text and skip words before the edit.
   The live title and body are checked first too ("Sensitive text" in `EXPORT.md`): a new find
   in them stops the edit.
4. **Run a Codex and Copilot round on the fixes** (`REVIEW-LOOP.md`) with `--scope working-tree` and the findings as the focus.
   Check its findings too. If you fix any of them, run the commands from "Commands" in `REFERENCE.md` again.
   Repeat this step until the loop ends by the end conditions of `REVIEW-LOOP.md`. When condition 3 ends it, its
   end line goes in the commit body of step 5.
5. **Review the diff:** Read "Code review round" in `REVIEW-LOOP.md` before this step. `code-review` on the working diff, with the list of rejected findings
   ("Code review round"), then the docs check of `workflow-manual` Step 7. Both skip the spec review page ("The spec review page is not reviewed" in `REVIEW-LOOP.md`). Check the findings, fix the confirmed ones, run the commands from "Commands" in `REFERENCE.md` again, and
   repeat until no confirmed finding is left. A finding with a `not applied:` line from step 4 is not applied here either, and
   this step does not repeat because of it. If it comes back with new evidence, handle it as a new
   finding, but a fix that the owner refused still needs the owner's answer. Then **commit** with `workflow-commit`. The body lists
   each finding and what happened to it.
6. **Push and rewrite the PR body** with `workflow-pr`. Before the push, build, refresh or
   remove the spec review page, where it applies ("Checking review findings" in `REFERENCE.md`).
7. **Reply to every thread and resolve it.** Say what was done, or why the finding was rejected. Write
   the reply to a file and pass it with `-F body=@<file>`, because backticks in a quoted string run as
   commands. Check the file for sensitive text first:

   ```bash
   gh api -X POST repos/tmathura/copilot-plugin-cc/pulls/<pr>/comments/<comment databaseId>/replies -F body=@"<file>"
   gh api graphql -f query='mutation($id:ID!){ resolveReviewThread(input:{threadId:$id}){ thread{ isResolved } } }' -F id=<thread id>
   ```

8. If you pushed, the push starts new reviews: go back to step 1.

If the poll times out (exit 1), trigger the pending reviewer again once (table above) and poll
again. If it still times out, ask: **Wait longer (Recommended)** / **Treat <reviewer> as
unavailable** / **Stop**. An unavailable reviewer counts as done for this head. Name it, as not
available, in the PR body's **Review rounds** right away (`workflow-pr`); the constitution
allows the merge only when the PR says so.

The loop ends only when every reviewer is done with the current head (the poll exits 0, the user
marked it unavailable, or a second drop marked Copilot unavailable for that head), all its reviews have been read, and one of these is true:

- No reviewer reported a new finding for that head, and no thread is open. A clean CodeRabbit review
  can be only a success status, or a successful `CodeRabbit` check run whose summary starts "Result:
  Success - Review completed", with no review object. A status, or a run's title or summary, that
  says "paused", "rate limit" or "limit reached" is not a review of the head.
- Every finding left for that head was rejected with its reason, in this round or an earlier one,
  each thread got a reply and is resolved, and nothing was pushed after that head.

Keep going without asking while every finding is confirmed and fixed, including rounds started by a
push the user asked for. In this bot loop, ask only for an unclear finding, or when 20 rounds have run: **One more
round (Recommended)** / **Reject the open findings, each with its reason** / **Stop**. No finding
is open at the merge (see the Codex and Copilot loop in `REVIEW-LOOP.md`).

