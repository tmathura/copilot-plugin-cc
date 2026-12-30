---
kind: "issue"
number: 61
title: "Show the review context as git and the disk have it"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-13T17:36:02Z"
updated_at: "2026-12-30T22:37:33Z"
closed_at: "2026-12-26T09:46:01Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/61"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,55]
---

# Issue #61: Show the review context as git and the disk have it

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T17:36:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/61

## Problem

Three places in `plugins/copilot/scripts/lib/git.mjs` still change what the review context shows. The first two were found in earlier reviews, rejected there as outside those tickets (#28 / PR #39, #40 / PR #49), and never got a ticket:

1. `formatUntrackedFile` writes an untracked file's content with `buffer.toString("utf8").trimEnd()`. So Copilot cannot see white space at the end of the file's last line, trailing blank lines, or whether the file ends with a new line. A review of a new file cannot report, for example, trailing spaces on its last line or a missing final new line. For tracked files, the patch shows these (`\ No newline at end of file`).
2. `collectBranchContext` trims the `git diff --stat` output, so the first stat line loses its leading space and does not line up with the others. This one is only cosmetic.
3. The review's `git diff` calls pass no `--no-color`. With `color.ui=always` or `color.diff=always` in the user's git config, the inline diff and the patch files hold ANSI colour codes, and the per-file patch split (#108) finds no `diff --git` header, so a large diff becomes one patch again. Checked on 2026-10-26: a working tree with `color.ui=always` gives a review context with `\^[[` codes. Found by `code-review` in #108 (PR #134), rejected there as `main`'s behaviour.

The code comes from upstream codex-plugin-cc. #16, #28 and #40 removed the other trims that changed what Copilot sees.

## Expected behaviour

The review context shows an untracked file's content as it is on disk, apart from the final new line that closes the code fence. The diff stat keeps the leading space of its first line. The diff and the patches hold no colour codes, whatever the user's git config.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- In `formatUntrackedFile`, remove at most one final new line, not all trailing white space. Check how a file with no final new line should be shown, and keep the code fence on its own line.
- In `collectBranchContext`, remove only trailing new lines from the diff stat, as `formatSection` does.
- Turn colour off for every review `git` call, for example with `-c color.ui=false` in the safe git options or `--no-color` on each `diff`, so the measure, the inline diff and the patch files agree.
- Add tests for each, in the inline and the lightweight context.
- Add the change to the README section "Differences from the Codex plugin" (correctness).
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] An untracked file whose last line ends in spaces shows those spaces in the review context.
- [x] The first line of a branch review's diff stat keeps its leading space.
- [x] With `color.ui=always` in the repo's git config, the review context and the patch files hold no colour codes, and a large diff still splits into one patch per file.
- [x] `npm test`, `npm run build` and `claude plugin validate .` pass.

2026-10-26: scope: added item 3 (colour codes in the review diff), found in #108. It is the same kind of problem: the review context does not show what git and the disk hold.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: remove one final new line at most from an untracked file, and give the diff stat as git prints it. A file with no final new line gets git's own marker, outside the code fence.
- They differ on colour. Codex and Copilot set `color.ui=false` and add `--no-color` to each diff. The plan sets `color.ui=false` and `color.diff=false` once, for every git call of a review. That also covers `git log`, and a new call cannot miss it.
- They differ on `\r\n`. Codex and Copilot remove the whole line end. The plan removes only the `\n`, so the text above the closing fence is the text on disk, byte for byte.
- Taken from the plan review: tests of the measure at the exact limit (Codex); the short context as its own case (Codex, Copilot); staged and unstaged patches with both settings (Copilot).
- Not taken: another version number (Copilot): lower versions are for tickets that come first.
- Plan review: 1 round, Codex and Copilot `needs-attention`. The other findings are applied.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/061-show-review-context/
