---
kind: "issue"
number: 25
title: "Do not report a failed cancel when taskkill names children that already exited"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-11T18:17:01Z"
updated_at: "2026-10-13T19:50:57Z"
closed_at: "2026-10-12T19:26:33Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/25"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,26]
---

# Issue #25: Do not report a failed cancel when taskkill names children that already exited

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-11T18:17:01Z, https://github.com/tmathura/copilot-plugin-cc/issues/25

## Problem
On Windows, `/copilot:cancel` during Copilot's startup often fails with `taskkill /PID <n> /T /F: exit=128 … The process with PID X (child process of PID Y) could not be terminated. Reason: The operation attempted is not supported.` The named processes are short-lived `gh.exe`/`conhost.exe` children (Copilot's GitHub CLI login lookup) that exit by themselves. The job is marked `cancelled` and nothing is left running, but cancel exits 1 and says to run it again. Seen in 2 of 3 cancels in the #12 manual run (PR #24).

## Expected behaviour
Cancel reports success when every process of the tree has stopped. It still reports a process that really keeps running.

## Solution requirements
- In the Windows branch of `terminateProcessTree` (`plugins/copilot/scripts/lib/process.mjs`), when `taskkill` fails, check whether the root pid and each pid named in its error are still alive, within the existing 5-second limit.
- Report a failure only for those still alive.
- Add a test for both cases.

## Acceptance criteria
- [ ] A cancel during Copilot's startup on Windows reports the job cancelled, with exit 0.
- [ ] A process that really stays alive is still reported, and its pid is kept for a retry.
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/025-cancel-taskkill-exited-children/
