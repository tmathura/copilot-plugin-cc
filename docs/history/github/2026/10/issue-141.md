---
kind: "issue"
number: 141
title: "Read the workflow rules again after a summary and fail loudly on a malformed rejected entry"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-26T17:58:54Z"
updated_at: "2026-12-30T22:39:52Z"
closed_at: "2026-10-26T18:40:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/141"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,131]
---

# Issue #141: Read the workflow rules again after a summary and fail loudly on a malformed rejected entry

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-26T17:58:54Z, https://github.com/tmathura/copilot-plugin-cc/issues/141

## Problem

Another repo with a similar ticket workflow hit two failures in a long run:

1. **Rules lost after context summaries.** After many summaries of the conversation, the run kept
   only the steps it repeated every round (run the reviewers, fix, test, commit). It lost the
   per-round rules: pass the earlier rounds' rejected findings, with their reasons, to the
   reviewer; reject wording-only findings from a set round on; run the spec checks every round.
   The review loop never converged and ran more than 100 rounds.
2. **A collector that failed silently.** A command collected the rejected findings from round
   commit messages by matching lines that start with `rejected:`. The commits had written
   `- rejected: ...`, so the list came back empty, and nothing showed it was wrong.

This repo has the same rules and the same weak points:

- The per-round rules are in `.claude/skills/workflow-common/REFERENCE.md`: "Checking review
  findings" (lines 212-234, the repeat-rejection rule at 231-234), "Codex and Copilot review loop"
  (303-351), "Code review round" (387-455: the rejected list from round 2 on at 433-447, the
  wording-only cut-off from round 3 on at 448-455) and "PR review loop" (469-525, step 5 at 510).
  The per-round spec check is the docs check in `.claude/skills/workflow-manual/SKILL.md` Step 7
  (lines 194-197).
- Each of the six `workflow-*` skills reads REFERENCE.md once, in its first line
  (`workflow-auto` line 10; `workflow-branch`, `workflow-commit`, `workflow-manual`, `workflow-pr`,
  `workflow-ticket` line 9). No skill says to read it again after a summary. `workflow-auto`
  (lines 66-72) reads only its report and the release run records again. The review steps point
  at REFERENCE.md (`workflow-manual` lines 117, 191, 230) but do not say to read it.
- The collector is an inline command at REFERENCE.md line 437:
  `git log ... --format='%b' origin/main..HEAD | awk '/^rejected:/{p=1} p; /^$/{p=0}'`. A
  `- rejected:` or indented entry is skipped with no error.

The entry format came in with PR #101. In PRs #102, #104 and #106 (33 entries in #106 alone),
every entry is in the right form, so the silent failure has not happened here yet. PR #106 had
25 round commits.

## Expected behaviour

- After each summary of the conversation, a workflow skill reads REFERENCE.md again before it
  goes on.
- Each step that runs review rounds says, at the step, which REFERENCE.md sections to read before
  each round.
- The collector prints the same entries as today, and fails loudly when a round commit holds an
  entry in another form, naming the commit, the line and the expected form.
- A failed collector stops the round the same way a failed step skill does.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- **Read again after a summary.** Add one sentence to the first line of each of the six
  `workflow-*` skills: "Read it again after each summary of the conversation."
- **Pointers at the steps.** Add these lines where the step is, not in an intro:

  | Where | Line |
  | --- | --- |
  | `workflow-manual` line 117 (plan review loop) | Before each round, read REFERENCE.md "Checking review findings". |
  | `workflow-manual` line 191 (Step 7) | Before each round, read REFERENCE.md "Checking review findings" and "Code review round". |
  | `workflow-manual` line 230 (Step 8b) | Before each round, read REFERENCE.md "Checking review findings" and "PR review loop". |
  | REFERENCE.md line 510 (PR review loop step 5) | Read "Code review round" before this step. |

  No per-round checklist. Do not move or reword any other text; show a word diff of the changed
  lines in the PR.
- **Collector script.** Replace the inline command at REFERENCE.md line 437 with
  `node .claude/skills/workflow-common/collect-rejected.mjs <n>`, a Node script with no
  dependencies, next to `poll-reviews.mjs`:
  - It reads the same commits as today: `--first-parent`, subjects matching
    `^\[#<n>\] Address review round [0-9]`, range `origin/main..HEAD`.
  - It prints the entries as the current `awk` does (from a `rejected:` line to the next blank
    line) and exits 0. With no entries it prints nothing and exits 0.
  - It exits 1 when a line starts with `rejected:` after white space or a list marker (`-`, `*`,
    `+`, `1.`, `1)`), case-insensitive, and is not at column 0. The message names the commit
    (short SHA and subject), quotes the line, and shows the form
    `rejected: <reviewer>: <finding>: <reason>` at the start of a line.
  - It does not fail on prose that says "rejected" without a leading `rejected:`. A repeat
    rejected again for the same reason gets no new entry (REFERENCE.md lines 422-423), so a round
    commit can mention "rejected" with no entry line (for example 6e3e9c7 and 320cb56 in PR #101).
  - It exits 2 on bad arguments or a git failure.
- **What exit 1 means for the run (new rule).** Add one sentence at REFERENCE.md line 437: the
  collector exits 1 and names the commit and line when an entry is in another form; handle it as
  a step skill that fails ("Questions to the user"). `workflow-manual` asks Retry / Skip / Abort,
  and `workflow-auto` retries once and then marks the ticket Not done. Commits are never amended,
  so the owner decides how to repair the record.
- **Tests.** Add `tests/collect-rejected.test.mjs` with temp repos and a fake
  `refs/remotes/origin/main`:
  - a round commit with `- rejected: x; y` exits 1 and names that commit;
  - round commits with correct entries print every entry and exit 0;
  - a branch with round commits but no entries prints nothing and exits 0;
  - a round commit that says "rejected again for the same reasons (no new entry)" exits 0.
- **Order.** This ticket edits the same files as #140 (REFERENCE.md "PR review loop") and #109
  (`workflow-manual`). Run it one after another with those, not at the same time.

## Acceptance criteria

- [x] Each of the six `workflow-*` skills says to read REFERENCE.md again after each summary of
      the conversation.
- [x] The four review steps above each have their pointer line at the step, and no other text
      moved or changed (word diff in the PR).
- [x] REFERENCE.md calls `collect-rejected.mjs` instead of the inline command, with the sentence
      on exit 1.
- [x] The PR body shows the script run three ways: a wrong-form entry fails and names the
      commit; correct entries print and exit 0; no entries print nothing and exit 0.
- [x] `tests/collect-rejected.test.mjs` covers the four cases above.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot and Claude agree on the files (the six skills, REFERENCE.md, the new
  `collect-rejected.mjs` and its test), the four test cases and the proofs in the PR body.
- Codex and Copilot both check every commit before printing anything. Claude takes that: with any
  wrong-form entry, stdout is empty and the exit is 1.
- Claude first also flagged `Rejected:` at column 0. The plan review showed that this widens the
  issue, which limits the rule to lines not at column 0, so it is dropped. A test pins that the
  column-0 line is not flagged, and the PR body names it.
- The plan review found that today's `--format=%b` output gives a blank line after each body, so
  the awk prints a blank line after an entry that ends the body. The script rebuilds that stream,
  and an exact-output test pins it.
- Codex and the plan review added tests: mixed correct and wrong-form commits, exact output,
  CRLF, `--first-parent`, an empty body, a missing `origin/main`, and bad arguments. Claude takes
  them all. The script also sets a large `maxBuffer`.
- Copilot suggested running this ticket after #140 and #109. The issue asks only that they do not
  run at the same time; `workflow-auto` runs them one after another, so the ranked order stays.
- `workflow-auto` needs no new rule: its table already handles a failed step skill (retry once,
  then Not done).
- Plan review: 3 rounds with Codex and Copilot; both approve in round 3.
