---
kind: "issue"
number: 184
title: "Keep the spec review page out of what the reviewers read"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:44Z"
updated_at: "2026-12-30T22:40:49Z"
closed_at: "2026-12-22T22:58:44Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/184"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,52]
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

- [x] The focus texts and the `code-review` prompt say to skip the review page.
- [x] A range of page commits only skips `code-review` and the docs check.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Blind plans: Codex and Copilot each gave one. Copilot's first call stopped on the tool `rg` (#215). Its second call, told to use only `view` and `glob`, worked.

- **Agreed:** the rule goes in `REVIEW-LOOP.md` once, with short pointers in `workflow-manual` Step 7 and `PR-REVIEW-LOOP.md`. It covers the focus texts, `code-review` and the docs check. No plugin file changes, so there is no release.
- **Different, the skip test:** Codex and Copilot inspect each commit of the range. Claude first compared the two ends of the range. The plan review showed that this skips a change that a later commit undoes. The plan now lists the commits that touch anything but the page, with one `git log`.
- **Different, a script:** Copilot adds `review-range.mjs` with tests. Claude does not: git does the test in one command. #181 plans a script for its own, harder test.
- **Taken from Copilot:** the exact page path of the ticket's folder, not every file named `review.html`.
- **Taken from Codex:** the bot reviewers on GitHub have their own settings and are not part of this change.

Plan review (Codex, Copilot): 2 rounds.

- **Fixed:** the skip test looks at each commit; a page that the skill did not build is reviewed; `npm test` runs, as the acceptance criteria say; the whole-branch range uses two dots; the sentence in `docs/development.md` covers step 9 too.
- **Rejected, Copilot and Codex:** the skip lines can get lost on a resume or in a later PR body. A resume at Step 7 starts a new round, which runs the same test. The lines are a reviewer's result, and the "last result" line of the body carries those today.
- **Rejected, Codex and Copilot:** a hand-written page can hide behind the exclude. The rule leaves the exclude out for such a page, and the skill's build never replaces one.
- **Rejected, Codex and Copilot:** the bot reviewers on GitHub still see the page. The requirements and the acceptance criteria name only the focus texts, `code-review` and the docs check. A bot finding on the page is checked like any other.

loop ended: no finding changed a requirement or a contract
