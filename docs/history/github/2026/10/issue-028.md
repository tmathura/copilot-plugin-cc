---
kind: "issue"
number: 28
title: "Keep the leading status column in the review context's Git Status"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-11T19:18:09Z"
updated_at: "2026-12-30T22:36:58Z"
closed_at: "2026-10-12T18:21:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/28"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
---

# Issue #28: Keep the leading status column in the review context's Git Status

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T19:18:09Z, https://github.com/tmathura/copilot-plugin-cc/issues/28

## Problem
`collectWorkingTreeContext` in `plugins/copilot/scripts/lib/git.mjs` calls `.trim()` on the `git status --short --untracked-files=all` output, and `formatSection` calls `body.trim()` again. In the short format, the first column is the staged state and the second is the unstaged state. When the first line is an unstaged change, the trim removes its leading space:

```
git status --short:   " M a.js\nM  b.js\n"
review context:       "M a.js\nM  b.js"
```

Copilot then reads `a.js` as staged, not unstaged. This happens in the inline and the lightweight context. The code comes from upstream codex-plugin-cc.

## Expected behaviour
The Git Status section shows each line exactly as `git status --short` prints it, including a leading space on the first line.

## Solution requirements
- Do not remove leading white space from the status output. Trailing new lines may still be removed.
- `formatSection` keeps the leading white space of its body, and still prints `(none)` for an empty or blank body.
- Do not change the other sections' content.
- Add the change to the README section "Differences from the Codex plugin", with the reason (correctness).
- Patch release (1.0.2) with its `CHANGELOG.md` entry.

## Acceptance criteria
- [x] A test with an unstaged change in the first status line shows ` M <file>` in the Git Status section, in the inline and the lightweight context.
- [x] An empty section still shows `(none)`.
- [x] `npm test` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/028-keep-status-leading-column/

***

**Comment** by `tmathura`, 2026-10-11T19:19:32Z, https://github.com/tmathura/copilot-plugin-cc/issues/28#issuecomment-6112745434

Reported upstream: openai/codex-plugin-cc#813
