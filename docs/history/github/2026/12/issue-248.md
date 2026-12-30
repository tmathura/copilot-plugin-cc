---
kind: "issue"
number: 248
title: "Hold the run while a release waits for a fix ticket or a publish answer"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:10Z"
updated_at: "2026-12-26T03:23:47Z"
closed_at: "2026-12-26T03:23:47Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/248"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #248: Hold the run while a release waits for a fix ticket or a publish answer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:10Z, https://github.com/tmathura/copilot-plugin-cc/issues/248

## Problem

- `workflow-auto` "Publish the release" (`.claude/skills/workflow-auto/SKILL.md:143`) does not stop the run when a release fix ticket could not be created, or when the owner answers "Not now" to the publish question. Later tickets can then raise the version again on top of a release that never came out.
- The release record has no `ready` result and no line for the owner's publish answer, so a session that resumes after a summary cannot tell where the release stands.
- `--latest=false` is used only in the `unsure` case (`RELEASE.md:166`). Publishing an older version after a newer one exists would mark the older one as latest.

claude-runway fixed this in tmathura/claude-runway#43 (PR tmathura/claude-runway#51).

## Expected behaviour

- A release that waits for a fix ticket that could not be made, or for a publish answer, stops a backlog run, and is listed under "For you".
- The record holds a `ready` result and a `publish answer` line, so a resume goes on from the right place.
- "Publishing" adds `--latest=false` whenever a newer version already has a release.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `RELEASE.md` ("Result", "Publishing"), `RELEASE-RECORD.md` ("Record") and the "Publish the release" row of `workflow-auto`.
- Read claude-runway's merged change first, and keep this repo's own release rules.

## Acceptance criteria

- [ ] A failed fix-ticket creation and a "Not now" answer each stop a backlog run.
- [ ] The record has the `ready` result and the `publish answer` line, and a resume reads them.
- [ ] An older version is published with `--latest=false` when a newer release exists.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: the release record gets the state `ready` and the owner's answer, so a session can go on after a summary. **Not now**, and a fix ticket that could not be made, stop a backlog run. An older version is published with `--latest=false`.
- Difference: Copilot kept `ready` after **Not now**. The plan sets `waits` at once, so that nothing publishes it later without a question.
- Taken from the plan review (Codex): a record with `checked by owner` is finished before the new rule is read; the releases are read with their drafts, because a draft can have the same tag; the check after the create decides, whatever its exit code was; a red CI run whose fix ticket is still being made gets no second ticket; a failed list sets `waits`; the manual steps point to the same list check.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
