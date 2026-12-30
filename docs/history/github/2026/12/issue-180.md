---
kind: "issue"
number: 180
title: "Record the reviewer and the outcome of every review finding in the round commits"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:26Z"
updated_at: "2026-12-28T21:55:10Z"
closed_at: "2026-12-28T21:55:10Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/180"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,77]
---

# Issue #180: Record the reviewer and the outcome of every review finding in the round commits

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:26Z, https://github.com/tmathura/copilot-plugin-cc/issues/180

## Problem

A round record does not show how each reviewer did.

- `.claude/skills/workflow-common/REVIEW-LOOP.md:123-127` records only rejected findings, as `rejected: <reviewer>: <finding>: <reason>`. A fixed finding names no reviewer.
- The reason is free text. A finding that was wrong reads the same as a true finding rejected as out of scope.
- A round that fixes nothing and has no new entry makes no commit, so its verdicts are lost (`REVIEW-LOOP.md:126-127`). A PR review loop round with nothing to change also makes no commit (`PR-REVIEW-LOOP.md:58-61`).
- `workflow-manual` Step 7 (`SKILL.md:207-209`) and PR review loop step 5 (`PR-REVIEW-LOOP.md:64-67`) say only "the outcome of each finding", in free form.
- The record names no head, no verdict per reviewer, and no reviewer for a finding left unapplied.
- When the user stops a loop, or an unclear finding is skipped, nothing is written.

Another repo with a similar workflow added a fixed line per finding, with its reviewer and outcome (2026-12-04).

## Expected behaviour

Every review round's record gives, for each reviewer, its verdict, each finding it raised, and how that finding ended, in one fixed form.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- First line of each round commit body: `Code review round <k> (<date>, head <short sha>): <verdict list>`.
  - The head is the one the reviewers read, noted before the round starts. For a bot review it is the review's `commit_id`.
  - Write `head unknown` when the round mixes heads.
- Verdict list: one item per reviewer, joined by `; `.
  - Form: `<name> <verdict>[, <n> findings]`, or that reviewer's skip record (`Codex: skipped, not available`, `code-review: skipped, no change in range`).
  - A bot item ends with `(review <id>, …)`.
  - Fixed names: `Codex`, `Copilot CLI`, `code-review`, `docs check`, `speckit-analyze`, `Copilot (GitHub)`, `CodeRabbit`, and `unknown` for any other source.
- Finding lines start at column 0, are never wrapped, and a blank line follows each one:
  - `fixed: <name>: <finding>`
  - `rejected: <name>: <finding>: <class>: <evidence>`, where the class is one of `wrong`, `out of scope`, `by design`, `rare case`, `wording only`, `other`
  - `repeat: <name>: <finding>: same reason as round <n>: <class>: <reason>`
  - `not applied: <name>: <finding>: the owner's choice`, `…: the owner stopped the loop` or `…: unclear: <why>`
- A finding that two reviewers raised gets one line per reviewer. Finding text holds no `: `.
- Every round commits, PR review loop rounds included. Use `--allow-empty` when nothing changed.
- "Stop the loop" (`REFERENCE.md:214-215`, `REVIEW-LOOP.md:51-52`) writes and commits the round's record first.
- A finding that repeats an owner's choice with no new evidence gets a `repeat:` line and is not asked again. The end rule "every finding left was rejected earlier" (`REVIEW-LOOP.md:48`) also covers such repeats.
- When the PR review loop ends on a clean bot review, which makes no commit, add a closing record to the PR body's **Review rounds** (`REFERENCE.md:367-379`): `### <reviewer> closing review (<date>, head <sha>): <verdict item>`. Every later PR body rewrite keeps it.
- `collect-rejected.mjs` reads the new five-field form and still accepts the old three-field form. Update `tests/collect-rejected.test.mjs`.
- Update `REVIEW-LOOP.md`, `PR-REVIEW-LOOP.md`, `REFERENCE.md` ("Checking review findings", "PR body"), `workflow-manual` Step 7 and `docs/development.md`.
- The PR body's "Change" section also names what each planning mode needs: for bug triage, a link to the bug folder, the Constitution Check, and the deviations listed in `fix.md`; for the spec flow, what the implementation changed against the agreed plan. Update `REFERENCE.md` "PR body".
- **Review range after a gap.** Today the next round reviews only `<sha>^..HEAD` (`REVIEW-LOOP.md:105-110`). The next round reviews the whole branch instead when the last round left a `not applied:` line, or when the head its record names is not the parent of its round commit (code was added while the pass ran). Otherwise a finding left unapplied, or code added during a pass, is never reviewed again.
- **Loop end needs the right head.** A pass ends the loop only when the head its record names is the parent of its round commit. If not, one more pass runs, on the whole branch.
- **Split and unknown findings.** A finding split into parts with different outcomes gets one line per part, marked `(part of the finding above)`, and counts once. A reviewer whose verdict cannot be read is recorded as `verdict unknown`, never as approve. A check that ran twice in one round gets one item.

## Acceptance criteria

- [ ] A new round commit has the first line with head and verdict list, and one line per finding, fixed ones included.
- [ ] Each rejected line has a class from the fixed set.
- [ ] A round that fixes nothing, and a PR review loop round, still commit their record.
- [ ] A stopped loop and an unclear finding leave `not applied:` lines.
- [ ] The PR body keeps a closing record for the review that ended the PR review loop.
- [ ] `collect-rejected.mjs` returns old and new entries, with tests.
- [ ] `REFERENCE.md` "PR body" says what the body names for bug triage and for the spec flow.
- [ ] After a round with a `not applied:` line, or with a head that moved, the next round reviews the whole branch.
- [ ] A loop ends only on a pass whose named head is its round commit's parent.
- [ ] The record rules cover split findings and `verdict unknown`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one form for each round commit, defined in one place; each round commits; the first line names the head and the verdicts; the next round reviews the whole branch after a gap; the collector reads the old and the new form.
- Taken from the blind plans and the plan review: the lines of the form are not wrapped (Codex); the first line decides which form a body has, so that an old reason that looks like a new class stays right (Codex); a round of online reviewers that only rejects makes a commit that is not pushed alone (Codex); each pass of the local reviews in the PR loop has its own commit (Codex); a choice of the owner that comes back is a repeat (both); the check for a change that no finding explains stays (Copilot); each rewrite of a PR body keeps the closing records, also for an export (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
