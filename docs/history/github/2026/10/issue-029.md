---
kind: "issue"
number: 29
title: "Decide how file names with hidden Unicode characters reach the review prompt"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-11T19:26:42Z"
updated_at: "2026-10-13T20:03:07Z"
closed_at: "2026-10-12T18:21:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/29"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
---

# Issue #29: Decide how file names with hidden Unicode characters reach the review prompt

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T19:26:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/29

## Problem
#16 (PR #27, v1.0.1) added `-c core.quotePath=false` to every git call in `plugins/copilot/scripts/lib/git.mjs`. Git now prints a non-ASCII file name as it is in the status, the file lists and the patch headers. Before, it printed octal escapes such as `"caf\303\251.js"`.

The cost: a name with bidi controls (U+202E), zero-width characters or other format characters also reaches the review prompt as it is. For example, `evil<U+202E>sj.txt` shows as `eviltxt.js` in a terminal. The local code review of PR #27 raised this, and it was rejected because Copilot reads code points, not rendered text. Upstream PR openai/codex-plugin-cc#316 tried the same option, dropped it for this reason, and used `-z` name lists plus a name sanitizer instead. That PR was closed by its author, not merged. Upstream issue: openai/codex-plugin-cc#812.

Untracked names already reach the prompt as they are, in every option: they come from `git ls-files -z` (since #9), so they are never quoted.

## Expected behaviour
The owner has chosen how file names reach the review prompt, and the code, the README and the tests match that choice.

## Solution requirements
Choose one:

1. **Keep `core.quotePath=false`** (now). Record the accepted risk in the README section "Differences from the Codex plugin". No code change.
2. **`-z` name lists, git's quoting elsewhere.** Remove `core.quotePath=false`, list staged, unstaged and branch names with `-z`. The status and patch headers show octal escapes again, so the prompt can show one file in two forms. Hidden characters still reach the prompt through the name lists and the untracked headings.
3. **Keep `core.quotePath=false` and escape hidden characters.** Replace bidi, zero-width and other format characters in file names with a visible escape (for example `‮`) wherever the plugin writes a name: the file lists, the untracked headings and the status. Git's raw diff headers would still need the same pass, or a note that they are not covered.

Recommendation: option 1, unless the owner wants the defence. Then option 3, because option 2 does not keep the characters out.

Whichever is chosen: keep the safe git options, keep `-z` for untracked files, and, if code changes, a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria
- [ ] The choice and its reason are recorded in the README section "Differences from the Codex plugin".
- [ ] With option 2 or 3, a test with a file name containing U+202E checks what the review context shows.
- [ ] With option 2 or 3, the tests from #16 (`café.js`, `café.js` + U+00A0, tab name) still pass.
- [ ] `npm test` and `claude plugin validate .` pass.
