---
kind: "issue"
number: 16
title: "Decode quoted untracked file names in review context"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-08T19:34:33Z"
updated_at: "2026-10-13T19:50:46Z"
closed_at: "2026-10-11T19:13:29Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/16"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,29]
---

# Issue #16: Decode quoted untracked file names in review context

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T19:34:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/16

## Problem
`collectReviewContext` in `plugins/copilot/scripts/lib/git.mjs` lists untracked files with `git ls-files --others --exclude-standard` and splits the output by line. With git's default `core.quotePath`, a file name with non-ASCII characters (or a tab or newline) comes back quoted and escaped, for example `"caf\303\251.js"`. `formatUntrackedFile` then joins that quoted text to the repository root, the path does not exist, and the file is shown as `(skipped: broken symlink or unreadable file)`. Its content never reaches the review, in both inline and lightweight modes, but it still counts as reviewed input.

This bug comes from upstream codex-plugin-cc (commit `db52e28`), and #7 copied the code unchanged. The Codex review of PR #15 (round 5) found it and left it for its own ticket.

## Expected behaviour
An untracked file with a non-ASCII name, or with a tab or newline in its name, is read and its content appears in the review context.

## Solution requirements
- List untracked files with `git ls-files -z --others --exclude-standard` and split on NUL, without trimming names.
- Keep the staged and unstaged name lists consistent with it, so that one file is never listed twice in two different forms (`listUniqueFiles`).
- Keep the safe git options from research.md §4b on every call.
- Add the change to the README section "Differences from the Codex plugin", with the reason (correctness).

## Acceptance criteria
- [ ] A test with an untracked file named `café.js` shows its content in the inline context and in the lightweight context.
- [ ] A file that is both staged and unstaged with a non-ASCII name is counted once.
- [ ] `npm test` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/016-quoted-untracked-file-names/

***

**Comment** by `tmathura`, 2026-10-09T07:00:35Z, https://github.com/tmathura/copilot-plugin-cc/issues/16#issuecomment-6076094396

Status check after #9 (PR #20) and #10 (PR #21):

- **Done:** untracked files are now listed with `git ls-files -z --others --exclude-standard` and split on NUL (`getWorkingTreeState` in `plugins/copilot/scripts/lib/git.mjs`). `tests/git.test.mjs` checks that an untracked `naïve café.js` is read into the context.
- **Still open:** the staged list (`git diff --cached --name-only`), the unstaged list (`git diff --numstat --no-renames`) and the branch file list (`git diff --name-only <range>`) still use git's quoted form for non-ASCII names. The patches themselves are exact, but the file lists in the review context and the counts show quoted names such as `"caf\303\251.js"`. Both lists quote the same way, so `listUniqueFiles` still counts a staged and unstaged file once.

So the remaining scope is the `-z` form for the staged, unstaged and branch name lists, with a test for a staged non-ASCII name. The first acceptance criterion is half met: the test covers the inline context, not yet the lightweight context.

***

**Comment** by `tmathura`, 2026-10-11T19:19:33Z, https://github.com/tmathura/copilot-plugin-cc/issues/16#issuecomment-6112745611

Reported upstream: openai/codex-plugin-cc#812
