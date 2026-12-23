---
kind: "issue"
number: 251
title: "Create the release so that a tag on another commit cannot win"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:18Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/251"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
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

- [ ] The tag is pushed on the merge commit before the release is made, and the release uses `--verify-tag`.
- [ ] A tag on another commit stops the publish, and no tag is moved.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
