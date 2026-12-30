---
kind: "issue"
number: 66
title: "Rename the cpcc-workflow skills to workflow-*"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-13T21:15:41Z"
updated_at: "2026-10-13T21:59:03Z"
closed_at: "2026-10-13T21:59:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/66"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,31]
---

# Issue #66: Rename the cpcc-workflow skills to workflow-*

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T21:15:41Z, https://github.com/tmathura/copilot-plugin-cc/issues/66

## Problem

The ticket workflow skills moved into this repo in #57. They still use the `cpcc-workflow-` prefix, for example `name: cpcc-workflow-start` in `.claude/skills/cpcc-workflow-start/SKILL.md:2`. The prefix was needed when the skills were global and had to be told apart from the skills of other projects. Now they load only in this repo, so the prefix only makes each command longer, for example `/cpcc-workflow-start` (`docs/development.md:59`).

## Expected behaviour

The workflow starts with `/workflow-start`. The other skills are `workflow-branch`, `workflow-commit`, `workflow-pr`, `workflow-ticket` and `workflow-common`.

## Solution requirements

- Rename the 6 folders in `.claude/skills/` from `cpcc-workflow-*` to `workflow-*`, and set the `name:` field in each `SKILL.md` to the new name.
- Change every reference to the old names: the skill files and `REFERENCE.md` (39 hits), `CLAUDE.md:30`, `docs/development.md` (lines 58, 59, 66 and 170), and the script path in `tests/poll-reviews.test.mjs:8`.
- Do not change the branch, commit or PR formats, or how the skills behave.

## Acceptance criteria

- [ ] `grep -rn "cpcc-workflow\|cpcc workflow" --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=worktrees .` prints nothing.
- [ ] The 6 folders in `.claude/skills/` are named `workflow-*`, and each `name:` field matches its folder.
- [ ] `/workflow-start` loads, and the skills it calls resolve by their new names.
- [ ] `npm test` passes.

2026-10-13: scope widened by the owner. The 6 headings `# cpcc workflow: ...` (5 `SKILL.md` and `REFERENCE.md`) become `# workflow: ...`, and the `.gitignore` comment "made by the cpcc workflow" becomes "made by the ticket workflow", so no old name is left. `workflow-common` has no `SKILL.md`, so 5 `name:` fields change.
