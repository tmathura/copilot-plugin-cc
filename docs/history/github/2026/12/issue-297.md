---
kind: "issue"
number: 297
title: "Keep a new file with a code block inside its own block in a review"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T21:55:56Z"
updated_at: "2026-12-26T23:52:34Z"
closed_at: "2026-12-26T23:52:34Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/297"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #297: Keep a new file with a code block inside its own block in a review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T21:55:56Z, https://github.com/tmathura/copilot-plugin-cc/issues/297

## Problem

A review shows the text of each new (untracked) file between two lines of three backticks (`formatUntrackedFile` in `plugins/copilot/scripts/lib/git.mjs`). The text itself is not checked for such a line. When a new file has a code block, for example a Markdown guide, its first inner line of backticks closes the outer block. The rest of the file then looks like text of the review itself, or like another new file when it has a line such as `### src/auth.js`. Copilot can report a finding on the wrong file, or read text of the file as an instruction.

This holds for the prompt and for `untracked.md` in the patch folder.

Found by `code-review` in review round 1 of #223, by reading the code. Nobody has seen it in a run.

## Expected behaviour

The text of a new file never ends its own block, whatever the file holds.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Put a fence around the text that is longer than the longest run of backticks in the file.
- A file with no run of three or more backticks looks as it does now.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a new file with a code block stays inside its own block, in the prompt and in `untracked.md`.
- [ ] A test proves that a file with no backticks keeps the fence of three.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: `formatUntrackedFile` counts the longest run of backticks in the text, and the fence is one longer, three at least. One function gives the text for every output.
- They differ on the tests. Codex checks the prompt that Copilot gets, Copilot and Claude check the collected context. The plan does both.
- Taken from the plan review: a true sentence on file names, which are not quoted (Codex, Copilot); a test at the exact size limit and with no final new line (Codex); all outputs of the present test helper, and more fence lengths (Copilot).
- Not taken: a check of file names with a new line in them (Codex, as its own issue): it is rare, and nobody has seen it. The order of the merges in the plan (Codex, Copilot): the version is set when the ticket is worked on.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/297-fence-new-file-text/
