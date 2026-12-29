# workflow: bug triage

### Bug triage

The repo's Spec Kit `bug` extension gives `/speckit-bug-assess`, `/speckit-bug-fix` and
`/speckit-bug-test`. Use them only when `$MAIN/.claude/skills/speckit-bug-assess/` exists, and run
fix and test only for a ticket that used bug triage.

- **Order:** assess in Step 1 (main checkout) or at the start of Step 4 (worktree, for a bug issue
  that already exists), then fix in Step 4, then test in Step 5. Notes go in
  `.specify/bugs/NNN-<slug>/` and are committed with the fix. They do not count toward the 3-file limit.
  Each local reviewer reviews `assessment.md` with the plan review call of its file ("Reviewers" in
  `REFERENCE.md`) and the assessment text of "Focus text by kind of review" in `REVIEW-LOOP.md`.
- **A failing test first:** for a bug in code that a test can show, the fix starts with a test that reproduces
  it. Run it before the code changes, and see it fail for the reason that `assessment.md` gives.
  `/speckit-bug-fix` changes the code first, so the prompt of the implementation ("Subagents" in `REFERENCE.md`)
  gives this order and the rules of this point, and they win over the skill. When the test passes, or fails for
  another reason, change no code and ask (`workflow-auto`: Not done): the cause is not shown. When code other than
  the test has changed already (a retry or a resume of a call that was cut off), leave this check out and go on with
  the fix. The fix does not change what this test checks. `fix.md` names the test and how it failed, or that nobody
  saw it fail. When no test can show the bug, for example a wrong text, `fix.md` says why.
- **Slug:** `NNN-<slug>` when the issue exists; in Step 1, before the issue exists, `<slug>` alone
  (`workflow-ticket` adds the number and the `Bug notes:` line). Keep the slug for the whole ticket; do
  not rename it to the branch slug. Before a Step 1 assess, check that no untracked folder in
  `$MAIN/.specify/bugs/` has it. Pass it as `slug=<slug>`. The `Slug:` line in the assess output must
  equal it; if not, stop.
- **Input:** pull `main` before assess in the main checkout. For an issue, pass the text from
  `gh issue view <n>`, not the URL, after it was checked as "Each read of GitHub text" in `EXPORT.md`
  says. Before each commit that changes the bug folder, check the text that the commit will hold: the
  staged copy of each file, not only the file on disk (`workflow-commit` step 5 checks both). It holds
  no token, password or signed URL (constitution Principle IV). Remove a find from the file on disk,
  stage the file again, and check the new copy. When the file also has a change that is not staged, stop
  and report the path before you change or stage anything: `git add` would add a change that was left
  out. A staged deletion has no text to check.
- **Results:**
  - assess verdict `invalid`, or no `assessment.md` written: stop and ask;
  - assess verdict `likely valid, needs reproduction` with open `[NEEDS CLARIFICATION]` items: stop
    and ask before the fix;
  - fix status `partial` or `not-applied`, or `fix.md` recommends a new assessment: stop and ask, and
    do not run test;
  - test result `failed`, or `partial` with any failed check: a Step 5 failure;
  - test result `partial` only because a check was skipped or not run: say why in the PR body.
- **Constitution Check:** write it by hand as its own section at the end of `assessment.md`, before
  the first fix (also for an `invalid` port). Its last line is `Mode: bug triage`, or `Mode: spec flow` when the
  fix changes a published contract (a command, a flag, an output shape or a file format) in a way that a user
  sees, or needs a choice between approaches that the issue leaves open and only the owner can make. In each case,
  `assessment.md` names the other approaches, and why they are not taken. A fix that gives an output its documented
  shape back, or a new text in a message for people, is no contract change.
- **Mode: spec flow:** only while no file of the fix but the first test has changed. As soon as the line says this,
  ask, before the plan review and before any fix: **Plan again in the spec flow (Recommended)** / **Stop**. When the
  need shows later, leave out a change that the agreed plan does not have and the issue can do without. For any
  other one, also when you cannot tell, write the change in `assessment.md`, change the line, and ask. In a plan
  review, do this at the end of the round, after its other findings are settled or held by their own rules. For this
  one change, this question takes the place of the ones on "A change of the scope" ("Checking review findings" in
  `REFERENCE.md`) and on a departure from the plan (`workflow-manual` Step 4), and it also comes when a rule applies
  the change with no question. The question, and the comment of `workflow-auto` that holds the ticket, name the
  approaches. When the owner must choose one, an option for each approach takes the place of the plain **Plan
  again**, and a **Plan again** without an approach is not complete: ask which one. An answer that picks a fix
  counts as **Plan again** with that fix. For **Plan again**, write the answer in the issue, with the fix and the
  contract change that it needs, as a dated scope line above `## Plan comparison` (or in the ticket draft). A resume
  asks again when it is not there. From this answer on, the ticket is a spec flow ticket ("Planning mode" in
  `REFERENCE.md`), and no bug skill runs. Do this in order. While the bug folder is there, a resume first does what
  is left of it:
  1. Write the spec, the plan and the tasks, in the order of "Spec Kit" in `REFERENCE.md`, with `/speckit-analyze`. The
     spec takes over the cause and the approaches from `assessment.md`.
  2. In an issue that exists, the folder line becomes the `Spec:` line. The `Plan review:` line of the old plan
     review (in an older issue its `loop ended:` line) goes away, also in a ticket draft. The issue keeps its `bug`
     label.
  3. Run the plan review of the spec. The plan comparison comes first when the issue does not have it, and with no
     issue yet also the approval of Step 1.
  4. Delete the bug folder, so the ticket has one planning folder. Then go on as for any spec flow ticket.
- **The need shows after another file of the fix has changed:** the ticket stays in bug triage, and the `Mode:` line
  does not change. The owner decides. A review finding gets the question of "A change of the scope" in "Checking review
  findings" in `REFERENCE.md`, also when the issue can do without it. Anything else is a departure from the plan
  (`workflow-manual` Step 4). When the fix is complete after that, its status in `fix.md` becomes `applied`, and an
  advice there to assess again goes away when the owner's decision answers it.
- **Upstream port:**
  - Input to assess is plain text, no URL: the upstream commit SHA, the pasted upstream diff, and
    the upstream-to-local file map from `UPSTREAM.md`. The proposed fix must be the upstream change.
  - Verdict `invalid` (the bug does not apply): do not run fix or test. Step 7 reviews
    `assessment.md` only. The PR holds `assessment.md` and the `UPSTREAM.md` row set to `skipped`
    with the reason, and no `review.html` while the verdict is `invalid` ("Spec review page" in `REFERENCE.md`). Not
    a release.
  - Otherwise the PR sets the row to `ported`. Each difference from upstream gets a
    row, with its reason, in the README section "Differences from the Codex plugin", and its details go to
    the doc that the row links to. The PR lists the upstream files and
    commit, and says they were read line by line.
- **Edits:** review-loop changes to `assessment.md` are made by hand, before the first fix. Never run assess again
  over an existing `assessment.md`, and never run fix again when `fix.md` exists (also on resume). Each later change
  of the fix has this order: delete `test.md`, change the code, add a dated entry under "Deviations from Assessment"
  in `fix.md`, run test again. An entry in `review-rounds.md` is no change of the fix. So a `test.md` that exists
  always tests the fix next to it. When it is missing and the fix status is `applied`, a resume first finishes the
  code change and its entry, then runs test. A session after a summary does the same, when no subagent is at work on
  the fix. When test runs again with a `test.md` that is there, confirm its overwrite. When the test ran again only
  for the after-compaction hook or a merge of `main`, with the same result for each check, and `test.md` was
  committed and unchanged before that run, put it back with `git restore -- <folder>/test.md`. In any other case it
  goes into the next commit. A changed `test.md` that is not committed stops the push. A refactor that the fix needs
  and that `assessment.md` does not name is added there as a dated line before the code changes, also after the first
  fix: then delete `test.md` first, and `fix.md` still gets its entry.

