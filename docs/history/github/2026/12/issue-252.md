---
kind: "issue"
number: 252
title: "Read every release with the tag, drafts too, before a release run"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-23T20:39:21Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/252"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,30]
---

# Issue #252: Read every release with the tag, drafts too, before a release run

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:21Z, https://github.com/tmathura/copilot-plugin-cc/issues/252

## Problem

`workflow-auto/SKILL.md:99` and `RELEASE-RECORD.md:62` look for a release with `gh release view vX.Y.Z`. A draft release is not found that way, so the run can decide that no release exists and make a second one.

claude-runway tracks the same problem in tmathura/claude-runway#49.

## Expected behaviour

Both places read the releases with `gh api --paginate repos/tmathura/copilot-plugin-cc/releases`, keep those whose `tag_name` is `vX.Y.Z`, and treat a draft like a published release. Each place keeps its own handling of "no release", "a release exists" and a failed read.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- First check on a test draft whether `gh release view <tag>` really misses drafts, and write the result in the PR.
- Change `workflow-auto` "Setup" and `RELEASE-RECORD.md`.

## Acceptance criteria

- [ ] Both places find a draft release with the tag.
- [ ] Each place still handles "no release", "a release exists" and a failed read as before.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
