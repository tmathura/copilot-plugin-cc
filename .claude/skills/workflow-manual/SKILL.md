---
name: workflow-manual
description: Run the copilot-plugin-cc ticket workflow end to end (blind plans and plan, GitHub issue, worktree branch, implement, test, commit, one review round of code-review and the local reviewers, PR, PR review loop, merge). Asks only for the planning mode, to approve the plan and issue, before merging the PR into main, and before publishing a version's GitHub release; everything in between runs without asking unless something needs a decision. Use to start new work or resume a ticket in copilot-plugin-cc.
argument-hint: "[issue number to resume or start from | new]"
---

# workflow: manual

First read the repo's `.claude/skills/workflow-common/REFERENCE.md`, as its "Reading these files" says.
It holds the repo facts, the names, the commands and the index of the files with the loop rules. Three
parts of this skill are in files next to this one: `resume.md`, `plan.md` and `pr-and-merge.md`. A
stub below says when to read each.

A case not covered here: stop and ask.

## When to ask the user

Always ask:

1. Which planning mode to use (Step 1, or the start of Step 4 for an existing issue).
2. To approve the plan, and to create the issue as drafted (Step 1).
3. Whether to merge the PR into `main` (Step 9). Never merge without this answer.
4. Whether to publish the GitHub release, when the PR raised the plugin version (Step 9).

Also stop and ask when:

- no ticket id was given and no task was described;
- more than 3 hand-written files must change (Step 4);
- a test failure needs a test changed, is an environment problem, or still fails after 3 fixes
  (Step 5);
- the issue leaves a requirement open, or is too thin to plan. Check this before you fill its sections and
  before `/speckit-specify`. Ask about every gap at once, and write the answers in the issue before you plan;
- the work must depart from the agreed plan: less or more scope, another approach, or an acceptance criterion that is
  wrong (Step 4). A detail that the plan leaves open is no departure, and neither is a refactor that the change
  needs, within the limit that Step 4 names;
- a review finding changes the scope (REFERENCE.md "Checking review findings");
- a review finding is unclear, or the blind plans differ in a way that needs a decision;
- a loop reaches its round limit, or can end because no finding changes a requirement or a contract,
  or a fix would change an existing test (`REVIEW-LOOP.md` "No requirement or contract change");
- untracked files appear that this ticket did not create (not in the page step or in `workflow-pr`: there
  they stop nothing and are named in the report);
- a step skill fails (one that `EXPORT.md` calls follows `EXPORT.md`'s failure rules instead, with no
  question);
- a check finds a secret that is already public: take "A public secret" in `EXPORT.md`.

Do everything else without asking: the branch, tests, review, commits, the local review loop, applying
confirmed findings, push, PR, the PR review loop, cleanup after the merge, and the export PR of
the ticket with its merge (`EXPORT.md`).

After a summary of the conversation, finish each export whose record `<scratchpad>/export-*.md` has no `closed:`
line ("An export with an open record" in `EXPORT-RECOVERY.md`). When the next step of the ticket runs in its
worktree, enter that worktree again first.

At the start, and before a ticket starts, read `EXPORT.md`. If `$WT_ROOT/history-hold.md` exists,
report the hold and stop. Go on only when the owner confirms that the secret is revoked and that
this ticket clears the hold ("A public secret" in `EXPORT.md`).

At each step, print one status line, for example "Step 7: round 1 found nothing; opening the PR."

Do not end the turn between steps. Do not write "continue?" in chat. End the turn only for one of the
questions above, for a background wait (say in one line what you are waiting for), or at the end of
the run. If the user says to stop at a step, ask at that step.

When `workflow-auto` runs this skill, its answers replace these questions, and the turn does not end to
ask. With `--ask-merge`, the merge and release questions are still asked. Step 9's readiness checks and
`--match-head-commit` still apply.

## Input

`$ARGUMENTS` is a ticket id (`12` or `#12`), or empty, or `new`.

**A ticket id: first read its state,** before any edit, branch or worktree: the issue's state
(`gh issue view <n> -R tmathura/copilot-plugin-cc --json state --jq .state`), and the PRs of the ticket into
`main`, from all pages:

```bash
gh api --paginate "repos/tmathura/copilot-plugin-cc/pulls?state=all&base=main&per_page=100" --jq '.[] | select(.head.repo.full_name == "tmathura/copilot-plugin-cc" and (.head.ref | test("^(feature|bugfix)/<n>-"))) | [.number, .state, .merged_at, .merge_commit_sha, .head.ref, .head.sha] | @tsv'
```

A PR with a `merged_at` time is merged. When there is one, first get the commits: `git fetch origin`, and
`git fetch origin refs/pull/<PR number>/head` for each merged PR. A merged head holds a branch when
`git merge-base --is-ancestor <branch tip> <head sha>` exits with 0 (1 means no). A branch that is here and on
GitHub has two tips, and it is held only when both are. For a tip that is here, pass over the commits
`[#<n>] Record PR review round <k>` at the end of the branch, each one only when
`git diff --quiet <sha>^ <sha> -- ':(top)' ':(top,exclude)<folder>/review-rounds.md'` exits with 0 (with no planning
folder, leave out the exclude): nobody pushes them alone, and the PR body has their text. The branches of the ticket are
`feature/<n>-*` and `bugfix/<n>-*`, local and on `origin` (`git ls-remote --heads origin`).

A ticket with a merged PR has **open work** when one of these is true:

- the issue was opened again after the last merge:
  `gh api --paginate "repos/tmathura/copilot-plugin-cc/issues/<n>/events" --jq '.[] | select(.event == "reopened") | .created_at'`;
- the last merged PR does not close the issue. This prints `false` then:
  `gh pr view <PR number> -R tmathura/copilot-plugin-cc --json closingIssuesReferences --jq 'any(.closingIssuesReferences[]; .number == <n>)'`;
- it has an open PR;
- it has a branch that no merged head holds.

If one of these commands fails twice, stop and report. Then take the first case that fits:

- **Closed, and no merged PR:** say so and stop. Change nothing.
- **Closed, with a merged PR:** do "A merged ticket" in `resume.md`. Name an open PR of the ticket in the report,
  and do not work on it.
- **Open, with a merged PR, and changes that are not committed in the worktree of a branch that a merged head
  holds:** stop, and ask what happens to them.
- **Open, with a merged PR and no open work:** do "A merged ticket" too.
- **Open, with a merged PR and open work:** name the open work, and ask: **Go on with the open work
  (Recommended)** / **Finish the merged part** ("A merged ticket") / **Stop**. To go on, leave out each branch
  that a merged head holds. One branch is left: resume it. None is left: the ticket counts as one with no
  branch, and its new branch gets a slug that no old one has. More are left: stop and ask.
- **No merged PR:** go on below.

Then look for its branch, here and on GitHub, as point 1 of `resume.md` says:

- **A ticket id with a branch:** resume it (see "Resume").
- **A ticket id with no branch:**
  - Read the issue (write it to a file and check it first, as "Each read of GitHub text" in `EXPORT.md`
    says), and assign it with `gh issue edit <n> -R tmathura/copilot-plugin-cc --add-assignee @me`.
    Classify it with REFERENCE.md "Planning mode". Settle each change of the scope that waits for the
    owner ("Checking review findings" there), in the new plan. The owner's `decision:` comments
    also answer the other questions that held the ticket ("Each ticket" in the `SKILL.md` of `workflow-auto`).
    Write the answers in the issue before you plan.
  - Check the issue against "Tickets" in the repo's `docs/development.md`. If it does not match, fix it
    with `gh issue edit`: the title, the sections (keep the author's text), and exactly one type label
    (remove any other type label). Check the live text and the new text first ("Sensitive text" in
    `EXPORT.md`). If the planning in Step 4 shows that the type label is wrong, fix it then.
  - Start at Step 2. At the start of Step 4, ask which planning mode to use, with the one the rule
    picks marked (Recommended): **Bug triage** / **Spec flow** if it touches the plugin, otherwise
    **Claude plan mode**. For an issue that touches the plugin, read `BUG-TRIAGE.md` and `plan.md`
    before you ask.
  - Plan once, in the worktree, with the issue text. With Spec Kit, the folder has the issue number
    from the start (`slug=NNN-<slug>` or `SPECIFY_FEATURE_DIRECTORY=.specify/specs/NNN-<name>`), and you
    add its `Bug notes:` or `Spec:` line to the issue (REFERENCE.md "Planning mode"). Run the blind
    plan (read `REVIEW-LOOP.md` first), write the Constitution Check, and run the local review loop on
    the merged plan, as in Step 1, before the code.
- **Empty or `new`:** start at Step 1. If no task was described, ask: **Describe and plan
  (Recommended)** / **Give an issue number** / **Abort**.

## Resume

Read `resume.md` when the ticket already has a branch. It finds where the run stopped, and says from
which step to go on.

## Step 0. Track the steps

Track the steps of this run with the session's todo tool, or print a checklist if it has none.

## Step 1. Plan and ticket

Ask which planning mode to use. Mark the mode that REFERENCE.md "Planning mode" picks as
(Recommended), and give the reason in one line. For a change that touches the plugin, offer only the
two Spec Kit modes, and read `BUG-TRIAGE.md` and `plan.md` before you ask.

Pull `main` in the main checkout (`git -C "$MAIN" pull --ff-only origin main`; if it fails, stop
and report). Read `REVIEW-LOOP.md`. Then start the blind plan (REFERENCE.md) with the task
description, and plan in the chosen mode while it runs. Before you show the plan, write the comparison
and merge what you take into the plan (Spec Kit files by hand). Show the comparison with the plan for
approval.

- **Claude plan mode**: once the blind plan has started, `EnterPlanMode`, read the code, write the
  plan, then `ExitPlanMode` for approval.
- **Spec Kit spec flow** and **Spec Kit bug triage**: `plan.md` says how each one plans in Step 1.

Run the local review loop on the approved plan (`REVIEW-LOOP.md`), and keep the record of each round ("The record
file" there). Before each round, read
REFERENCE.md "Checking review findings". A bug triage plan goes in a prompt file, as a plan-mode plan
does. Apply confirmed findings to the plan. Correct Spec Kit files by hand.

Draft the ticket from the plan: its title, body and one type label, as "Tickets" in the repo's
`docs/development.md` says, with the `## Plan comparison` section. Pass the type label to
`workflow-ticket` apart from the body. With Spec Kit, also pass the planning folder, as `plan.md` says.

Ask: **Create as drafted (Recommended)** / **Edit first** / **Stop**. Say what the reviewers changed in the
plan. Then invoke `workflow-ticket` with the draft and keep the issue number.

## Step 2. Branch

Work out the type and slug (see "Naming" in REFERENCE.md). Print the branch name. Invoke
`workflow-branch` with the issue number, type and slug.

## Step 3. Read the repo context

Read the root `CLAUDE.md` in the worktree and the docs it links to. Read
`.specify/memory/constitution.md` if it exists. If there is no `CLAUDE.md`, say so in one line.

## Step 4. Implement

- For an existing issue that has not been planned yet, plan it first (see "Input", a ticket id with
  no branch), and add the comparison to the issue (REFERENCE.md "Blind plan").
- When a plan review of an existing issue has ended, also on a resume, compare the issue with the reviewed plan before
  the next change of code. Where the plan changed what the issue asks for or decides, edit its text and
  its acceptance criteria, and add the dated scope line ("Tickets"). A plan that drops or weakens a criterion departs
  from the issue: ask the owner before you edit it, when the owner has not allowed it yet
  (`workflow-auto`: Not done). On a no, the plan gets the criterion back and is reviewed again.
  A difference that neither the comparison nor a record of the plan review explains can be a later edit of the owner:
  ask which text holds (`workflow-auto`: Not done). Before a reviewed plan changes, take the `Plan review:` line (in an
  older issue: `loop ended:`) out of the issue.
- Before you write code, say in a few lines which files you will change and why.
- The implementation (`tasks.md`, `/speckit-bug-fix` or the edits of a plan-mode plan) runs in a
  subagent with its model: read "Subagents" in REFERENCE.md. The decisions below stay in the main
  session.
- With Spec Kit feature planning, first check that a clean `/speckit-analyze` counts (REFERENCE.md "Analyze until
  clean"). Then work through `tasks.md` and tick each task when it is done.
- With bug triage, read `BUG-TRIAGE.md` before this step. With `Mode: spec flow` in `assessment.md`, stop as it
  says. With no `fix.md` yet, start with the failing test, then run `/speckit-bug-fix slug=NNN-<slug>`,
  then handle its result ("Bug triage" there). With a `fix.md`, each change of the fix follows "Edits" there. For an
  upstream port with verdict `invalid`, skip fix and test, and update the `UPSTREAM.md` row instead.
- When a decision, a count, the scope, the approach or the shape of a test departs from the spec, do
  the sweep in "Keeping the spec current" in `docs/development.md` before you commit. Spec files that
  change this way do not count toward the 3-file limit below.
- When the work must depart from the plan (less or more scope, another approach, a wrong acceptance criterion), stop
  before you do it, also when a subagent reports it. Ask the owner. (The fix of a review finding follows "Checking
  review findings" in REFERENCE.md instead.) When the owner allows it, add the dated
  scope line to the issue ("Tickets"), then change the spec and the code. If not, keep to the plan.
- When the session makes a decision that no ticket records, or drops an idea with no ticket, write a
  decision record in `docs/decisions/` and commit it with this ticket ("History" in
  `docs/development.md`). The record does not count toward the 3-file limit below.
- A confirmed defect in the export command becomes a ticket draft that the owner approves.
- Make one change per ticket. Do not change things nobody asked for. A refactor that the change needs is part of
  it when the planning notes name it. When the need shows later, also when a subagent or a review reports it, add it
  there, then go on. Over the limit in "A change of the scope" (`REVIEW-LOOP.md`), it is a departure from the plan
  (above). Reuse existing code before you write new code (constitution, "Development workflow").
- If more than 3 hand-written files must change, stop and suggest separate tickets. Generated files
  and lockfiles do not count.
- When behaviour changes, update the docs in the same change.
- Decide whether the ticket is a release ("Is this ticket a release?" in REFERENCE.md). Say in one line
  which it is, and for a release the level and why. A release ticket bumps the version and adds its
  `CHANGELOG.md` entry in this PR; read "Publishing" in `RELEASE.md` before that entry.

## Step 5. Test

Run the commands from "Commands" in REFERENCE.md, and `/speckit-bug-test` below, in a subagent
("Subagents" there). It returns a failure and fixes nothing. If none are set, say so and go on.

With bug triage, read `BUG-TRIAGE.md` before this step. Then run `/speckit-bug-test slug=NNN-<slug>`
and handle its result ("Bug triage" there).

If something fails, decide which kind of failure it is **before you touch a test**:

- **The code is wrong:** fix it, go back to Step 4, and test again. Ask after 3 failed attempts.
- **The test is wrong:** stop and ask before you change it.
- **The environment is wrong** (tools, PATH, network, auth): stop and ask.

Never hide a timing problem with a sleep or a retry in a test.

## Step 6. Commit

Invoke `workflow-commit` with a one-line description of the diff and the list of files this ticket
changed. With bug triage, read `BUG-TRIAGE.md` before this step (its "Input" rule checks the folder
before each commit), and include the Markdown files of the folder in the issue's `Bug notes:` line.
List a planning folder's files by name, not the folder; `review.html` gets its own commit.
The first commit of the ticket also holds the rounds of the plan review: in `<folder>/review-rounds.md`, or, for a
plan-mode ticket, at the end of the commit body ("The record file" in `REVIEW-LOOP.md`).

## Step 7. Review round

Read `REVIEW-LOOP.md` before this step. Run the code review round ("Code review round" there) with
the plan in the focus text. Before each round, read REFERENCE.md "Checking review findings" and
`REVIEW-LOOP.md` "Code review round". With bug triage, also read `BUG-TRIAGE.md` before this step. A
resume at this step starts a new round on the current head, unless the loop has ended (`resume.md`,
point 3). Note `git rev-parse HEAD` before the reviewers of a round start.

1. The docs check: check the diff against `CLAUDE.md` and the docs it links to. With Spec
   Kit feature planning, also check it against `spec.md` and `plan.md`, and compare the changed text
   with every file of the spec folder, also the unchanged ones. Report as a finding each fact that
   two files state, each copy that still holds an old value, and each operating step, with the place
   where it belongs, but not what the constitution ("Implementation-to-Spec Consistency") allows.
   With bug triage, check it
   against `assessment.md` and the "Deviations from Assessment" in `fix.md` (only `assessment.md`
   for an `invalid` port). Skip the spec review page ("The spec review page is not reviewed" in
   `REVIEW-LOOP.md`).
2. With Spec Kit feature planning, run `/speckit-analyze` in a subagent ("Subagents" in REFERENCE.md)
   in every round, also in one that skips the docs check. First check that `.specify/feature.json`
   points to the ticket's spec folder (`docs/development.md` says how to write it). Give the prompt the
   list of rejected findings, as for `code-review`, and in each round the lines that REFERENCE.md "Analyze until
   clean" names.
3. Report the checks that ran and the findings, with `path:lines` and their source, or "No deviations
   found".
4. Check the findings of all of them together (REFERENCE.md "Checking review findings" and "Subagents").
   Fix the confirmed ones by the rules of Step 4, and run Step 5 again. With bug triage, a change of
   the fix follows the order in `BUG-TRIAGE.md`, Edits: `fix.md` before the test. Then test the end conditions of
   `REVIEW-LOOP.md`, before the commit. Commit with `workflow-commit`, the description
   `Address review round <k>`, the list of the files that the round changed, and the body
   that "The record of a round" in `REVIEW-LOOP.md` gives. A round that fixes nothing commits too. Then run the next
   round, until the loop ends by its rules, or a change of the scope holds the ticket (REFERENCE.md "Checking review
   findings").

## Steps 8, 8b and 9. Push and PR, PR review loop, merge

Read `pr-and-merge.md` at Step 8. A resume that starts after Step 8 reads it at once, for the draft
check of Step 8.
