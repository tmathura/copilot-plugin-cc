---
kind: "issue"
number: 184
title: "Keep the spec review page out of what the reviewers read"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:44Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/184"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,32]
---

# Issue #184: Keep the spec review page out of what the reviewers read

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:44Z, https://github.com/tmathura/copilot-plugin-cc/issues/184

## Problem

After each round, the spec review page is built and committed on its own (`.claude/skills/workflow-common/REFERENCE.md:279-281`). The next round reviews `<sha>^..HEAD` (`REVIEW-LOOP.md:105-110`). That range holds the page commit, so `code-review` and the docs check read the `review.html` diff. Codex and Copilot review the whole branch, `review.html` included, and the focus text does not say to skip it (`REVIEW-LOOP.md:40-41`). The page is a generated copy of the folder's files. It adds size and can give findings on a copy.

Another repo with a similar workflow tells reviewers to skip its page and record files, and exempts the page commit from the code review round (2026-11-27 and 2026-12-11).

## Expected behaviour

No reviewer reviews the review page, and a commit that only refreshes the page gets no review.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Every focus text that names a spec or bug folder tells the reviewer to skip the review page, also when the review context shows it.
- `code-review` and the docs check get the same instruction.
- A range whose commits are all page commits skips `code-review` and the docs check. Record that as `<part>: skipped, every commit exempt`, which counts as `approve`.
- When #181 lands, add `review-rounds.md` to the same skip list. When #203 lands, the page is `review.md`.

## Acceptance criteria

- [ ] The focus texts and the `code-review` prompt say to skip the review page.
- [ ] A range of page commits only skips `code-review` and the docs check.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
