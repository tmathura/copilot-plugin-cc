---
kind: "issue"
number: 187
title: "Keep polling for reviews through a short gh outage"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:53Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/187"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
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
