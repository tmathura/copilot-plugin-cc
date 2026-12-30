# workflow: release run and publishing

Moved out of the "Release" section of `REFERENCE.md`. Its "Reading these files" section says when
to read this file. "Is this ticket a release?" stays there. "Record", Setup step 1 and step 9 of the
release run are in `RELEASE-RECORD.md`. `workflow-manual` Step 9 is in
`.claude/skills/workflow-manual/pr-and-merge.md`.

### Release run

The run that Principle VI asks for before a release is published. The owner or Claude does it after
the merge, on the owner's system, on the merge commit. It covers what Principle VI lists, nothing
more. Claude does it with no new script.

**Where.** Only on the owner's system, which is Windows today. If `node -p process.platform` does
not print `win32`, the run is `unsure`: claim the version and write the record (Setup steps 1 and
2, but create no path), with the result `waits`, so the release waits for the owner and later runs
see it. Such a record (no paths, result `waits`) is the one record the owner may delete, so that a
run on the owner's system can claim the version.

**Safety.** Use the real `claude` and `copilot` CLIs and the logins already there. Never print or
store a token. Never print the environment (`env` or `printenv` with no command, `set -x`). The
table notes are short summaries in your own words, not raw output.

**Record.** The rules for the record are in "Record" in `RELEASE-RECORD.md`. Read that file before a
run.

**Setup.**

1. Do "Setup step 1" in `RELEASE-RECORD.md`. Go on only when no release exists and this run claimed
   the version.
2. Write the record. The three paths are the release worktree `$WT_ROOT/release-X.Y.Z`, the
   throwaway repo `$WT_ROOT/release-repo-X.Y.Z` and the data folder `$WT_ROOT/release-data-X.Y.Z`.
   Check that none of them exists; any folder that exists, also an empty one, did not come from
   this run. If one exists, create nothing and run no
   cleanup: the run is `unsure`, mark that path `existed before`, set the record's state to
   `manual`, and post the table. Otherwise mark each path `created` in the record right after
   making it (steps 3 and 4).
3. `git -C "$MAIN" worktree add --detach "$WT_ROOT/release-X.Y.Z" <merge commit>`. The main
   checkout is not touched.
4. Make the throwaway repo: `git init`, one commit, one staged change and one untracked file. Write
   the first commit's SHA to the record. Make the data folder with `mkdir`.

**Commands.** Run every command in the throwaway repo, with `env -u COPILOT_COMPANION_PLUGIN_DATA`,
so nothing touches the installed plugin's jobs or gate. In a foreground call, use a subshell,
`(cd "<repo>" && <command>)`, so the shell does not stay in the throwaway repo: from there the
`MAIN=` line would find the wrong repo, and Windows cannot delete a folder that a shell is in.

- Slash commands: `env -u COPILOT_COMPANION_PLUGIN_DATA -u CLAUDE_PLUGIN_DATA claude -p --settings '{"enabledPlugins":{"copilot@tmathura-copilot":false}}' --plugin-dir "$WT_ROOT/release-X.Y.Z/plugins/copilot" '/copilot:<command> <args>'`.
  `--settings` turns off the installed plugin of the same name for this run, so the commands come
  from the merge commit. The commands carry their own `allowed-tools`.
- Steps that need several turns in one session call the companion directly, with a fixed session
  id and the data folder:
  `env -u COPILOT_COMPANION_PLUGIN_DATA CLAUDE_PLUGIN_DATA="<data folder>" COPILOT_COMPANION_SESSION_ID=<id> node "$WT_ROOT/release-X.Y.Z/plugins/copilot/scripts/copilot-companion.mjs" <command> <args>`.
  The Stop hook is `scripts/stop-review-gate-hook.mjs`, run the same way.
- Run the Stop hook and the `claude -p` reviews as background Bash calls (`run_in_background`). They
  can take longer than the 600 s limit of a foreground call. Write them in the form that
  "Background calls" in `REVIEW-LOOP.md` gives, with `cd "<repo>" && exec <command>`. A background call's shell ends
  with its command, so it does not stay in the throwaway repo. Start a background
  `exec sleep 1800` timer with each, and stop it when its call ends. A call that still runs when its
  timer ends is stopped (`TaskStop`), and its step is `unsure`.
- Write a path that a program reads from a file (the hook input) in the form that
  `git rev-parse --show-toplevel` prints (`C:/...` on Windows), not as `/c/...`.

**Steps.**

| Step | Pass when |
| --- | --- |
| 1 `/copilot:setup` | It says ready |
| 2 `/copilot:review --wait` | A review. The repo is unchanged: `git status --porcelain`, `git stash list`, `git rev-parse HEAD`, `git ls-files -s` (the index) and `git hash-object` of each file in the working tree (also the untracked one) are the same before and after |
| 3 `/copilot:adversarial-review --wait` | A verdict. The repo is unchanged, checked as in step 2 |
| 4 A background `task --background --write` (a small change), then `status` and `result` | Before the task, pick one tracked file, write its `git hash-object` to the record, and ask the task to change exactly that file. Pass: the job completes, `result` shows its output, and that file's `git hash-object` now differs from the recorded one (Setup's own staged and untracked changes do not count). A change to another file only is `fail` |
| 5 A background task, then `cancel` while it runs | `cancel` exits 0 and the job is `cancelled`. A cancel that says the job already completed or already failed means the task ended first: run the step once more with a longer task; if it happens again, the step is `unsure`. Any other failed cancel is `fail`; write its message to the record. Its `pid` and `copilotPid` (from `status --json`, read while it ran, and written to the record) are gone: `process.kill(pid, 0)` in `node` throws with code `ESRCH`. A pid that still answers is `fail`; any other error is `unsure`. Where Copilot's sandbox refuses the shell command, cancel a running read-only task instead |
| 6 Reset the throwaway repo to its first commit (`git reset --hard <first commit>`, `git clean -fd`), so the gate sees only the planted bug. `setup --enable-review-gate`, make a change with an obvious bug, write `{"session_id": "<id>", "cwd": "<repo>", "last_assistant_message": "<what changed>"}` to a file in the scratchpad (not in the repo) with the file tool, and run the Stop hook with `< "<file>"` | The hook prints `"decision":"block"` with a reason that names the planted bug. A block for another reason is `unsure` |
| 7 Commit the planted bug in the throwaway repo, so that its fix shows in the diff. `git status --porcelain` must then be empty. Fix the bug, leave the fix uncommitted, and check that `git diff` shows it. Write a new hook input whose `last_assistant_message` describes what that diff shows, and run the Stop hook again. If this step must run once more, run only the hook again: a second commit would hold the fix | The hook ran a review (a new job in `status --json`) and does not block. A block is `unsure`, because the review is the model's opinion |
| 8 `setup --disable-review-gate` | `setup --json` shows the gate off |
| 9 The CI run on the merge commit | "Step 9 of the release run" in `RELEASE-RECORD.md` says |

Judge each step by facts where they exist (the exit code, `git status`, the pids, the hook's
decision), not only by the model's words. Run a step that fails on timing once more before it
counts as failed. A step is `unsure` when the run cannot start (a missing CLI, no login, setup not
ready), when a permission is denied, when the Stop hook writes a note on stderr that the gate did
not run, or when Claude cannot read the fact.

**Cleanup.** On every exit, also after a failure, before the table is posted. The one exception is
a Setup that found a path that existed before: that run created nothing, so it runs no cleanup and
does not touch the gate or any job.

1. Turn the gate off and check it with `setup --json`. A gate that `setup --json` shows on is a
   failed step. When the throwaway repo or the data folder is already gone, the gate is gone with
   it; when it cannot be checked otherwise, the run is `unsure`.
2. Stop the run's processes:
   - Cancel every job of this run that has not finished.
   - Read `status --all --json` from the data folder. It also lists the Stop hook's jobs. Do not
     cancel a `cancelled` or `failed` job again: its stored pid may belong to another program by
     now, and cancel ends it with `taskkill /T /F`. Write the pids it still names to the record.
   - A cancel that says the job already completed or failed is fine. Write the message of every
     other failed cancel to the record, as step 5 does.
   - Check every pid in the record: the job pids, and the pids that the cancel messages name. Each
     must be gone (`ESRCH`).
   - The jobs of the `claude -p` steps live in Claude Code's own data folder, which cleanup does not
     read. The record notes when each `claude -p` call starts and ends. A call that was stopped
     (`TaskStop`), that gave no result, or that has no end in the record may leave `claude`, `node`
     and `copilot` processes: treat it like a pid that still answers. The owner finds them in Task
     Manager by their start time, after the record's start.
   - If a pid still answers or cannot be read, the run is `unsure`. Keep the folders, set the
     record's state to `manual`, and stop the cleanup here. The owner ends each listed process by
     hand, after checking its name in Task Manager (pids are reused). Then the owner deletes the
     paths and sets the record to `closed`.
3. For the paths the record marks `created` only: `git -C "$MAIN" worktree remove --force
   "$WT_ROOT/release-X.Y.Z"` (no `worktree prune`: it acts on every worktree of the repo), and
   delete the throwaway repo and the data folder. A worktree still in `git worktree list`, or a
   folder that is not empty, makes the run `unsure`: write what is left to the record, which stays
   `open`, and the owner removes it. An empty folder that the OS locks is only reported.
4. When nothing is left but such empty folders, set the record to `closed`.

**Table.** The table (step, `pass` / `fail` / `unsure`, a short note) is a comment on the merged PR
whose first line is `Release run vX.Y.Z`. It is also the source of the release run entry in
`docs/history/` (`EXPORT.md`). Before each post or edit of it, also when a table from a record is
posted, run both checks of "Sensitive text" in `EXPORT.md` on the table file. Before posting, look for a comment by the owner's login
that starts with that line, with the query in "Table as proof" in `RELEASE-RECORD.md` (the `id` is the number the edit needs). If there are several, use the newest (the last id). If
there is one, first check its live text: write it to a scratchpad file with
`gh api repos/tmathura/copilot-plugin-cc/issues/comments/<id> --jq .body`, and run
`scan --place https://github.com/tmathura/copilot-plugin-cc/pull/<pr>#issuecomment-<id> --public true`
on it, with `--acknowledged` when the list exists, and a read ("Sensitive text" in `EXPORT.md`).
A secret in it takes "A public secret". A private detail in it that is not acknowledged is not
edited: keep the table in the record, and the release waits for the owner. When the check finds
nothing new, edit it
(`gh api -X PATCH repos/tmathura/copilot-plugin-cc/issues/comments/<id> -F body=@<file>`).
If there is no such comment, post it with `gh pr comment <pr> --body-file <file>`. Then mark it posted in the record.
If the post fails, or the comment cannot be found, keep the table in the record ("Result" says
what follows).

**Result.** Write the result to the record: `failed` for a failed step (step 9 failing is a red CI
run on the merge commit), `ready` when the run allows publishing, `published` once the release counts
as published, and `waits` for every other outcome. The answer **Not now** changes `ready` to `waits` at
once. So does each stop of "Publishing" that makes the release wait for the owner.

- The table is not on the PR (the post failed): do not publish. The release waits for the owner,
  who finds the table in the record and posts it.
- Every step passed, the cleanup state is `closed`, and the table is on the PR: the run allows
  publishing, when **Tag check** in "Publishing" allows it too. Do that check now, before the owner is
  asked, and again right before the create. (Cleanup that is not `closed` makes the run `unsure`.)
- A step failed: do not publish. The fix is a new ticket and a new patch release (Principle VI).
  When step 9 failed, take the case of "A red CI run on `main`" in `RELEASE-RECORD.md` first. In its case 1, add to
  the open ticket what this item gives a new one (the `Release fix:` line, the note, and the `question` label when
  it is due), write its number to the record, and create none. In its case 2, create none, also when
  another step failed: the record then names no ticket, so it is not finished, and the owner makes the ticket.
  Otherwise:
  Write `fix ticket: creating` to the record, then create that ticket with `workflow-ticket`. The
  draft is approved by this rule, so pass it as approved: the `bug` type label (plus `question` in
  the case at the end of this item); the title
  `Fix release run step <n> of vX.Y.Z`; the four sections of "Tickets" in `docs/development.md`,
  filled from the checked run table, with the draft checked too ("Sensitive text" in `EXPORT.md`) (Problem: the failed step and what it showed); the line
  `Release fix: vX.Y.Z, step <n>` (`step 9` for a red CI run, which also gets the line `CI fix: <run id>`); and a note that its `CHANGELOG.md`
  entry must also say what vX.Y.Z changed ("Release" in `docs/development.md`). Write its number
  to the record. If it cannot be created, or a record
  still says `creating` with no number (a crash), the record is not finished: the owner looks for
  the ticket with
  `gh issue list --state all --author @me --search '"Release fix: vX.Y.Z" in:body'`, creates it if
  there is none, and writes its number to the record. When the PR's own ticket already has a
  `Release fix:` or `CI fix:` line (a fix that failed again, maybe because of the environment), still create the
  ticket, but add the `question` label to it: no run takes it until the owner has looked, and the
  record also needs `checked by owner` ("Record" in `RELEASE-RECORD.md`).
  This rule wins over the one for a table that is not on the PR: a failed post alone does not
  retire the version, but it does not save a version whose step failed.
- A step is `unsure`: do not publish. The release waits for the owner, who does the open steps by
  hand on the merge commit, updates the table on the PR, and publishes, as "Publishing" says, only when
  every step passed.
- After `gh release create`, whether it worked or failed, read the release with the call of "Read the
  release" ("Record" in `RELEASE-RECORD.md`), and do **Tag check**. Run a command that fails once more,
  here also the one of **Tag check**. The release counts as published only when both commands worked, the
  call prints a line `false`, and the tag points to the merge commit.
  GitHub's list can show a new release a moment late. So when this run saw the create end with exit 0, and
  the call works but prints nothing, wait 10 seconds (a background `exec sleep 10`) and read again, until a call
  that works prints something, or 6 calls that worked printed nothing. A call that fails runs once more at once, and
  its output does not count. Two failures in a row end this too. Do **Tag check** after the last read. After a
  create that failed, or whose end this run did not see, one empty read is the answer.
  A release that does not count as published waits for the owner, with what you found. Once it counts as
  published, set the result to `published` (the owner does the same after publishing by hand).

### Publishing

**Latest.** Do it before the tag check. List the published releases:
`gh api --paginate repos/tmathura/copilot-plugin-cc/releases --jq '.[] | select(.draft or .prerelease | not) | .tag_name'`.
Compare the versions as numbers, part by part. When one of them is higher than X.Y.Z, add
`--latest=false` to `gh release create`, so the newer release stays the latest. If the command fails twice,
do not publish: the release waits for the owner.

**Tag check.** Do it right before each `gh release create`: after the notes are ready, and after any
answer of the owner. It holds too when the owner publishes by hand. Run
`git -C "$MAIN" ls-remote origin "refs/tags/vX.Y.Z" "refs/tags/vX.Y.Z^{}"` (full ref names, so a
tag such as `release/vX.Y.Z` does not match; the main checkout, because the throwaway repo has
no `origin`). If the command fails, do not publish: the release waits for the owner. Empty output from
a command that worked means there is no tag. A tag that exists must point to the merge commit. Compare
the commit in the line that ends in `^{}`, or in the only line when there is no such line. If it is another
commit, do not publish, never move the tag, name that commit in the report, and the release waits for the
owner.

**Make the tag.** Only right before the create, after any answer of the owner (the early tag check in
"Result" makes no tag): when the tag check finds no tag, make it with
`git -C "$MAIN" push origin <merge commit>:refs/tags/vX.Y.Z` (the full 40-character SHA). Never add a
force option. Git refuses this push when the tag exists on another commit, so a tag that came in
between cannot win. If the push fails, do not publish: the release waits for the owner. After the push,
do the tag check once more. It must show the merge commit.

`gh release create` then runs with `--verify-tag`, so it stops when there is no tag. That option checks only
that the tag exists, not its commit. When someone moves the tag in the seconds before the create, only
the check after the create ("Result") sees it. When someone deletes it after `gh` looked for it, GitHub
makes it again on the commit of `--target`, so that option stays. When the create fails, the tag stays too.
Do the check in "Result" first, because a call that failed can still have made the release. When that check
does not count it as published, the release waits for the owner, who publishes by this section. Never
move or delete a tag.

A merged PR that raised the plugin version (`npm run check-version` on `main` prints a new `X.Y.Z`)
is a release. Publish it like upstream (https://github.com/openai/codex-plugin-cc/releases), with
the version's summary from `CHANGELOG.md` on top:

| Part | Value |
| --- | --- |
| Tag | `vX.Y.Z` on the merge commit on `main` |
| Title | `vX.Y.Z` (the first release, `v1.0.0`, is titled "Initial Release", as upstream's is) |
| Notes | The `### X.Y.Z` entry from `plugins/copilot/CHANGELOG.md`, then GitHub's generated notes ("What's Changed", "New Contributors", "Full Changelog"), in one checked file |

The PR that raises the version also adds its entry to `plugins/copilot/CHANGELOG.md`: a `### X.Y.Z`
heading at the top of the "Copilot plugin" section, with a few plain bullets that say what changed
for users. The summary lives in the repo, so it survives a move away from GitHub. The full PR list
comes from `git log --oneline v<previous>..v<version>`.

The generated notes are made once and put after the summary in one file. That file is checked
("Sensitive text" in `EXPORT.md`), shown as the preview, and published as it is, with no
`--generate-notes`, so the text that was checked is the text that is published. A private detail
is replaced in the file and listed; a secret takes "A public secret" before any preview.

The generated part goes to a file of its own first. If the `gh api` call fails, or its file holds
no text, run it once more. If it fails again, do not publish: the release waits for the owner.

```bash
# The CHANGELOG entry for X.Y.Z, without its heading:
awk '/^### X.Y.Z/{f=1;next} /^##/{if(f)exit} f' plugins/copilot/CHANGELOG.md | sed '/^$/d' > "<scratchpad>/release-notes-X.Y.Z.md"
# The generated part, on its own (go on only when the call worked and the file holds text):
gh api repos/tmathura/copilot-plugin-cc/releases/generate-notes -f tag_name=vX.Y.Z -f target_commitish=<merge commit> --jq .body > "<scratchpad>/release-generated-X.Y.Z.md"
grep -q '[^[:space:]]' "<scratchpad>/release-generated-X.Y.Z.md" || exit 1   # a failed or empty call: run it once more, then wait
# A blank line, then the generated part:
echo >> "<scratchpad>/release-notes-X.Y.Z.md"
cat "<scratchpad>/release-generated-X.Y.Z.md" >> "<scratchpad>/release-notes-X.Y.Z.md"
```

Check the file, note its `git hash-object --no-filters`, and show it. Get the owner's answer, when one is
asked for. On **Publish**, or when no answer is asked for, write the `publish answer` line to the record, with the hash
that you noted. Then, in this order:

1. Compare the hash of the file with that line.
2. Do **Latest**, **Tag check** and **Make the tag** (above).
3. Compare the hash once more.

With another hash, do not go on: do what "Record" in `RELEASE-RECORD.md` says for a notes file that does not have
the hash of the line. A tag that is made already stays, as after a create that failed. The owner who publishes by
hand needs no line and does not compare. Only when all of this allows it, publish the file as it is, in a call of
its own, with `--latest=false` when **Latest** says so:

```bash
# Do Latest, Tag check, Make the tag and the second compare (above) now. Go on only when they allow it.
# Add --latest=false when Latest says so.
gh release create vX.Y.Z --verify-tag --target <merge commit> --title "vX.Y.Z" --notes-file "<scratchpad>/release-notes-X.Y.Z.md"
```

Known issues go in tickets and the README, not in the release notes.

