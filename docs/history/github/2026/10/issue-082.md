---
kind: "issue"
number: 82
title: "Add blind Codex and Copilot plans and run the code reviews in one round"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-15T19:24:46Z"
updated_at: "2026-10-19T19:23:19Z"
closed_at: "2026-10-19T19:23:19Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/82"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,77]
---

# Issue #82: Add blind Codex and Copilot plans and run the code reviews in one round

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-15T19:24:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/82

## Problem

Two parts of the ticket workflow cost more than they need to.

1. **Codex and Copilot only check Claude's plan.** In `workflow-manual` Step 1 (and Step 4 for an
   existing issue), Claude writes the plan first, and then the Codex and Copilot loop reviews it.
   The reviewers see Claude's approach first, so they judge that approach. They rarely offer a
   simpler one, or a different root cause for a bug.
2. **The code review runs in two stages, one after the other.** Step 6 runs `code-review` on the
   working diff, and its fixes go through the tests again. Then Step 7b runs Codex and Copilot, and
   their fixes go through the tests again. Each stage waits for the one before it.

## Expected behaviour

1. Before Claude shows its plan, Codex and Copilot each write their own plan from the issue text
   only. Claude compares the three plans, and the review loop then runs on the merged plan.
2. After the first commit, `code-review`, Codex and Copilot review the branch in one parallel round.

## Solution requirements

- **Blind plan:**
  - Run it on every ticket, in every planning mode, upstream ports included.
  - Codex and Copilot get only the issue text (or the task description in Step 1), not Claude's
    plan. They run the read-only `task` command, at the same time as Claude plans.
  - Each one returns a short plan: the root cause (for a bug), the files to change, the approach and
    the tests.
  - Claude writes a short comparison: where the plans agree, and where they differ and why. A
    difference that needs a decision goes to the owner, as an unclear finding does.
  - The comparison goes with the plan to the owner's approval in Step 1, and into the PR body.
  - It must work with Claude plan mode, Spec Kit spec flow and bug triage, and in `workflow-auto`.
  - If a reviewer is not ready, plan with the ones that are, as the review loop does.
- **One review round:**
  - Commit first, then run `code-review` on the branch diff and the Codex and Copilot loop with
    branch scope, all in one round.
  - Keep the checks of Step 6 point 2 (`CLAUDE.md`, the spec or the bug notes).
  - Fixes go in a new commit, and the round runs again until it ends by the loop rules.
- Update `workflow-manual`, `workflow-auto` and `REFERENCE.md` where they name the steps, and
  `docs/development.md` where it describes the workflow.
- Do not change the PR review loop, the merge rules or the release run.

## Acceptance criteria

- [ ] Each planning mode runs the blind plan before Claude's plan is shown, and the plan for approval
      includes the comparison.
- [ ] The reviewers' blind plans get only the issue text, not Claude's plan.
- [ ] `code-review`, Codex and Copilot run in one parallel round on the committed branch, and Step 6
      and Step 7b are no longer separate stages.
- [ ] `workflow-auto`, `REFERENCE.md` and `docs/development.md` match the new steps.
- [ ] One ticket runs end to end with the new workflow.

## Plan comparison

Codex and Copilot each wrote a plan from this issue text only, before they saw Claude's plan.

- **Agree:** all three change the same four files (`REFERENCE.md`, `workflow-manual`,
  `workflow-auto`, `docs/development.md`). All three put the blind plan in one shared rule in
  `REFERENCE.md`. All three make Step 6 the commit and Step 7 one parallel round of `code-review`,
  Codex and Copilot on `origin/main...HEAD`. No release.
- **Taken from Copilot:** a blind-plan difference that needs a decision is a reason to stop and ask
  in `workflow-manual`.
- **Taken from Codex:** `workflow-auto` "Reviews" names `code-review` as a finding source.
- **Not taken:**
  - Copilot: edit `workflow-pr`. It already reads the issue and follows the "PR body" template, so
    no change is needed there.
  - Codex: let `workflow-auto` run with one reviewer. The issue does not ask for it, and
    `workflow-auto` needs both reviewers on purpose.
  - Codex: describe the round's steps in `REFERENCE.md`. The steps stay in `workflow-manual`; only
    the round's loop rules go to `REFERENCE.md`.
