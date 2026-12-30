---
kind: "issue"
number: 251
title: "Create the release so that a tag on another commit cannot win"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:18Z"
updated_at: "2026-12-30T22:42:30Z"
closed_at: "2026-12-26T02:11:02Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/251"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #251: Create the release so that a tag on another commit cannot win

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:18Z, https://github.com/tmathura/copilot-plugin-cc/issues/251

## Problem

"Publishing" runs `gh release create vX.Y.Z --target <merge commit>` (`.claude/skills/workflow-common/RELEASE.md:208`). If the tag `vX.Y.Z` already exists on another commit when the release is made, GitHub uses that tag, and `--target` is ignored. The release then points at the wrong code. There is no `--verify-tag` and no tag ruleset.

claude-runway tracks the same problem in tmathura/claude-runway#48.

## Expected behaviour

- The run pushes the tag `vX.Y.Z` on the merge commit first, then creates the release with `gh release create --verify-tag`.
- A failed tag push, or a tag that already sits on another commit, stops the publish, and the release waits for the owner. The run never moves or deletes a tag.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change "Publishing" in `RELEASE.md` and "Release" in `docs/development.md`.
- Name the other option, a `v*` tag ruleset, in the plan. It needs the owner, so do not set it up here.
- Run after #247, which changes the same section.

## Acceptance criteria

- [x] The tag is pushed on the merge commit before the release is made, and the release uses `--verify-tag`.
- [x] A tag on another commit stops the publish, and no tag is moved.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: push the tag to the merge commit with no force, then create the release with `--verify-tag`. A push that fails stops the publish. No tag is moved or deleted.
- The other option is a ruleset on GitHub for the tags `v*`. Only the owner can set it, so it is named and not made.
- Taken from the plan review: the text says how the owner goes on after a failed create (Codex); there is no extra decision record (both); the manual command in `docs/development.md` works as it is written (Copilot).
- Named as a limit, not closed: somebody moves the tag in the seconds between the last check and the create (both). The check after the create sees it. Only the ruleset can stop it.
- Plan review: 1 round, Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract
