# workflow: manual, Steps 8, 8b and 9

## Step 8. Push and PR

Do "Spec review page" in REFERENCE.md, then invoke `workflow-pr`. The PR body follows
"PR body" in REFERENCE.md.

When the page step or `workflow-pr` stops on a change that is not committed, no round has reviewed it.
Under `workflow-auto` the ticket is Not done. Otherwise:

- **This run made the change for the ticket:** do Step 5, Step 6 with the file list, and a new Step 7
  round, then start Step 8 again. An untracked file that is not the ticket's must be gone first, because a
  commit and a review of the working tree take it in: stop and ask.
- **Any other change** (a tracked file that the ticket did not change, a file whose owner is not clear, a
  file that the subagent of the page changed): stop and ask what happens to it. Commit nothing. When the
  answer puts it in the ticket, it takes the path above.

The commit of a page that the skill built needs no round.

A draft PR needs a check, because online reviewers skip drafts. Read `isDraft` with
`gh pr view <n> --json isDraft`, and the comments from all pages with
`gh api --paginate repos/tmathura/copilot-plugin-cc/issues/<n>/comments --jq '.[] | {id, login: .user.login, created_at, html_url}'`.
Before you read a comment's body, write it as text to a file of its own
(`gh api repos/tmathura/copilot-plugin-cc/issues/comments/<id> --jq .body`) and check it with
`scan --place <html_url> --public true`, with `--acknowledged` when the list exists ("Sensitive text"
in `EXPORT.md`).

- Look only at the comments `workflow-auto: made draft` and `workflow-auto: resumed` that the
  owner's login posted (`gh api user --jq .login`); anyone else can type them. If the PR is
  a draft and the later of these is `made draft`, then `workflow-auto` made the draft. After the
  push, comment `workflow-auto: resumed`, then run `gh pr ready <n>`.
- Leave any other draft as it is: the owner made it. Stop before Step 8b, and report that the PR is an
  owner's draft; the owner marks it ready by hand. (Under `workflow-auto`, the ticket is Not done.)
- A resume that starts after this step does this check at once.

## Step 8b. PR review loop

Read `PR-REVIEW-LOOP.md` before this step. Run the PR review loop (there) until it ends. Before each
round, read REFERENCE.md "Checking review findings" and `PR-REVIEW-LOOP.md` "PR review loop". With bug
triage, also read `BUG-TRIAGE.md` (a later fix updates `fix.md` and runs the test again).

## Step 9. Merge (always ask, unless `workflow-auto` answers)

The PR is ready when all of these are true:

- Both review loops ended by their own rules, and every finding is fixed or rejected with its
  reason. Any reviewer marked unavailable is named as not available in the PR body. The live body has the record of
  each local commit `[#<n>] Record PR review round <k>`: if not, do that body edit first.
- "Wait for CI" (below) gives the result "passed". The one exception: the `CodeRabbit`
  check shows `skipping`, its run on this head has the title "Review rate limited", and the PR body has
  the record for that limit ("Not-run and skip records" in `reviewers/coderabbit.md`).
- When the head is now an empty commit that started the CodeQL scan: step 3 of the PR review loop, done once more
  after "Wait for CI", shows no new finding. A new one opens that loop again.
- `gh pr view <n> --json state,isDraft,mergeable,mergeStateStatus,headRefOid,baseRefName` shows
  `OPEN`, not a draft, `MERGEABLE`, `CLEAN`, a `headRefOid` equal to the PR head, `HEAD` level with it
  ("The PR head" in `PR-REVIEW-LOOP.md`), and the base `main`. Read it after the checks have ended: while a required
  check runs, the state is `BLOCKED`.
- The working tree is clean.
- Not for an export PR: compare each acceptance criterion of the live issue with the diff and the runs, not with the
  plan ("Each read of GitHub text" in `EXPORT.md`). The PR body names each one that the change does not meet
  under **State**, with its reason, and so does the merge question (`workflow-auto` lists it under **To verify**).
  One that can only become true after the merge is not such a case.

**Wait for CI.** First run `git fetch origin`. When `git merge-base --is-ancestor origin/main HEAD` exits with 1, do
not wait: the PR is not ready, and "Fix first" is "Bring the branch up to date" (below). GitHub starts no CI on a
conflict, and a rerun does not take in a fix from `main`.

Start a background `exec sleep 1800` and a background `exec gh pr checks <n> --watch --interval 30`. The timer holds
for the whole wait, also when the watch starts again. Only the one rerun and "The CodeQL scan" (below) give a
new timer. When the watch or the timer ends, read `gh pr checks <n>`, because the exit code does not say which check
failed. "Repo" in `REFERENCE.md` names the required CI jobs. When one of them is missing or still runs, and the
timer runs too, wait with a background `exec sleep 30` and watch again. Stop what still runs with `TaskStop` when
there is a result:

- **Passed:** every check passed or is the `CodeRabbit` exception above, no required job is missing, and the CodeQL
  scan of the head has completed ("The CodeQL scan", below). A PR with no checks is not ready.
- **Failed:** all checks have ended or the timer has, and one ended without a pass, also a cancelled one, but not
  the `CodeRabbit` exception. Sort each failure before you change anything:
  - The PR caused it, it is in a file or a test that the PR touches, it is no CI job, or you cannot tell: **Fix
    first**.
  - No failure is of that kind: read the CI run (`gh run view <run id> --json attempt,status`). When its `attempt` is
    1 and it has ended, rerun the failed job once with `gh run rerun --job <job id>` (the `databaseId` from
    `gh run view <run id> --json jobs`), or with `gh run rerun <run id> --failed` when more than one failed. Stop
    the old timer and start a new one, which holds for all that follows: wait until `attempt` is higher, watch the
    run with a background `exec gh run watch <run id>`, and read the checks again. In every other case the PR is not
    ready, and the report names the failed job: `attempt` was above 1 already, the run has not ended, GitHub refuses
    the rerun or does not start it, or the job fails again.
- **Not finished:** the timer ended, and no check failed (after a rerun: the rerun did not end). The PR is not
  ready. Ask: **Wait again (Recommended)** / **Stop**. To wait again, start this part again.

**The CodeQL scan.** GitHub starts it at each push, but it can fail to do so, and the PR then stays `BLOCKED`. Look
for it only when all the rest of "Passed" is true. This command prints a line with the state of each scan of the head:
`gh api "repos/tmathura/copilot-plugin-cc/actions/runs?head_sha=<head sha>" --jq '.workflow_runs[] | select(.path == "dynamic/github-code-scanning/codeql") | [.id, .status, .conclusion] | @tsv'`.

- **Each line says `completed`:** read the checks once more. They must still be as "Passed" says.
- **A line has another state:** the scan is at work. Watch the checks again, with the same timer.
- **The command fails twice:** the PR is not ready.
- **It exits with 0 and prints nothing:** stop the timer, wait with a background `exec sleep 600`, and look again.
  When there is a scan now, start "Wait for CI" again. When there is none, start it once with an empty commit. (To
  close and open the PR starts no scan. A rerun of an older run scans the older head.) An export PR gets no such
  commit: it is not ready.
  - The working tree and the index must be clean, and `HEAD` must be level with the PR head ("The PR head" in
    `PR-REVIEW-LOOP.md`) that both looks used. When that head has the subject
    `[#<n>] Start the CodeQL scan` already, the one start is used up: the PR is not ready. When only the local `HEAD`
    has this subject, its parent is level with the PR head, and `git diff --quiet HEAD^ HEAD` exits with 0, an earlier
    push failed: push it, with no second commit.
  - Before each push of this part, do check 6 of `workflow-pr` ("Checks" there). When it fails, this part ends with no
    push: do what check 6 says. After a restore, go back to Step 7 for the next round, then do Steps 8 and 8b.
  - Commit with `workflow-commit`, the description `Start the CodeQL scan` and `--allow-empty`. Push with
    `git push --porcelain origin HEAD`. This commit starts no new review round ("Code review round" in
    `REVIEW-LOOP.md`, and the end rule of `PR-REVIEW-LOOP.md`). The PR body must say it under **Testing** before the
    merge.
  - When the push fails, the PR is not ready. When it worked, start "Wait for CI" again for the new head, with a new
    timer.

**Bring the branch up to date.** The ruleset on `main` merges a PR only when its branch has the latest
`main` and its CI passed on that code. When `mergeStateStatus` is `BEHIND`, or `mergeable` is
`CONFLICTING`, "Fix first" is:

1. `git status --porcelain` must be empty. If not, stop and ask.
2. `git fetch origin`. If it fails, stop and report.
3. `git merge --no-commit --no-ff origin/main`, so the merge stays staged for Step 5. If it
   stops on a conflict that needs a decision, run `git merge --abort`, then stop and ask. Resolve
   any other conflict and stage the result. If it says `Already up to date`, the branch has `main`
   already: read the state again. If it still shows `BEHIND` or `CONFLICTING`, stop and report.
   Otherwise skip point 4 and run the readiness checks again.
4. Step 5 on the staged merge. Stage each fix (`git add -u`, or `git add <path>` for a new file).
   Run the checks of "Sensitive text" in `EXPORT.md` on each staged text file that the conflict
   resolution or a fix changed, and on the message file. Then commit with `git commit -F <file>`,
   with the description `Merge origin/main` (as `workflow-commit` writes the message). Git makes the
   merge commit even when the merge changes no file. Then do Steps 7, 8 and 8b on the new head: Step 7
   reviews the merge commit with the rest of the branch. Run the readiness checks again.

Report the PR URL, the rounds of each loop, any rejected findings, and whether the PR is ready. Then
ask:

- **If it is ready:** **Merge now (Recommended)** / **I'll review it myself first** / **Stop**.
- **If it is not ready:** say what is missing. Ask **Fix first (Recommended)** (back to Step 4) /
  **Stop**. There is no "merge anyway" (constitution).

After the user's own review, ask again: **Merge now (Recommended)** / **More changes** (back to
Step 4) / **Stop**. On **Stop**, leave the PR open and keep the worktree.

To merge:

1. Keep the `headRefOid` that the readiness check saw; the user approved that commit. Run the
   readiness checks above again. If `headRefOid` changed, or a check now fails, do not merge: report
   it, go back to the review loops for the new head (for `BEHIND`: "Bring the branch up to date"),
   and ask again. Then, after the last body edit:
   - Read the live title and body into scratchpad files (`gh pr view <n> --json title,body --jq ...`).
     Write the subject `<title> (#<n>)` to its own file with `gh`, so no quote in the title passes
     through the shell
     (`gh pr view <n> --json title,number --jq '"\(.title) (#\(.number))"' > "<subject file>"`).
     If a read fails, or the subject file or the body file is empty, do not merge: read both
     again, and stop and report if it happens again. For an export PR, the subject file must hold
     exactly `<export title> (#<PR number>)`, with the export title of "Naming" in `REFERENCE.md`; if
     not, do not merge, and do "Title repair" in `EXPORT-RECOVERY.md`.
   - Run the checks of "Sensitive text" in `EXPORT.md` on the subject file and the body, with
     `scan --merge-message --place <PR url> --public true`. Pass no `--acknowledged`: an acknowledged
     find stops this merge too. A skip word is removed by a PR edit, checked again, and then merged. A
     find in this text is not edited and the PR is not merged: a private detail makes the ticket wait
     for the owner (in an export PR, the export fails), and a secret takes "A public secret".
2. Run `gh pr merge <n> --squash --delete-branch --match-head-commit <approved headRefOid> --subject "$(cat "<subject file>")" --body-file <checked body file>`.
   GitHub then refuses the merge if anything was pushed after the approval. Send its output and its
   errors (`2>&1`) to a scratchpad file (for an export PR: `export-<ticket number>-merge.txt`, not the PR number,
   and renamed as the end of "History export" in `EXPORT.md` says), and show it only after
   `scan --place <PR url> --public true` (with `--acknowledged` when the list exists) and a read, because it
   prints the live title. A new private detail in it goes on the list, and the run goes on. A secret in it takes "A
   public secret" at once, and the run does not go on to point 3: read the state with `gh pr view <n> --json state`
   to pick the case of its step 3. For a ticket PR, `MERGED` is a merged ticket with no export PR yet: leave the
   worktree with `ExitWorktree` (`keep`), and points 4 to 9 wait for the owner. For an export PR, "Output of merge
   and close" in `EXPORT-RECOVERY.md` says what its state takes.
3. Whatever exit code point 2 gave, check that `gh pr view <n> --json state,mergeable,mergeStateStatus,baseRefName`
   shows `MERGED` with the base `main`. If it is `BEHIND` or `CONFLICTING`, bring the branch up to date
   and ask again. Otherwise, if it is not `MERGED`, or it was merged into another base, stop and
   report: the change is not on `main`.
4. Not for an export PR: check that the merge closed the ticket's issue (its number, not the one of the PR)
   (`gh issue view <issue number> -R tmathura/copilot-plugin-cc --json state --jq .state`). When it is `OPEN`,
   wait with a background `exec sleep 10` and read it once more. Still `OPEN`: run
   `gh issue close <issue number> -R tmathura/copilot-plugin-cc --comment 'Closed by hand: PR #<PR number> is merged.'`.
   When that fails, say in the report that the issue is still open.
5. `ExitWorktree` with `action: "keep"`.
6. Run the "Cleanup" commands in `workflow-branch`. `git branch -D` is safe only after the check
   in point 3. A squash merge makes the branch look unmerged to `git branch -d`.
7. Run `git -C "$MAIN" pull --ff-only origin main`.
8. If the PR raised the plugin version, it is a release. Read `RELEASE.md` and `RELEASE-RECORD.md`
   before this step. Do the release run ("Release run" in `RELEASE.md`) on the merge commit, without
   asking. Only when its result allows publishing, show the checked notes file ("Publishing" in
   `RELEASE.md`) as the preview, and ask: **Publish (Recommended)** / **Not now**. On **Publish**,
   write the `publish answer` line to the record ("Record" in `RELEASE-RECORD.md`), and publish as "Publishing" says, with its **Tag check**
   after this answer. On **Not now**, set the record's result to `waits`. Otherwise follow "Result" in "Release run". A stop in
   `RELEASE-RECORD.md` Setup step 1 or "Table as proof" returns here: do point 9, then stop. A public
   secret still stops at once.
9. **Tick the criteria,** then do the history export (`EXPORT.md`): the export PR for this ticket.
   - Tick only when the issue has no open work ("Input" in `SKILL.md`), and once for the issue, from all its merged PRs
     together.
   - Read the live body into `<scratchpad>/issue-body-live.md` and check it ("Sensitive text" in `EXPORT.md`).
     Judge each open criterion now, by what the merged change, the runs and the release show. Write
     `<scratchpad>/criteria-<n>.json`, a JSON list of `{"text": "<the text after - [ ]>", "met": true}` or
     `{"text": "...", "met": false, "reason": "<why>"}`. In JSON, a backslash is `\\` and a double quote is `\"`.
   - Run `node .claude/skills/workflow-common/tick-criteria.mjs "<scratchpad>/issue-body-live.md" "<scratchpad>/criteria-<n>.json" > "<scratchpad>/issue-body.md"`.
     Exit 2 or 3: correct the list and run it again. Exit 1, or a read that fails: edit nothing, and say it in the
     report.
   - When the two files differ, read the live body again. If it is not the body that you judged, start this point again
     with the new one. Otherwise run `gh issue edit <issue number> -R tmathura/copilot-plugin-cc --body-file "<scratchpad>/issue-body.md"`.
     Then read the live body once more: apart from its line ends and the white space at its end, it must be equal to
     the file that you sent. If not, say it in the report.
   - When a criterion is not met, the issue has one comment of the owner's login with the first line
     `Acceptance criteria that are not met`, and one line for each such criterion with its reason. Edit that comment
     when it is there already. When no box under `## Acceptance criteria` of the live body is open
     any more, the text after its first line is `All of them are met now.` Check the text first ("Sensitive text").

   Do the export after point 8
   whatever the release run gave. Do not ask before its merge: the answer to the merge question above
   covers it. If it fails, the ticket is still done; only a public secret holds it ("A public secret"
   in `EXPORT.md`).
10. Report the PR URL, the merge commit on `main`, the rounds of each loop, any rejected findings, each
    criterion that is not met with its reason, the issue that `Closes #<n>` closed, the release URL if there is one, and the fix ticket for a failed
    release. When a `release-run-*.md` record exists in `$WT_ROOT`, read `RELEASE-RECORD.md`, and report
    each release run record that is not finished ("Record" there), with what it asks of the owner. Report
    the export PR with its merge commit, or why there is none, a red CI run on the export's merge commit,
    and each new sensitive find by its kind and place. If the defect also exists in codex-plugin-cc and
    upstream has not fixed it ("Tickets", Upstream), say so. The owner reports it upstream, or finds the
    upstream issue. Give the owner the command to run with that upstream issue number:
    `gh issue comment <issue number> -R tmathura/copilot-plugin-cc --body 'Reported upstream: openai/codex-plugin-cc#<m>'` (the ticket's issue, not the PR).
