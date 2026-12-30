---
kind: "issue"
number: 247
title: "Check the release tag again just before each publish"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:07Z"
updated_at: "2026-12-30T22:42:20Z"
closed_at: "2026-12-26T01:22:37Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/247"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,40]
---

# Issue #247: Check the release tag again just before each publish

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/247

## Problem

The release run checks the tag in "Result" (`.claude/skills/workflow-common/RELEASE.md:140-145`). The publish can come much later: after the owner answers the publish question, or when the owner publishes by hand after an `unsure` run. "Publishing" (`RELEASE.md:175-213`) and "Release" in `docs/development.md` then run `gh release create` with no tag check right before it. A tag moved or created in between is not seen.

claude-runway fixed this in tmathura/claude-runway#42 (PR tmathura/claude-runway#46).

## Expected behaviour

Right before each `gh release create`, the run checks again that the tag `vX.Y.Z` is missing or is on the merge commit. If not, nothing is published, and the release waits for the owner.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add the check at the start of "Publishing" in `RELEASE.md`, and point to it from "Release" in `docs/development.md`.
- Reuse the existing tag check text; do not write a second form of it.

## Acceptance criteria

- [x] "Publishing" checks the tag right before `gh release create`.
- [x] A tag on another commit stops the publish and names the commit.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: the tag check moves to the start of "Publishing", is there only once, and "Result" and `docs/development.md` point to it.
- Taken from Codex: "Result" keeps its early check through the pointer.
- Taken from the plan review: the command block does not hold the `ls-remote` command, because a shell goes on after a wrong answer (Codex); for a tag with its own object, the commit in the `^{}` line counts (Codex); `docs/development.md` says where to run the check (Codex); the checks are named (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
