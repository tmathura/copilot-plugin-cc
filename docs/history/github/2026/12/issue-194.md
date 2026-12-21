---
kind: "issue"
number: 194
title: "Bound the CI wait before a merge, and rerun an unrelated failed job in a manual run"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:18Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/194"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,33]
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

- [ ] The Step 9 CI wait has a time limit and a stated outcome when it runs out.
- [ ] A manual run reruns an unrelated failed job once before it asks.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
