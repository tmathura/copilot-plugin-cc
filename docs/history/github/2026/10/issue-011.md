---
kind: "issue"
number: 11
title: "Add the Stop-hook review gate and session hooks"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:54Z"
updated_at: "2026-10-13T20:02:52Z"
closed_at: "2026-10-11T15:17:40Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/11"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #11: Add the Stop-hook review gate and session hooks

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:54Z, https://github.com/tmathura/copilot-plugin-cc/issues/11

## Problem
The optional Stop-hook review gate and the session start and end hooks do not exist.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
When the gate is on, Copilot reviews Claude's last turn with the read-only profile before Claude stops, and blocks only on `BLOCK:`. The session hooks export the session id. On session end they stop and remove the session's running jobs.

## Solution requirements
- Do `tasks.md` Phase 7, tasks T073 to T079.
- Port `hooks/hooks.json`, `prompts/stop-review-gate.md`, `scripts/stop-review-gate-hook.mjs` and `scripts/session-lifecycle-hook.mjs`, with no broker and no transcript path.
- The gate hook collects the working-tree context with `collectReviewContext` (and the patch folder above the inline limit) and puts it in the prompt's `{{REVIEW_INPUT}}` block, because the read-only profile has no shell for `git`. It sends the prompt to `task --json` on stdin, not as an argument, because Claude's last message can pass the Windows command-line limit. It passes the patch folder with the internal `task --context-dir <path>` option and removes the folder in a `finally` step.
- Use an 840 s gate run limit (upstream 900 s) so the hook can clean up and answer inside its 900 s timeout, and make it an option so that tests can use a short one. `SessionEnd` first, inside one `updateState`, adds the session to `closedSessions`, marks the session's queued and running jobs `cancelled` and reads the running jobs' `pid` and `copilotPid` (job creation, the worker claim and the Copilot start all happen inside `updateState` and refuse a closed session), then signals them, waits once (up to 2 s), sends `SIGKILL` to survivors, and removes only the job ids captured in that first step through `updateState` on fresh state with the lock wait limited to the time left, inside its 5 s timeout (`research.md` §7, hook time budgets). On macOS and Linux, start the companion as its own process group. On the limit, kill its whole process tree, then the `copilotPid` of its job record (found by the companion `pid`), so no Copilot process is left even when Copilot ignores `SIGTERM`.

## Acceptance criteria
- [ ] Tests: the gate is off by default; it blocks on `BLOCK:`; it lets Claude stop on `ALLOW:`; an unexpected answer blocks; a missing Copilot gives a note and no block; a timeout blocks with upstream's message and leaves no companion or Copilot process.
- [ ] Tests: a 100 KB last Claude message reaches the companion on stdin; the gate prompt holds the working-tree context, and the patch folder above the inline limit.
- [ ] Tests: after `SessionEnd`, a resumed session with the same id can start new jobs, while a companion from the old launch is refused. `SessionStart` writes `COPILOT_COMPANION_SESSION_ID`; `SessionEnd` kills and removes the session's jobs.
- [ ] `claude plugin validate .`, `npm run build` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/
