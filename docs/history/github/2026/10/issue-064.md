---
kind: "issue"
number: 64
title: "Write down the ticket standard and make every issue follow it"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T20:00:57Z"
updated_at: "2026-12-30T22:37:37Z"
closed_at: "2026-10-13T21:12:22Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/64"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Constitution Check"]
body_text: true
body_lines: [10,57]
---

# Issue #64: Write down the ticket standard and make every issue follow it

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T20:00:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/64

## Problem

The ticket format lives only in the workflow skills. `docs/development.md` (ticket workflow step 2) says which type label to use, but not the title rule, the body sections, the other labels, the assignee, or how to close a ticket that has no change of its own. The docs say anyone can follow the workflow by hand, so a person doing that has no ticket standard. The skills also repeat parts of the format, and `cpcc-workflow-ticket` lets an issue be made with no label.

An audit of all 35 issues (#1 to #63) found:

- #29 has no assignee.
- #35 is closed as a duplicate but has no comment that names the issue it duplicates (#26, which cross-referenced it just before the close).
- #63 has its acceptance criteria as plain bullets, not a `- [ ]` checklist.
- #5 to #12, #26 and #31 name `specs/001-copilot-plugin-port/`, which #59 renamed to `specs/005-copilot-plugin-port/`. #6 to #12 were planned from that spec (tasks T006 to T086) but have no `Spec:` line.

## Expected behaviour

`docs/development.md` holds one ticket standard, the skills point to it, and every issue, open or closed, follows it.

## Solution requirements

- Claude plan mode: no file under `plugins/copilot/` changes, so it is not a release. Four hand-written files change (`docs/development.md`, `REFERENCE.md`, `cpcc-workflow-start`, `cpcc-workflow-ticket`); the owner asked for the whole change in one ticket.
- `docs/development.md`, new section "Tickets", after "Ticket workflow". It writes down the practice so far:
  - one GitHub issue per change, assigned to the owner (`@me` in the skills);
  - title: an imperative sentence that says what changes, with no ticket number, no type prefix and no full stop;
  - body: `## Problem` (with evidence), `## Expected behaviour`, `## Solution requirements`, `## Acceptance criteria` (a `- [ ]` checklist), in this order; other sections may follow; a Spec Kit plan ends with the folder line ("Folder names");
  - exactly one type label (`bug`, `enhancement`, `documentation`), set before the branch is made; `question` while the issue asks the owner to decide (#29); `duplicate`, `invalid` or `wontfix` with a comment that says why when an issue closes without its own change; never a new label;
  - a dated line in the body when the scope changes (#59);
  - a "Reported upstream: openai/codex-plugin-cc#n" comment when the defect also exists upstream (#16, #18, #22, #28);
  - `Closes #n` in the PR closes the issue; the boxes are not ticked, and the PR records the outcome.
- Remove the copies: ticket workflow steps 1 and 2, `REFERENCE.md` "Repo" and "Planning mode", `cpcc-workflow-start` ("Input" and Step 1), and `cpcc-workflow-ticket` (description and Input) point to "Tickets". The Step 1 draft skeleton stays, as an example.
- `cpcc-workflow-ticket` requires exactly one type label and checks it after the issue is made.
- Make every issue match, before the PR is opened, with a throwaway Node script in the scratchpad that calls `gh` without a shell:
  - save each body before an edit; read the current body before each write and stop if the read fails or is empty; check each edit after it; running it again changes nothing;
  - #29: assign the owner. #35: comment "Duplicate of #26." once. #63: turn its acceptance bullets into `- [ ]` items, nothing else;
  - #5 to #12, #26, #31: replace `specs/001-copilot-plugin-port` (not followed by a letter, digit or `-`) with `specs/005-copilot-plugin-port`. #6 to #12: append `Spec: specs/005-copilot-plugin-port/` once. #59 keeps its text, because it describes the rename.
- Audit every issue, also this one, before the PR and again before the merge. Automatic checks: the four sections in order; at least one `- [ ]` or `- [x]` item under `## Acceptance criteria`; exactly one type label; an assignee; a title with no `#n`, no type prefix and no full stop; the folder line last for issues that have Spec Kit notes (#5 to #12, #16 to #45 bugs); a "Duplicate of #n" comment on a `duplicate` issue; no `specs/001-copilot-plugin-port` outside #59. Wording and evidence are checked by reading, not by the script.
- 2026-10-13: the draft skeleton in `cpcc-workflow-start` Step 1 is removed, not kept as an example, because it was a second copy of the format in "Tickets" (code review). Also added in review: the ticket skill checks the draft before it creates the issue, a resumed ticket is checked against "Tickets", and the audit checks that upstream comments start "Reported upstream:".

## Acceptance criteria

- [x] `docs/development.md` has a "Tickets" section with the rules above, and the other files point to it.
- [x] `cpcc-workflow-ticket` requires exactly one type label.
- [x] The audit passes for every issue.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Constitution Check

- I to IV: not relevant. No plugin code, no Copilot call, no credentials.
- V: met. The skills use bash and `gh`; the one-off script runs from the scratchpad and is not part of the repo.
- VI: met. No plugin behaviour changes; the audit checks the issue edits, and the edit script stops on a failed read and checks each write.
- Development workflow: met. One issue, one branch, one PR, both review loops.
