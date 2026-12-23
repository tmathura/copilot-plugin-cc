---
kind: "issue"
number: 249
title: "Resume a history export after a summary of the conversation"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:13Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/249"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #249: Resume a history export after a summary of the conversation

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/249

## Problem

`.claude/skills/workflow-common/EXPORT.md:42-49` treats an export branch or folder that already exists as one from "another run", and stops. After a summary of the conversation, a session cannot find its own half-done export and go on: it has no export record, and `EXPORT-RECOVERY.md` has no resume.

claude-runway fixed this in tmathura/claude-runway#50 (PR tmathura/claude-runway#56).

## Expected behaviour

- Before step 1 of the export creates anything, the run writes an export record in the scratchpad, as the release run does.
- After a summary, the session reads its record, finds its own export branch and PR, and goes on from the step where it stopped.
- An export branch with no record of this run still stops, as today.
- `workflow-auto` lists open export records at its start and when it stops early.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `EXPORT.md`, `EXPORT-RECOVERY.md`, and `workflow-auto` "Input" and its early-stop text. Add the record to the after-compaction hook text if the hook must name it, and update `tests/shared-settings.test.mjs`.
- Read claude-runway's merged change first.

## Acceptance criteria

- [ ] An export writes its record before it creates a branch, a folder or a PR.
- [ ] A session after a summary resumes its own export from the record.
- [ ] An export branch with no record of this run still stops.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
