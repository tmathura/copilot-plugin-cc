---
kind: "issue"
number: 172
title: "Load only the release run parts that workflow-auto needs at its start"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-11-18T10:17:20Z"
updated_at: "2026-12-30T22:40:31Z"
closed_at: "2026-12-23T08:23:59Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/172"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,71]
---

# Issue #172: Load only the release run parts that workflow-auto needs at its start

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-18T10:17:20Z, https://github.com/tmathura/copilot-plugin-cc/issues/172

## Problem

`workflow-auto` reads all of `.claude/skills/workflow-common/RELEASE.md` (23,316 bytes, about
5,800 tokens) at its start, and again after each summary of the conversation. It needs only three
parts of "Release run" there for a ticket that is not a release: "Record" (the release run
records), Setup step 1 (the "A release exists" case of the version check), and step 9 (the CI run
on the merge commit). #167 moved "Release run" to `RELEASE.md` in one piece, so an auto start went
only from 24,679 to 23,436 tokens, while a manual start went from 20,370 to 10,663.

## Expected behaviour

An auto run of a ticket that is not a release does not load the release run steps, the cleanup
and "Publishing". It loads only the parts that it uses.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Measure first (bytes / 4) what `workflow-auto` loads at its start, and the size of "Record",
  Setup step 1 and step 9. Put the numbers before and after in the PR body.
- Decide in the plan where the three parts go: back in REFERENCE.md (a manual start then loads
  them too), or in a new file next to `RELEASE.md` that `workflow-auto` reads at its start. Give
  the numbers for each option.
- Move text unchanged. Change only the pointers that the move breaks, and show a word diff in the
  PR.
- "Release run" is then cut in up to three places. Check that each pointer between its parts
  ("Record", "Setup", "Steps", "Table", "Result") names the right file.
- Update the index in REFERENCE.md "Reading these files", `workflow-auto`, `workflow-manual`
  Step 9, the after-compaction hook in `.claude/settings.json` and `tests/shared-settings.test.mjs`.
- If the saving is under 2,000 tokens for an auto start, close the ticket as `wontfix` with the
  numbers.

## Acceptance criteria

- [x] An auto start for a ticket that is not a release does not load the release run steps,
      "Cleanup", "Table", "Result" or "Publishing".
- [x] The PR body gives the tokens loaded before and after for an auto start and a manual start.
- [x] The word diff in the PR shows that no rule text changed, only pointers.
- [x] No pointer to a moved part names the old place (search result in the PR).
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Planned blind: Codex. Copilot's plan is missing: both calls stopped on its `rg` search tool (#215).
- Both agree on: a new file next to `RELEASE.md` for the three parts, not REFERENCE.md, because
  REFERENCE.md adds about 2,200 tokens to each manual start; a stub in `RELEASE.md` where each part was;
  the callers to change; about 4,000 tokens less for an auto start.
- Different: the name (`RELEASE-CHECKS.md` by Codex; `RELEASE-RECORD.md` by Claude, after the main
  part). Codex deletes the whole PR #24 sentence; Claude keeps its rule "with no new script" and removes
  only the story. Codex also changes the pointer in `docs/development.md`; Claude leaves it, because
  "Release run" stays in `RELEASE.md`.
- Codex would edit the pointers inside the moved text. Claude names the other file once in the intro, so
  the moved text stays the same byte for byte.
- Taken from Codex: trace the reads of each case (auto start, table proof, recovery, manual Step 9,
  export CI) after the change.
- Plan review (Codex and Copilot): 1 round, 8 findings, all confirmed and applied, none rejected. The
  moved text now names the other file at each pointer that crosses the split, so the moved text differs
  by these pointers only. "Table as proof" reads only two parts of `RELEASE.md`. A release run reads
  both files. The index covers a checkout with no `RELEASE-RECORD.md`. `docs/development.md` names the
  new file. The PR gives the counts, the word diff and the pointer search, and `npm test` runs.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-19T01:14:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/172#issuecomment-7858149113

Also remove the old-ticket story at `.claude/skills/workflow-common/RELEASE.md:10`: "Claude does it as in PR #24 ("Manual run (T083)"), with no new script." A rule should stand without the story of the ticket that made it. #199 leaves `RELEASE.md` to this issue, so it is not removed anywhere else.
