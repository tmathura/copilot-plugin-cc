---
kind: "issue"
number: 223
title: "Limit how much text of new files a review reads into memory"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:47Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/223"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #223: Limit how much text of new files a review reads into memory

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:47Z, https://github.com/tmathura/copilot-plugin-cc/issues/223

## Problem

`collectReviewContext` (`plugins/copilot/scripts/lib/git.mjs:550`) measures only the diff of tracked files against the size limit. The text of untracked files is not counted. Each new file up to its own limit is read into memory and put in the prompt, and there is no limit on the number of files. A large folder of small new files can fill the memory or make a prompt that is far too big.

Found in the code on 2026-12-22, not in a run.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

The text of new files counts toward the limit of the inline context, and reading stops at the limit.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Count the bytes of new files together with the diff.
- Do not read more files after the limit is reached.
- A review above the limit still names each new file and gives its content in the patch files, as now.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that many small new files above the limit are not put in the prompt.
- [ ] A test proves that such a review still gets the content of each file.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
