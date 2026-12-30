---
kind: "issue"
number: 40
title: "Keep a trailing no-break space on the last file name of a large branch review"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-12T18:17:25Z"
updated_at: "2026-10-13T19:51:08Z"
closed_at: "2026-10-12T22:07:46Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/40"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
---

# Issue #40: Keep a trailing no-break space on the last file name of a large branch review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T18:17:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/40

## Problem

`withReviewPatches` in `plugins/copilot/scripts/copilot-companion.mjs` builds the review input for a large review (the lightweight context with patch files) as `[context.content.trimEnd(), "", "## Patch Files", ...]`. JavaScript's `trimEnd()` also removes Unicode white space such as U+00A0 (no-break space).

In a large branch review, the last section of `context.content` is "Changed Files". So when the last changed file's name ends in a no-break space (for example `z.js `), Copilot sees `z.js`, a file that does not exist or is a different file. A large working-tree review is not affected, because its last section is "Untracked Files", which ends with a code fence or `(none)`.

#16 made the name lists keep such names ("No trim() in the name lists" in `scripts/lib/git.mjs`), and #28 (PR #39) made `formatSection` remove only trailing new lines. This `trimEnd()` is the last place that still cuts the name. The Copilot PR review of #39 found it.

## Expected behaviour

The review input of a large branch review shows the last changed file's name as it is, including white space at its end.

## Solution requirements

- In `withReviewPatches`, remove only trailing new lines from `context.content` (as `formatSection` in `git.mjs` does), not all white space.
- Add a test that checks the final review input, not only `collectReviewContext`: a large branch review whose last changed file ends in U+00A0 keeps it in "Changed Files".
- Update the README "Differences from the Codex plugin" entry from #28, which names this case as an exception.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A large branch review whose last changed file name ends in U+00A0 shows that name with the U+00A0 in the review input.
- [ ] The README entry no longer names this exception.
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/040-keep-trailing-nbsp-branch/
