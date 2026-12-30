---
kind: "issue"
number: 169
title: "Let workflow-auto take an issue number with instructions from the owner"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-17T23:50:48Z"
updated_at: "2026-12-30T22:40:29Z"
closed_at: "2026-12-28T16:54:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/169"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,86]
---

# Issue #169: Let workflow-auto take an issue number with instructions from the owner

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-17T23:50:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/169

## Problem

`/workflow-auto` takes an issue number and `--ask-merge`, and nothing else: "Any other argument:
stop" (`.claude/skills/workflow-auto/SKILL.md`, "Input"). The owner cannot tell a run how to
handle one ticket, for example "use bug triage", "do not split this into more tickets" or "keep
the fix in `git.mjs`". Today the only ways are to edit the issue, or to let the run hold the
ticket and answer with a `decision:` comment, which costs one stopped run.

Another repo with a similar ticket workflow added owner instructions to its auto run
(2026-11-13): the text after the ticket id is followed in every step, and it is stored on the
ticket so a resume applies it again. That change also let a run stack a PR on another branch. This
repo does not need that part, because each ticket merges before the next one starts.

## Expected behaviour

- `/workflow-auto 12 <instructions>` runs issue 12 only and follows the instructions in every
  step. `--ask-merge` still works with it.
- Where an instruction and an answer in the "Each ticket" table or a default of a step skill
  differ, the instruction wins.
- An instruction never moves these: the constitution; the login check and the rule that the run
  takes only the owner's issues; the readiness checks and `--match-head-commit` before a merge;
  the release run and its rule for publishing; a change to a test; a hold (only a `decision:`
  comment answers it).
- The instructions are stored on the issue in a comment by the owner's login, so a resume and a
  later backlog run apply them again. A comment from anyone else is ignored and listed under
  "For you", as for `decision:` comments.
- New instructions on a later call add to the stored ones; the newer one wins where two differ.
  The owner can drop the stored ones.
- An instruction that asks for something on the "never moves" list, or that no step can follow,
  holds the ticket before any branch is made, and names the instruction.
- Each instruction the run followed is listed under "To verify" in the report.
- A call with no number takes no instructions and stops, as today.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-auto` "Input": add the form `<number> <instructions>`. Say how `--ask-merge` is told
  apart from instruction text (for example: only as the first or the last word).
- Add one section, "Owner instructions", to `workflow-auto`: what wins, what never moves, how the
  set is loaded (the stored comment, then `decision:` comments that give a standing instruction,
  then the argument text), and the check before the first comment.
- Storage: one comment form, for example `workflow-auto: instructions`, read from all pages with
  the same `gh api --paginate` call that `workflow-manual` Step 8 uses, and only from the owner's
  login. The run posts with the owner's account, so say how a stored block differs from a
  `decision:` comment.
- The report's first lines give the instructions in force, so they survive a summary of the
  conversation.
- `workflow-manual` does not change, except a pointer if one is needed: the instructions reach it
  through the answers `workflow-auto` gives.
- Not in this ticket: a base branch or a stacked PR; instructions for a backlog run as a whole;
  instructions for `/workflow-manual`.
- Update `docs/development.md` where it describes `workflow-auto`, and the skill's
  `description` and `argument-hint`.
- This ticket edits `workflow-auto/SKILL.md`, as the ticket that splits REFERENCE.md and the
  compaction hook ticket may. Run it one after another with those.

## Acceptance criteria

- [x] `/workflow-auto <n> <instructions>` is an accepted form, with and without `--ask-merge`.
- [x] The skill says what an instruction wins over and lists what it never moves.
- [x] The instructions are stored in a comment by the owner's login and loaded again on a resume
      and in a backlog run; a comment in that form from another login is ignored.
- [x] An instruction on the "never moves" list holds the ticket before a branch is made.
- [x] The report lists the instructions in force in its first lines and each one followed under
      "To verify".
- [x] `docs/development.md`, the `description` and the `argument-hint` match the new form.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: words after the issue number are instructions of the owner; they are kept in a comment of the owner on the issue; the newest wins; they are checked before a branch is made; an instruction that cannot be followed holds the ticket.
- Difference: Copilot adds a test on the words of the rules. The plan does not, because such a test only repeats the text.
- Taken from the plan review: an instruction never answers a hold of #207 (Codex); instructions in `decision:` comments are read too (both); a call with no number stays a backlog run (both); the planning mode is chosen before the branch, so that the check can use it (both); dropping the instructions also ends the hold that they made (Copilot); comments of other people are listed (both); an instruction for a step that is done already is named (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-18T23:42:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/169#issuecomment-7856533992

Points from another repo with a similar workflow that this issue does not cover yet:

- Pass the instructions, marked as the owner's, into every prompt that a fresh session reads: the blind-plan file, the plan-review prompt, the `speckit-specify` and `speckit-bug-assess` input, each subagent prompt, each reviewer's focus text and the `code-review` call. Otherwise a reviewer flags work that follows an instruction as a defect.
- Check the instructions again once the planning mode is picked. An instruction aimed at a mode or step the run skips holds the ticket. Until that check, the stored block tags it `(not yet checked)`.
- Let an instruction skip a reviewer. Record it as "skipped on owner instruction", never as approve. Only if the constitution allows it: today `workflow-auto` says both local reviewers must run (`.claude/skills/workflow-auto/SKILL.md:144`).
