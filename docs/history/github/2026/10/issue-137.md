---
kind: "issue"
number: 137
title: "Decide whether a page with an empty snapshot counts as a previous page"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T20:26:32Z"
updated_at: "2026-12-30T05:37:22Z"
closed_at: "2026-12-30T05:37:22Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/137"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #137: Decide whether a page with an empty snapshot counts as a previous page

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T20:26:32Z, https://github.com/tmathura/copilot-plugin-cc/issues/137

## Problem

`previous_snapshot` in `.claude/skills/spec-review-page/build.py` (lines 110-122) returns `""` for a generated page whose `spec-review-snapshot` meta is empty, and `None` only when the page is missing or has no marker. The delta check at line 298 is `prev is None`, so a page with an empty snapshot passes it: the build gets a "What moved" nav entry with no commit to diff from. The test "a delta section is allowed when the previous page has an empty snapshot" (`tests/spec-review-page.test.mjs:151`) asserts this on purpose, from #105.

A copy of this builder in another of the owner's repos went the other way in its review rounds (2026-10-21): a generated page with an empty snapshot counts as no previous page, and a delta section then fails the build. The two copies now disagree. With #135 (`--snapshot` must not be empty), a new page cannot get an empty snapshot any more, so the case is only about pages built before that change.

## Expected behaviour

The owner decides which rule holds, and both the code and the test say the same. Either an empty snapshot is a previous page (keep #105, document why), or it is not (adopt the other copy's rule, change the test).

## Solution requirements

- The owner decides first (`question` label). The recommendation from the comparison: treat an empty snapshot as no previous page, since "What moved" needs a commit to start from, and #135 stops new pages from having one.
- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- If the rule changes: `previous_snapshot` returns `None` for an empty meta, the test at line 151 is inverted, and the error message says the page carries no snapshot (see #138).
- If the rule stays: add a one-line comment at the delta check that says why an empty snapshot is allowed, and close this issue with the decision.

## Acceptance criteria

- [ ] The decision is in this issue.
- [ ] The code and `tests/spec-review-page.test.mjs` follow it.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.



## Plan comparison

Decision, 2026-12-25: a page with an empty snapshot is no previous page. The owner gave the permission to take the recommendation.

- Codex, Copilot (blind plans) and Claude agree: such a page counts as written by the skill, so it may be written over, but it gives no start for "What moved". The error says that it carries no snapshot. The snapshot command leaves `review.html` out.
- Taken from the plan review: the test empties the snapshot in a page that was built well, because #135 refuses an empty one (both); a snapshot of only spaces counts as empty (both); the rule on "What moved" in `SKILL.md` says it too (Codex); the command keeps its output form (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-11-09T19:35:09Z, https://github.com/tmathura/copilot-plugin-cc/issues/137#issuecomment-6749492180

Related point found while reviewing PR #157 (the review page of `.specify/bugs/156-copy-logged-in-accounts/`):

`spec-review-page` step 1.2 takes the snapshot from `git log -1 -- <spec dir>`. That command also counts a commit that changed only `review.html`, such as the workflow's own "Refresh the spec review page" commit. So after each refresh the page's snapshot moves to the page commit, although no Markdown changed, and the "What moved" starting point drifts away from the last real change of the spec. Step 2's diff already leaves the page out (`':(exclude)<spec dir>/review.html'`); the snapshot command could do the same.

This could be decided together with this issue, since both are about which snapshot a page records and when it counts as the previous page.
