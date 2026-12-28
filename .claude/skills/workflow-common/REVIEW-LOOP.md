# workflow: local review loop

## Local review loop

The local reviewers are the rows of the first table in "Reviewers" in `REFERENCE.md`. Read the file of
each one in `reviewers/` before its first call: it gives the readiness check, the call for each kind of
review, and how to recover a call. A reviewer that is not installed or not ready is left out, and the
user is told the fix that its file gives.

- Each round, run each ready local reviewer at the same time: foreground Bash calls in one message, each
  with the longest Bash timeout (600000 ms). Give all of them the same scope and focus text. (The code
  review round runs them in the background, below.) A call that hits that limit is recovered ("Wait and
  recover", below); the review is not started again.
- If only some local reviewers are ready, run the loop with those. If none is, skip the loop.
- Branch scope reads commits only. Commit first.
- Before each call, read `EXPORT.md` (by the read-once rule) and run both checks of its "Sensitive
  text" on all the text the reviewer gets, as "Before a reviewer starts" there says. A find is
  replaced where it is (in the prompt file or focus text, or in the file itself, as before a commit),
  listed, and checked again before the call; a public secret takes "A public secret". A find on a
  removed line of a diff stops the call.
- A plan-mode plan is outside the repo. Write the plan and the request into the prompt file.
- The focus text names the agreed plan. It asks the reviewer to check that the work does what the
  plan says and nothing more, and to look for failure paths that have no test.
- For a spec and an assessment, a text of "Focus text by kind of review" (below) takes the place of this one.
- **The spec review page is not reviewed.** It is a generated copy of the files in its folder. The
  skill built a page when every version of it that the branch has or had carries the skill's marker
  (Step 1 of `spec-review-page` gives the marker test; read an old version with `git show`). When the
  ticket's spec or bug folder has or had such a page, each focus text and each prompt file says, with
  the real path:
  `Skip <folder>/review.html. It is generated from the other files in its folder. Do not read it and
  report no finding on it, also when the review context shows it.` `code-review` and the docs check
  get the same instruction in every round. Any other `review.html` is reviewed like the rest of the
  files.
- Each round: run the reviewers, then check the findings of all of them ("Checking review findings" in
  `REFERENCE.md`). Tag each finding with its reviewer's record name. When more than one finds the same
  thing, check it once.

The loop ends when one of these is true. Test them in this order. In a review with the spec text or the
assessment text, each file must also be read ("Files that nobody read", below):

1. The round has findings, and each one was rejected in an earlier round and is rejected again.
2. Every reviewer that ran says `approve`, and no finding of the round is confirmed or unclear.
3. No finding of the round changes a requirement or a contract ("No requirement or contract
   change", below). Test this after the round's fixes and checks, and before its record.

While none of them is true, keep going without asking. Ask only the question of end condition 3, or for an unclear
finding or a change of the scope ("Checking review findings" in `REFERENCE.md`), or for a file that nobody read
("Focus text by kind of review", below), or when 10 rounds have run: **One more round (Recommended)** / **Reject the
open findings, each with its reason** / **Stop**. No finding is open at the merge: the constitution allows a merge
only when each one is fixed or rejected with a reason.

### Focus text by kind of review

A code review uses the focus text above. A spec (after `/speckit-analyze`, in Step 1 and in Step 4) and a bug
assessment use one of these texts in its place, with the line on `review.html`. The reviewers get the planning folder
before it is committed, and the review context leaves out an untracked file over 24 KB. So the text gives the path of
each file.

- `<files>` is every file below `<folder>`, but not a `review.html` that the skill built.
- `<issue>` is what the plan must meet: the text of the issue without its plan comparison. With no issue yet, it is
  the task description with the owner's answers. In a focus text, it is on one line, quoted as "Shell and paths" in
  `REFERENCE.md` says.
- Step 7 of an upstream port with the verdict `invalid` uses the assessment text too, without its last sentence,
  because that call has its own verdict form.

**Spec:**

> Read each of these files directly, from start to end: <files>. The review context can leave out a large file. When
> a read is refused or cut off, read the file by line ranges, to its last line. List in your summary the files that you
> read in full, and each part that you could not read. The plan must meet this: <issue>. Check for: something that the
> issue asks for and the spec leaves out, or the other way round; a requirement with no task, or a task with no
> requirement; a contradiction between spec.md, plan.md and tasks.md; an acceptance criterion that no test can prove; a
> change to a published contract (a command, a flag, an output shape or a file format) that the spec does not name;
> scope that the spec accepts only because the code already works that way.

**Assessment** (in the prompt file):

> Read <folder>/assessment.md directly. When a read is refused or cut off, read it by line ranges, to its last line. Say
> in your summary that you read it in full, or name each part that you could not read. The issue asks for this: <issue>.
> Check that: the assessment leaves out nothing that the issue asks for; the cause is the real one, shown in the code,
> and not the guess of the reporter; the fix is the smallest one that removes the cause, or for an upstream port, the
> upstream change; the listed tests would have failed before the fix; the Constitution Check is honest. For the verdict
> `invalid`, there is no fix: check in place of the cause, the fix and the tests that the code shows why the bug does
> not apply. Give each finding with its file and line. End with `approve` or `needs-attention`.

**Files that nobody read.** A review with one of these two texts ends only on a round in which at least one reviewer
says of each file that it read it in full. The next round asks again for a file that no reviewer read. When none reads
it then either, ask the owner: **Stop (Recommended)** / **Go on** (`workflow-auto`: Not done). After **Go on**, the
file counts as read. Name it in the line on the plan review in `## Plan comparison`, and under "Not checked:" in the PR.

### No requirement or contract change

End condition 3 covers the plan review, the code review round, and the local review round of
PR review loop step 5. It does not cover the rest of the PR review loop.

It is true when the round has no unclear finding, and no confirmed finding changes a requirement,
an acceptance criterion, a decision, the scope, a published contract or an output shape. In a code
round, a finding that shows that the code breaks one of these counts as such a change. A fix that only
adds a test, or only corrects wording and changes none of these, does not.

It is not true when:

- a reviewer that was ready when the round started gave no report in it (its call failed, or it gave
  no verdict);
- in a review with the spec text or the assessment text, a file does not count as read ("Files that nobody read", above);
- the round leaves a `not applied:` line (below);
- the round reviews commits, and `HEAD` is not the head that `git rev-parse HEAD` gave before the
  reviewers started. Read it again just before you write the record, also after an answer of the
  owner. Then write the line `head moved: the next round reviews the whole branch` in the record,
  and run that round.

When it is true, `workflow-manual` asks: **End the loop here (Recommended)** / **Run one more round**.
`workflow-auto` ends the loop, and lists the round's applied and rejected findings under "To
verify".

**A change of the scope** is a fix that the issue and the agreed plan do not ask for, and that does one of
these: it adds a dependency; it changes a published contract (a command, a flag, an output shape or a file format) or
the constitution; it changes or drops a requirement, an acceptance criterion or the agreed approach; or it does other
work. "Checking review findings" in `REFERENCE.md` says who decides it. A fix that only brings the code back to the
issue or the plan is no change of the scope. Neither is a refactor that the change needs (constitution, "Development
workflow"), when it adds no dependency and changes no contract, no requirement, no acceptance criterion, not the agreed
approach and not the constitution: add it to the planning notes, then make it. (To use existing code in place of planned
new code is no change of the approach, unless the plan decided against that code.) In a plan review, neither is another
approach to the same requirements, when it does none of the other things above. Apply these without a question.

**An existing test.** In the reviews that end condition 3 covers, a fix that changes a test that
`origin/main` has is never applied by this rule. Before such a fix, `workflow-manual` asks, also when
no test failed. `workflow-auto` takes its row "A test would need changing".

**A finding that is not applied.** A confirmed or unclear finding that is skipped, or whose fix the
owner does not allow, gets the line `not applied: <reviewer>: <finding>: <reason>` in the round's
record, with a blank line after it. It is still open. A change of the scope that the owner leaves out is rejected
instead, and is not open.

**The end line.** The record of a round that ends the loop by this rule ends with this line, after
a blank line: `loop ended: no finding changed a requirement or a contract`. In a commit, the
trailer comes after it. The record is:

- plan review: the line on the plan review in the `## Plan comparison` section of the issue, or of
  the ticket draft when there is no issue yet;
- code review round: the body of the round commit. Before the end line, it has the line
  `reviewed head: <sha>`, the head noted before the reviewers started, with a blank line after it. The
  end line counts only when `<sha>` is the parent of the round commit. If it is not, the next round
  reviews the whole branch. The end line does not count either when the round commit (`git show`) holds
  a change that no finding in its body explains, such as an edit of the owner: run the checks, then the
  next round. Before Step 8, the running session makes the same tests as a resume (below);
- PR review loop step 5: the body of the commit of step 6. The line speaks of the loop of step 5
  only.

**Resume.** A resume does not reopen a loop whose newest record has an end line that counts. For a
code review round, first make the two tests above. The resume still goes on from where the run stopped:

- plan review: go on with the step after it;
- code review round: skip Step 7, and go on with the first step after it that is not done, with a
  PR or without one: the spec review page where it applies, the push and the PR body (Step 8), then
  Step 8b. A merge commit or a new Step 4 change after the round commit, also one that is not
  committed, starts a new loop. The commit of the spec review page and the commits of the PR review
  loop do not;
- PR review loop step 5: when no commit but one of the spec review page is after the commit of step 6,
  and the working tree is clean but for that page and for untracked files that are not the ticket's,
  steps 5 and 6 are done: go on at step 7 of that loop.
  (Other changes that are not committed belong to a later round.) When the commit is pushed already, do
  what is left of steps 7 to 9.

### Background calls

The blind plan and the code review round start the local reviewers as background Bash calls
(`run_in_background`). Read each call's output when it ends.

In each background Bash call that may be stopped with `TaskStop`, the last command is
`exec <command>`, and nothing else in the call starts a process. Only these may come with it: the
`MAIN=` and `WT_ROOT=` lines before it, a `cd "<dir>" &&` in front of the `exec`, and an input
redirect from a file, `< "<file>"`, at its end. The command starts with a program name or with
`env`, never with `VAR=value`. For example:

```bash
exec sleep 1800
exec node "<reviewer script>" task --prompt-file "<file>"
cd "<repo>" && exec env -u COPILOT_COMPANION_PLUGIN_DATA CLAUDE_PLUGIN_DATA="<data folder>" node "<script>" < "<file>"
```

With `exec`, `TaskStop` ends the program itself, also on Windows. It does not end the processes that
the program started, such as a reviewer's own CLI, or the children of `claude -p`: the rules for a
possible leftover process still apply to them.

- Start a background `exec sleep 1800` with each call (a retry too). Stop the timer with `TaskStop`
  when its call ends.
- A call that ended with an error, or with no plan or no verdict, runs once more.
- A call that still runs when its timer ends is stopped with `TaskStop` and does not run again. Name it
  in the report as a possible leftover process.
- A reviewer whose call was stopped, or whose code review round call failed twice, is not ready for
  the rest of the ticket, and the rules for a reviewer that is not ready apply. (A blind-plan call
  that failed twice: see "Blind plan" in `REFERENCE.md`.)
- A failed call never counts as `approve`.

**Wait and recover.** A foreground call of a local reviewer that hits the Bash time limit (600000 ms)
can still run: the Bash tool moves it to the background, and its job goes on. Do not start the review
again. From then on it is a background call, and the rules above hold for it. When it moves, start
`exec sleep 1200` as its timer, in place of `exec sleep 1800`, so that it has 30 minutes in all. Its
answer is in the output of that background call when it ends.

When that output is lost, for example after a summary of the conversation, read the job in the same
checkout. `<reviewer script>` is the script path in the reviewer's file:

1. `node "<reviewer script>" status --json` lists the jobs. The job of the call has its `kind` and a
   `startedAt` in the seconds after the call began. An earlier round can have a job of the same kind.
   When no single job fits, handle the call as one that was stopped: it does not run again.
2. `node "<reviewer script>" status <job-id> --wait`, with the longest Bash timeout (600000 ms), waits
   240 seconds at most. Run it again while the job is still active, until 30 minutes after its
   `startedAt`. A job that is still active then is stopped with
   `node "<reviewer script>" cancel <job-id>`, and does not run again.
3. `node "<reviewer script>" result <job-id>` prints the whole answer.

### Code review round

`workflow-manual` Step 7 reviews the committed branch with these reviews at once in each round:

- each ready local reviewer with the branch review call of its file, as a background call;
- while they run, `code-review` and the docs check that Step 7 describes, on a range of commits.
  Look only at the commits made on this branch itself, not the ones that a merge brought in
  (`--first-parent`). Find the newest one that is a merge commit (it has two or more parents) or
  has the subject `[#<n>] Address review round <k>`. The command prints it as
  `<sha>|<parents>|<subject>`. If it prints nothing, the branch has no such commit:

  ```bash
  git log --first-parent --format='%H|%p|%s' origin/main..HEAD | grep -m1 -E '^[0-9a-f]+\|([0-9a-f]+( [0-9a-f]+)+\||[0-9a-f]+\|\[#<n>\] Address review round [0-9])' || true
  ```

  Then:
  - an `Address review round` commit: review only the commits since the last round, `<sha>^..HEAD`
    (`<sha>^` is the head that the round reviewed). When its body has a `head moved:` line, or an end
    line that does not count ("No requirement or contract change"), review the whole branch;
  - a merge commit, or nothing (the first round): review the whole branch, `origin/main...HEAD`.

The round waits for all of them. A `code-review` or docs-check finding is checked like any other
finding. For the end rule above, `code-review` with the docs check, and with `/speckit-analyze` where
Step 7 runs it, counts as one more reviewer. It says `approve` when it ran, reported, and has no
finding left that is not rejected. An empty list of findings is a report. A `code-review` or
`/speckit-analyze` run that fails, or ends with no report, never counts as `approve`. Handle it as a
step skill that fails ("Questions to the user" in `REFERENCE.md`). When no local reviewer is ready,
skip only their part of the round. The PR names each of them as not available.

`code-review` keeps no record between rounds, so the round keeps its own:

- **The record.** The `[#<n>] Address review round <k>` commit body gives each rejected finding as an
  entry, `rejected: <reviewer>: <finding>: <reason>`, with a blank line after it. `<reviewer>` is the
  record name in "Reviewers" in `REFERENCE.md`, or `code-review`, `docs check` or `speckit-analyze`. A
  repeat that is rejected again for the same reason gets no new entry. The lines `not applied:`,
  `head moved:`, `reviewed head:` and `loop ended:` go in the same body. A round that fixes nothing but
  has a new entry or one of these lines still commits: pass `--allow-empty` to `workflow-commit`. A
  round that fixes nothing and has none of them makes no commit.
- **The round number** is the number of round commits on the branch plus one. A merge of
  `origin/main` does not reset it, and PR review loop commits have another subject:

  ```bash
  git rev-list --count --first-parent --grep='^\[#<n>\] Address review round [0-9]' origin/main..HEAD
  ```

- **Rejected findings reach `code-review` (from round 2 on).** At the start of each round, collect them:

  ```bash
  node .claude/skills/workflow-common/collect-rejected.mjs <n>
  ```

  Exit 3 is not a failure: an entry was in another form, and the list on stdout has it in the right
  form. Use the list, and name the commits and lines from stderr once in the report of the round.
  Handle exit 2 as a step skill that fails ("Questions to the user" in `REFERENCE.md`).

  Give `code-review` the range, then this text and the whole list:
  `Earlier review rounds rejected these findings, with these reasons. Do not raise them again in
  other words; raise one only with new evidence:`. The docs check and step 6 of the PR review loop use
  the same list. When that step 6 repeats within one round, the list also holds the findings that it
  rejected earlier in that round. Every finding that is still reported is checked as usual.
- **An empty commit that starts the CodeQL scan** ("Wait for CI" in `workflow-manual/pr-and-merge.md`) needs no
  round, and it does not open a loop that ended. That holds for a commit with the subject
  `[#<n>] Start the CodeQL scan` only when `git diff --quiet <sha>^ <sha>` exits with 0. Check it for each such
  commit after the last round. Every other commit follows its own rule.
- **A range with nothing to review.** In a Step 7 round on `<sha>^..HEAD`, skip `code-review` and the
  docs check when every commit of the range changes nothing, or only a review page that the skill
  built. That is so when this command succeeds and prints nothing:

  ```bash
  git log --first-parent --format=%h <sha>^..HEAD -- ':(top)' ':(top,exclude)<folder>/review.html'
  ```

  Leave out the exclude when the skill built no page in the folder ("The spec review page is not
  reviewed", above). A round that reviews the whole branch never skips. The two then count as
  `approve`. `/speckit-analyze` is not skipped. Record `code-review: skipped, every commit exempt` and
  `docs check: skipped, every commit exempt` in the report of the round, in the round commit when the
  round makes one (each with a blank line after it), and in the PR body's **Review rounds** when it is
  the last round. These lines alone make no round commit.
