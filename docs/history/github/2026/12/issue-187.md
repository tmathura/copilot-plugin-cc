---
kind: "issue"
number: 187
title: "Keep polling for reviews through a short gh outage"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:53Z"
updated_at: "2026-12-27T17:15:28Z"
closed_at: "2026-12-27T17:15:28Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/187"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,41]
---

# Issue #187: Keep polling for reviews through a short gh outage

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/187

## Problem

`.claude/skills/workflow-common/poll-reviews.mjs` returns exit 2 on the first failed `gh` call (lines 131-134 and 152-155). One network blip ends a 30-minute wait. No `gh` call has a time limit, so a call that hangs blocks the poll.

Another repo with a similar workflow keeps waiting through `gh` failures for up to 10 minutes, and limits each call to 120 seconds.

## Expected behaviour

A short `gh` outage does not end the poll. A long one ends it with the last error.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- A failed read is tried again at the next interval.
- Exit 2 for `gh` comes only after 10 minutes of failures in a row, and prints the last error and exit status. Bad arguments still give exit 2 at once.
- Limit each `gh` call to 120 seconds.
- Update the script header and `PR-REVIEW-LOOP.md` step 1.

## Acceptance criteria

- [ ] Tests: one failed read then a success goes on; 10 minutes of failures give exit 2 with the error; a hung call is cut off.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a failed read is tried again at the next interval, 10 minutes of failures in a row end the poll with exit 2 and the last error, one good check starts the 10 minutes again, and each `gh` call ends after 120 seconds.
- Taken from the plan review: no wait and no check starts after the 10 minutes, so the end comes after 12 minutes at most (both); the message has the exit status, the signal or the error code (both); an early end such as exit 5 stays before the read of the timeline (Codex); the test of a hung call works on Windows (Codex); step 2 of the loop gets the text, because it is the one that names exit 2 (Codex).
- Not taken: stop a call that is at work at exactly 10 minutes (Copilot). Its own limit of 120 seconds ends it.
- Plan review: 1 round, Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract
