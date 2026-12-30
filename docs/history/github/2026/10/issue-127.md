---
kind: "issue"
number: 127
title: "Remove the patch folder when cancel stops a job on Windows"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T09:13:36Z"
updated_at: "2026-12-27T06:03:48Z"
closed_at: "2026-12-27T06:03:48Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/127"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #127: Remove the patch folder when cancel stops a job on Windows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:36Z, https://github.com/tmathura/copilot-plugin-cc/issues/127

## Problem

On Windows, `/copilot:cancel` stops the companion with `taskkill /F`, so the companion's `finally` block and signal handlers (`plugins/copilot/scripts/copilot-companion.mjs:312-340`) never run. The job's patch folder `jobs/<id>.patches`, which holds the full diff, stays until the job is pruned, which is after 50 more finished jobs. The README ("Differences from the Codex plugin", around line 303) records this as accepted.

`cancelJob` (`copilot-companion.mjs:1161-1254`) already knows the job id, so one `fs.rmSync(resolveJobPatchDir(...), { recursive: true, force: true })` after the stops would remove the folder on every platform. Found by code review on 2026-10-21.

## Expected behaviour

After a cancel, the job's patch folder is gone on Windows as it is on macOS and Linux.

## Solution requirements

- Plan with Spec Kit spec flow (it changes the plugin and the accepted behaviour).
- In `cancelJob`, remove the patch folder after the stops succeed. Do not remove it when a stop failed and the job keeps its pids: the companion may still be writing to it.
- Extend the Windows cancel test to check the folder is gone.
- Update the README bullet that accepted the leftover folder.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] After `/copilot:cancel` on Windows, `jobs/<id>.patches` does not exist.
- [ ] A cancel whose stop failed leaves the folder and keeps the pids, as today.
- [ ] The README no longer lists the leftover folder as accepted.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on Windows.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one removal of the folder in `cancelJob`, on every system, and never after a failed stop.
- Difference: a folder that cannot be removed does not fail the cancel. The blind plans do not name this case.
- Taken from the plan review: the stops decide, not the save of the job record after them (both); the spec says that the review's own clean-up stays as it is (Codex) and that a locked folder can stay (Codex); each command must pass, and the Windows job in CI too (both).
- Not taken: `/speckit-analyze` as a task (Copilot). The workflow runs it in each review round.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each other finding is applied.

loop ended: no finding changed a requirement or a contract

Spec: .specify/specs/127-remove-patches-after-cancel/
