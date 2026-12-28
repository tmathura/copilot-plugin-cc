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
  gives this order, and it wins over the skill. When the test passes, or fails for another reason, change no code
  and ask (`workflow-auto`: Not done): the cause is not shown. When code other than the test has changed already (a
  retry or a resume of a call that was cut off), leave this check out and go on with the fix. `fix.md` names the
  test and how it failed, or that nobody saw it fail. When no test can show the bug, for example a wrong text,
  `fix.md` says why.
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
  sees, or needs a choice between approaches that the issue leaves open. A fix that gives an output its
  documented shape back, or a new text in a message for people, is no contract change.
- **Mode: spec flow:** ask as soon as this line is written, before the plan review: **Plan again in the spec flow
  (Recommended)** / **Another fix that needs no such change** (not for an upstream port) / **Stop**. When the need
  shows later, write the line first, with the change that needs it above it, then ask. When a review finding shows
  it, "Checking review findings" in `REFERENCE.md` comes first. When the finding stays in the ticket, ask this
  question before you make its fix. While the line says `Mode: spec flow`, no fix goes on. Write each of the first
  two answers in the issue (or in the ticket draft), with the change that it is about. A resume asks again when this
  change has no such answer.
  - **Plan again:** from here on, the ticket is a spec flow ticket ("Planning mode" in `REFERENCE.md`), and no bug
    skill runs. Do this in order. While the bug folder is there, a resume first does what is left of it:
    1. Write the spec. It takes over the cause and the approaches from `assessment.md`, and its plan says what happens
       to a code change that already began.
    2. In an issue that exists, the folder line becomes the `Spec:` line, and a `loop ended:` line of the old plan
       review goes away. The issue keeps its `bug` label.
    3. Run the plan review of the spec.
    4. Delete the bug folder, so the ticket has one planning folder.
  - **Another fix:** the bug triage starts again from the remediation. Do this in order. A resume starts it again
    while the line still says `Mode: spec flow`:
    1. Take out the code of the old fix, but keep a test that reproduces the bug. Delete `fix.md` and `test.md`.
    2. Put the other fix in `assessment.md` by hand, in place of the old remediation. A `loop ended:` line of the old
       plan review goes away.
    3. Write `Mode: bug triage`. Then run the plan review, and go on as for a first fix.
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
  in `fix.md`, run test again. So a `test.md` that exists always tests the fix next to it. When it is missing and
  the fix status is `applied`, a resume first finishes the code change and its entry, then runs test. When test runs
  again with a `test.md` that is there, confirm its overwrite. When the test ran again only for the after-compaction
  hook or a merge of `main`, with the same result for each check, and `test.md` was committed and unchanged before
  that run, put it back with `git restore -- <folder>/test.md`. In any other case it goes into the next commit. A
  changed `test.md` that is not committed stops the push.

