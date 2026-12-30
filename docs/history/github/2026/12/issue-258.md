---
kind: "issue"
number: 258
title: "Build the spec review page once, just before each push"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T21:51:08Z"
updated_at: "2026-12-30T22:42:41Z"
closed_at: "2026-12-23T23:06:23Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/258"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,63]
---

# Issue #258: Build the spec review page once, just before each push

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T21:51:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/258

## Problem

The spec review page is built again after every round or commit that changes a Markdown file in the ticket's planning folder ("Spec review page" in `.claude/skills/workflow-common/REFERENCE.md:370-376`: "once for each such round or commit, after its last commit and before the next round or the push"). The places that run it:

- `workflow-manual` Step 6, after the commit (`.claude/skills/workflow-manual/SKILL.md:179-180`);
- `workflow-manual` Step 7, after each round commit (`SKILL.md:211`);
- PR review loop step 7, before the push (`.claude/skills/workflow-common/PR-REVIEW-LOOP.md:77-78`).

Each build is one Sonnet subagent and one commit. Reviewers already skip the page (#184), and nobody reads a page that sits in an unpushed commit. So in a local loop of several rounds, only the last build before the push is ever read, and the others are wasted work.

antigravity-plugin-cc plans the same change in tmathura/antigravity-plugin-cc#30, and another repo with a similar workflow already uses this rule: before every push, each planning folder holds a current, committed page.

## Expected behaviour

- The page is built or refreshed once before each push, when the planning folder's Markdown changed since the last page. No build after Step 6 or after each local round.
- No push leaves a page older than the folder's Markdown.
- The PR review loop pushes after each round, so each PR round still gets a fresh page.
- "What moved" shows what changed since the last pushed page.
- A resume that stopped before the push still runs the page step, because it sits just before the push.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Move the page step to one place: just before the push, in `workflow-manual` Step 8 (`.claude/skills/workflow-manual/pr-and-merge.md`) and in PR review loop step 7. Remove the builds after Step 6 and after each round in Step 7.
- Change the trigger in `REFERENCE.md` "Spec review page" to "the folder's Markdown changed since the last page", and keep the rule for an `invalid` upstream port, which has no page.
- The page commit does not open an ended loop again, and gets no review round (`REVIEW-LOOP.md:102-106`, `:220-224` already treat page commits this way; check they still hold).
- The constitution says "A page built from the spec folder MUST be rebuilt in the same change" (`.specify/memory/constitution.md:186`). The plan's Constitution Check says whether one build before each push meets this. If not, change that line and raise the version as its Governance section says.
- Update `docs/development.md` where it says when the page is built (`:489-490`, `:519`).
- Read tmathura/antigravity-plugin-cc#30 (and its PR, once merged) first, and keep this repo's own page rules.
- If #203 (Markdown page) lands first, the page is `review.md`; the rule is the same.

## Acceptance criteria

- [x] A ticket with several local rounds builds the page once, just before the push.
- [x] No push can leave a page older than the folder's Markdown.
- [x] A resume that stopped before the push runs the page step.
- [x] `workflow-manual`, `REFERENCE.md`, `PR-REVIEW-LOOP.md`, `docs/development.md` and the constitution give the same rule.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Codex, Copilot and Claude each wrote a plan. The first Copilot call failed (#215); the second gave a plan.

- **All three agree:** move the page step to just before the push in `workflow-manual` Step 8 and PR review loop step 7, remove the builds after Step 6 and after each round, keep the mechanics in `REFERENCE.md`, keep the `invalid` port rule, and leave `REVIEW-LOOP.md` as it is.
- **Constitution:** Codex says that "in the same change" is met. Copilot and Claude change the line, because it can also mean the same commit, and all files must give the same rule. Taken: change the line, 3.3.1 to 3.3.2.
- **Guard in `workflow-pr`:** taken from Codex, as a check only. It stops a push with a stale page and builds nothing. Copilot noted that a build in that skill could affect export pushes; export branches skip the check.
- **Freshness test:** taken from Codex: compare the Markdown with the snapshot that the page names. Claude had planned to compare with the last commit of the page.
- **Resume:** Codex would add a comparison of `HEAD` with the remote branch. Not taken: the resume rules already go on just before the push. Added by Claude: a resume cleans up a page build that was cut off.
- **"What moved" from the page on the remote branch (Codex):** not taken. The page is built only before a push, so the previous page is the last pushed one.
- **Plan review:** 3 rounds, Codex and Copilot. Taken: a `-wip` page is never current; a page with no marker stays alone, also on a resume; "What moved" starts from the page on the remote branch, after a fetch, and is left out when there is no such page or snapshot (this replaces the point above); the `invalid` case comes first, also in the push check. Rejected: "the path pattern misses nested folders" (Copilot: `*` matches `/` in a git pathspec, tried on spec 108); "tie the push to a checked commit" (Codex: the check runs last, on a clean tree, right before the push).
- **Related tickets:** tmathura/antigravity-plugin-cc#30 is open, has no PR yet, and plans the same single build. #203 is open, so the page is still `review.html`.

loop ended: no finding changed a requirement or a contract
