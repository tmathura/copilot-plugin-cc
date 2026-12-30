---
kind: "issue"
number: 44
title: "Keep the pids of child processes that survive a cancel, so a retry can stop them"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-12T19:25:48Z"
updated_at: "2026-12-30T22:37:15Z"
closed_at: "2026-10-12T23:56:44Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/44"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #44: Keep the pids of child processes that survive a cancel, so a retry can stop them

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T19:25:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/44

## Problem

`cancelJob` in `plugins/copilot/scripts/copilot-companion.mjs` keeps only the job's root pids (`pid` and `copilotPid`) for a retry. On Windows, `terminateProcessTree` runs `taskkill /PID <root> /T /F`. If `taskkill` cannot stop a child (for example "Access is denied") while the root exits, the stop fails and the job keeps the root pid. A retry then runs `taskkill` on the root, which no longer exists. It reports "not found", the pid is cleared, and the child that survived is never reached again.

After #25 (PR #43), the error names the surviving process (`Still running: PID <n>.`), but its pid is not stored. The CodeRabbit review of PR #43 found this. The same gap existed before #25.

On macOS and Linux the stop signals the process group, so a retry still reaches a child in that group while the group exists.

## Expected behaviour

When a cancel fails because a child process stays alive, a later `/copilot:cancel <job id>` tries to stop that child too, or the error tells the user which process to stop by hand.

## Solution requirements

- Choose one:
  - store the pids that `terminateProcessTree` reports as still running in the job record, and stop them on a retry; or
  - keep the current record, and say in the cancel error which process is still running and that a retry cannot reach it.
- Do not signal a stored child pid that has exited, because Windows reuses pids quickly.
- Add tests with the fake processes for the chosen path.
- Code under `plugins/copilot/`, so this is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A cancel whose root exits while a child stays alive either stops that child on the retry, or names it in the error with what to do.
- [ ] A pid that has exited is not signalled again.
- [x] `npm test`, `npm run build` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/044-name-surviving-child-pids/

***

**Comment** by `tmathura`, 2026-12-30T22:37:15Z, https://github.com/tmathura/copilot-plugin-cc/issues/44#issuecomment-8236833554

Acceptance criteria that are not met

- A pid that has exited is not signalled again.
  Reason: An exited process id is normally cleared, but when the job record cannot be saved the id stays and the next cancel signals it again; the PR lists this case as a rejected finding.
