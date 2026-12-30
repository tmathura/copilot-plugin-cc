---
kind: "issue"
number: 181
title: "Keep every review record of a spec or bug folder in a review-rounds.md file"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:31Z"
updated_at: "2026-12-29T14:49:12Z"
closed_at: "2026-12-29T14:49:12Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/181"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,62]
---

# Issue #181: Keep every review record of a spec or bug folder in a review-rounds.md file

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/181

## Problem

- Review records live only in commit messages (`.claude/skills/workflow-common/REVIEW-LOOP.md:123`). They reach `main` only because the squash message keeps the branch commits (see #162).
- A reader of `.specify/specs/NNN-*/` or `.specify/bugs/NNN-*/` cannot see why a finding was rejected without searching `git log`.
- Plan review rounds (the Codex and Copilot loop on the spec, assessment or plan) are recorded nowhere. `## Plan comparison` has no review line (`REFERENCE.md:317-325`, `workflow-manual/SKILL.md:120-123`).

Another repo with a similar workflow added a record file at the root of each planning folder (2026-11-27, one file per folder since 2026-12-04).

## Expected behaviour

Each spec and bug folder holds all its review records in `review-rounds.md`. A plan-mode ticket keeps its plan review rounds in a commit body. The issue's `## Plan comparison` ends with a one-line summary of the plan review.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `review-rounds.md` sits at the folder root, not in `checklists/` (`speckit-implement` reads that folder). Sections: `## Plan review rounds` first, `## Code review rounds` last.
- Each code review round commit adds one entry in the same commit: `### ` plus the body's first line (#180), then the whole body without the `Co-Authored-By` lines, in a `text` fence.
- `## Plan comparison` ends with `Plan review: <n> rounds, <reviewer> <verdict>[, …]; exit: <reason>`. A resume reads that line.
- Plan mode: the first ticket commit ends its body with a `Plan review rounds:` block that holds the rounds.
- A record-only commit gets no code review round and does not start a page refresh (`REFERENCE.md:224-233`). That is a commit that only adds entries equal to their round commit bodies, or entries copied unchanged. Add a Node script with tests for this test.
- The same script also has a `current` command: the "is the review page current" test of the page step, which is prose today (`REFERENCE.md:224-240`). For each planning folder the branch changed, it checks that the folder holds a committed page built from the folder's last commit that changed its Markdown. The page step and the check before each push run this command instead of judging it by hand.
- Before each push, check that the file holds exactly one entry per round commit, equal to its body. A missing or different entry stops the push. Offer **Restore the entries** as its own commit, which then goes through the next round.
- Focus texts, `code-review` and the docs check skip `review-rounds.md` (see #184). The rejected list still comes from `collect-rejected.mjs`.
- `BUG-TRIAGE.md` "Edits": a round entry is not a change to the fix.
- Backfill: copy the round blocks of past squash commits on `main` into the existing folders, unchanged, as one record-only commit. Coordinate with #162.
- Update `docs/development.md`, and the constitution if it names where records go.
- Depends on #180.
- **Plan review rounds on the issue.** Plan review loops can run for many rounds, and until the first commit their record lives only in the scratchpad. Post each plan review round as its own comment on the issue (rounds run before the issue exists are posted together once it exists). A resumed plan loop numbers its next round from those comments.
- **`speckit-analyze` records.** Each `speckit-analyze` run gets its own entry in `review-rounds.md`. A warning left as it is becomes `rejected: speckit-analyze: <finding>: <reason>`. This is the record that #210 needs for a clean run.

## Acceptance criteria

- [ ] Each round on a spec or bug ticket adds its entry to `review-rounds.md` in the round commit.
- [ ] Plan review rounds of a spec or bug ticket are in the file. A plan-mode ticket has them in its first commit body.
- [ ] The issue's `## Plan comparison` ends with the `Plan review:` line.
- [ ] A record-only commit gets no review round and no page refresh. The script has tests.
- [ ] The script's `current` command finds a missing or stale review page, and the page step and the push check use it. It has tests.
- [ ] A push with a missing or different entry stops.
- [ ] Past folders hold their copied rounds.
- [ ] Each plan review round is a comment on the issue, and a resumed plan loop numbers from them.
- [ ] Each `speckit-analyze` run has an entry in `review-rounds.md`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one script finds commits that only add records, checks that each round has its entry, and says if a review page is current; plan rounds are comments on the issue; the old rounds are copied in one commit.
- Taken from the plan review: `add` gets the message file, and the message is written before the staging, so that both texts are equal (both); the commits of the PR review loop count too (both); an old round is compared with the squash commit on `main` (both); rounds from before the issue exists are posted later in their order (both); a restore commit goes through the next round, any other commit with records only does not (Codex); a run of `speckit-analyze` has its place in planning and in a code round (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
