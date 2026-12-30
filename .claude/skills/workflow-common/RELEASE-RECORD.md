# workflow: release run records

## Record

**Record.** Keep a record in `$WT_ROOT/release-run-X.Y.Z.md`, not in a session's scratchpad, so a new
session can find it. The record is the version's claim and its history, so it is never deleted. It
holds:

- the PR and its ticket, the version and the merge commit;
- the three paths, each marked `created` once this run made it, or `existed before` when Setup
  found it there; and the throwaway repo's first commit;
- the companion session id, each job id with its pids as it starts, and when each `claude -p` call
  starts and ends;
- each step's result as it ends, and cancel messages;
- whether the table is posted;
- the cleanup state: `open`, `manual` or `closed`;
- the result, set by "Result" in `RELEASE.md`: `failed`, `ready`, `waits` or `published`. `ready` means
  that the run allows publishing and that the publish has not ended. It does not finish a record;
- the line `publish answer: publish, notes <hash>`, written after the owner's answer **Publish**, or when
  `workflow-auto` runs without `--ask-merge` and goes on to publish. `<hash>` is the
  `git hash-object --no-filters` of the complete and checked notes file, taken before the file is shown, so
  the answer holds only for the text that was shown;
- the fix ticket's number, for a `failed` result;
- the time of the last update.

A record is finished when it has no `hold:` line (the owner removes it), its cleanup state is
`closed`, its table is posted (a record with no paths needs none), and one of these is true:

- its result is `published`;
- its result is `failed` and it names a fix ticket. When the ticket of the failed version has a
  `Release fix:` or `CI fix:` line ("Result" in `RELEASE.md`), it also needs the line `checked by owner`;
- it has the line `checked by owner`. The owner adds it when nothing more is to be done, for
  example for a version the owner decides not to publish;
- it has no paths, its result is `waits`, and the "A release exists" case of Setup step 1 finds
  nothing to run for its version, because the run table is the proof ("Table as proof" there). Use the
  PR and the merge commit that the record names; a record that does not name them is not finished.
  Check this each time you read the record, and leave the record as it is. If a `gh` call fails twice
  (`gh release view`: for another reason than "release not found"), the record counts as not finished
  for this read. Report the query error as the cause, not a task for the owner.

A record with no paths (no run happened) has the cleanup state `closed` from the start and needs no
table.

Claude never writes `checked by owner`, never sets a `manual` record to `closed`, and never sets
`published` on a record whose run it did not do: those are the owner's.

Before a run, read every record before you act on one of them. When one cannot be read, or has no version
or no merge commit, touch nothing: report it (`workflow-auto`: under "For you", and stop the run early).
Skip a finished record, also this session's own. For the others:

- This session's own record (after a summary, the summary or the `workflow-auto` report names the
  version) whose result is not set and whose cleanup state is not `manual`: wait until its
  background calls have ended, then go on with the run (`RELEASE.md`) from the record, without running Setup
  again.
- This session's own record with the result `ready`, no `hold:` line, the cleanup state `closed` and its
  table posted: go on with the publish, not with Setup or the steps. When the summary says that the owner's
  last answer for this version was **Not now**, remove the `publish answer` line, set the result to `waits`, and
  ask nothing. In any other case, **read the release** first, drafts too, because a draft can have
  the same tag as a published release. Use the output only when the command worked. If it fails, run it once more:
  `gh api --paginate repos/tmathura/copilot-plugin-cc/releases --jq '.[] | select(.tag_name == "vX.Y.Z") | .draft'`
  - It prints nothing: when the record has the `publish answer` line and the notes file still
    has the hash of that line, go on at **Latest** in "Publishing" in `RELEASE.md`, with that file. If not,
    remove the line first. Then make the notes file again, and go on in "Publishing" where the file is checked and
    its hash is noted, before it is shown (`workflow-auto` without `--ask-merge`: no publish question).
  - A line `false`: do the check after the create ("Result" in `RELEASE.md`).
  - Only `true`, or the command failed twice: set the result to `waits`. The release waits for the owner.

  When this ends in `waits`, go on as after any release that waits: the ticks and the history export, the report, and
  `workflow-auto` stops the run early.
- Any record with paths whose table is not posted, whose PR is known, and whose run has ended (cleanup
  state `closed` or `manual`, or a last update more than 2 hours old): post its table as "Table" in
  `RELEASE.md` says, with unfinished steps as `unsure`.
- Any other record that is not finished, this session's own too: do not touch it otherwise. Report it to
  the owner (`workflow-auto`: "For you"; `workflow-manual`: the Step 9 report), and say whether its
  last update is less than 2 hours old: then it may be a live run in another session. `workflow-auto`
  stops before the queue. The owner first checks that the run is not live (its last update and its
  pids), then finishes it by hand: stops the leftover processes (check the name in Task Manager first,
  because pids are reused), deletes only the paths this run created (a path that was
  there before the run is resolved by hand, not deleted), posts the table, creates the fix ticket or
  publishes (as "Publishing" in `RELEASE.md` says), and updates the record.

## Setup step 1

1. Run `gh release view vX.Y.Z`:
   - The command fails for another reason than "release not found": run it once more. If it fails
     again, stop and report the version to the owner (`workflow-auto`: "For you", and it stops
     the run early). A query error is no fault in the release, so write no record and no `hold:`
     line: the next run asks again.
   - A release exists: there is nothing to run when it is not a draft, its tag points to the merge
     commit, and one of these is true:
     - the record for vX.Y.Z is finished ("Record") with the result `published` or the line
       `checked by owner`. A finished `failed` record without `checked by owner` does not count:
       a failed version gets no release;
     - the run table on the PR is the proof ("Table as proof", below);
     - the version is 1.0.12 or lower (by version order). Those versions were released before
       release-run records existed, so they need no record.

     In every other case, the release waits for the owner.
   - No release exists: claim the version by creating the record, in a way that fails when it
     exists: `mkdir -p "$WT_ROOT"`, then `(set -o noclobber; : > "$WT_ROOT/release-run-X.Y.Z.md")`. Only one run can claim a
     version. If the create fails, touch no path and no record, and report it to the owner: the
     version was claimed before (its record says how that run ended), or the file could not be
     made.

   When a release exists and waits for the owner, report it, and keep the hold for later runs:
   - no record: create one with the `noclobber` command above. It names the PR and the merge
     commit, and has the result `waits` and no paths;
   - a finished record: append the line `hold: <what is wrong>` to it;
   - a record that is not finished: it already blocks later runs, so only report it.

   The owner clears the hold by completing the record by hand until it is finished, for example
   with `checked by owner`.

   **Table as proof.** The record is not in git, so in a checkout that did not do the run, the run table
   on the merged PR is the proof that the run passed. This applies only when no run happened in this
   checkout: it has no record for vX.Y.Z, or it has one with no paths, the result `waits` and no
   `hold:` line.

   Find the comment with this query (the owner's login, the whole first line
   `Release run vX.Y.Z`; the newest one, if there are several), in all pages:
   `gh api --paginate repos/tmathura/copilot-plugin-cc/issues/<pr>/comments --jq '.[] | select(.user.login == "<owner login>" and ((.body | split("\n")[0] | rtrimstr("\r")) == "Release run vX.Y.Z")) | .id'`
   Read its body with
   `gh api repos/tmathura/copilot-plugin-cc/issues/comments/<id> --jq .body` into a scratchpad
   file, and run `scan --place <the comment's URL> --public true` and a read on it before you
   judge the rows ("Sensitive text" in `EXPORT.md`). A public secret takes "A public secret" in
   `EXPORT.md`. The table is the proof when it has one row for each step, 1 to 9, and the result of each
   row is `pass`. A `fail` or `unsure` row, a missing step, a table that cannot be read, or no such
   comment is no proof: the release waits for the owner. If a `gh` call fails, run it once more. If it
   fails again, stop and report it, as for `gh release view` above: write no record and no `hold:` line.
   (When "Record" makes this check, a `gh` call that fails twice has the result that "Record" gives.)

   When the table is the proof, write no record, change no record and add no `hold:` line.

   When `workflow-manual` Step 9 called this step, a stop here returns there: Step 9 does its
   point 9 (the ticks and the history export) and then stops. At the start of `workflow-auto` it stops and
   reports as above. A public secret still stops at once.

## Step 9 of the release run

| Step | Pass when |
| --- | --- |
| 9 The CI run on the merge commit ("CI" in "Repo" in `REFERENCE.md`). Run its commands from the main checkout, because the throwaway repo has no `origin` | Find the push run: `gh run list --workflow pull-request-ci.yml --branch main --event push --commit <merge commit> --json databaseId,status,conclusion,url` (the full 40-character SHA). If none is listed yet, wait with a background `exec sleep 30` (`run_in_background`) and look again, up to 20 times. Wait for the run with a background `exec gh run watch <run id> --exit-status`, with a background `exec sleep 1800` timer that is stopped when the watch ends. A watch that still runs when its timer ends is stopped (`TaskStop`). Then read `gh run view <run id> --json status,conclusion,attempt`, because the exit code does not say why the watch ended. A run that another session has rerun, so that it is at work again, is watched once more. `success`: pass. Any other conclusion: an `attempt` above 1 had its rerun already. When it is 1, rerun the run once with `gh run rerun <run id> --failed`, wait until `attempt` is higher (as for a missing run), then watch and read it again. When GitHub refuses the rerun because the run is too old, its conclusion counts as the one after a rerun. After the rerun, `success` is pass and `failure` is `fail` (a red CI run). Anything else (no run, a run that did not finish, another conclusion, a `gh` error) is `unsure`. The note gives the run link |

## A red CI run on `main`

`workflow-auto` uses this section for each red push run of `pull-request-ci.yml` on `main`: after a merge,
also of an export PR, at its start, and for step 9 of a release run. (`workflow-manual` reruns the run once
and reports it. Only its release run makes a ticket.) A run is red when it is still `failure` after its one
rerun (step 9, above). Then take the first case that fits:

1. **A ticket with a line `CI fix:` is open.** It covers each red run until it is closed, so make no other one.
   Name it in the report. When this command fails twice, stop the run early:
   `gh issue list --author @me --state open --limit 1000 --json number,body --jq '.[] | select(.body | test("(^|\n)CI fix: ")) | .number'`
2. **No such ticket, but the file `$WT_ROOT/ci-run-<run id>.md` exists.** The run had its ticket, or a create
   went wrong. List the run under "For you" and stop the run early. The owner reruns the CI run, or makes a
   ticket with the line `CI fix: <run id>`.
3. **Neither.** Claim the run: `mkdir -p "$WT_ROOT"`, then
   `(set -o noclobber; echo '<merge commit>' > "$WT_ROOT/ci-run-<run id>.md")`. When this fails, do as in case 2.
   Then create the fix ticket with `workflow-ticket`, once, with no retry. The draft is approved by this rule.
   Create it also when a related ticket is open, and name that one in it. It has the `bug` type label, the job
   and its first error under `## Problem`, and the line `CI fix: <run id>`. When the ticket of the merge commit
   has a `CI fix:` line itself, the new one also gets the `question` label. In a release run, "Result" in `RELEASE.md` makes the ticket.

While the newest run on `main` is red, an open ticket with a `CI fix:` line that cannot run (Not done, held, or
skipped) stops a backlog run early, also at the start of a later run. While it is red, a one-ticket run
reports the `CI fix:` ticket and stops, also when that ticket can run, unless its issue is that ticket.
