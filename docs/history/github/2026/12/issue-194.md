---
kind: "issue"
number: 194
title: "Bound the CI wait before a merge, and rerun an unrelated failed job in a manual run"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:18Z"
updated_at: "2026-12-30T22:41:15Z"
closed_at: "2026-12-28T03:31:22Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/194"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,42]
---

# Issue #194: Bound the CI wait before a merge, and rerun an unrelated failed job in a manual run

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:18Z, https://github.com/tmathura/copilot-plugin-cc/issues/194

## Problem

Step 9 waits with `gh pr checks <n> --watch --interval 30` (`.claude/skills/workflow-manual/SKILL.md:245-246`). The wait has no time limit, so a check that never finishes blocks the run forever. Under `workflow-auto` nobody sees it.

A failed check in a manual run always goes to **Fix first** (back to Step 4, `:273-275`), also when the PR did not cause it. Only `workflow-auto` has the "rerun that job once" rule (`workflow-auto/SKILL.md:180-182`).

Another repo with a similar workflow runs the check wait with a 30-minute background timer, and sorts each failed check before it touches anything: caused by the branch → fix; not caused → rerun that job once; still failing or still running → ask.

## Expected behaviour

- The CI wait ends after a fixed time. A check still missing or running then is not ready: ask, or Not done under `workflow-auto`.
- In both modes, a failed check is sorted first. A job the PR did not touch is rerun once with `gh run rerun --job <id>`. A second failure is real.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- `workflow-manual` Step 9: the timer (a background `exec sleep`, stopped when the watch ends, as "Background calls" in `REVIEW-LOOP.md` says) and the sorting rule.
- Move the rerun rule from `workflow-auto` "Reviews" to Step 9, and leave a pointer in its place.

## Acceptance criteria

- [x] The Step 9 CI wait has a time limit and a stated outcome when it runs out.
- [x] A manual run reruns an unrelated failed job once before it asks.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- The plan has one shared section for the CI wait. The ticket, the merge and the export use it.
- Taken from the plan review: a required check that is missing is waited for (both); the run's `attempt` shows that a new result is there and that the one rerun is used up (both); a visible failure is handled also while another check runs (Codex); after the time limit `workflow-auto` holds the ticket at once (Codex); an export that waits too long is a failed export, with no question (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
