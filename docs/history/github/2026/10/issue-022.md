---
kind: "issue"
number: 22
title: "Show the /copilot:setup step when rescue cannot run Copilot"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-09T07:00:20Z"
updated_at: "2026-10-13T20:23:54Z"
closed_at: "2026-10-12T19:56:48Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/22"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #22: Show the /copilot:setup step when rescue cannot run Copilot

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-09T07:00:20Z, https://github.com/tmathura/copilot-plugin-cc/issues/22

## Problem
`/copilot:rescue` cannot tell the user to run `/copilot:setup` when Copilot is missing, too old or not logged in.

- `plugins/copilot/commands/rescue.md` says: "If the helper reports that Copilot is missing or unauthenticated, stop and tell the user to run `/copilot:setup`." But the helper, `task-resume-candidate --json`, only returns `available`, `sessionId` and `candidate`. It never checks the CLI, so this rule can never fire.
- The `copilot-rescue` agent and the `copilot-cli-runtime` skill say: "If the Bash call fails or Copilot cannot be invoked, return nothing." The companion's `task` error does name the fix (for example "Copilot CLI is not installed (...). Install it with `npm install -g @github/copilot`, then rerun `/copilot:setup`."), but the subagent drops it.
- So a missing or logged-out Copilot gives the user an empty answer.

Upstream codex-plugin-cc (commit `db52e28`) has the same flaw. The Copilot review of PR #21 found it ("Unreachable setup guidance for missing or unauthenticated CLI"), and it was left for its own ticket because it changes upstream behaviour.

## Expected behaviour
When `/copilot:rescue` cannot run Copilot because the CLI is missing, too old or not logged in, the user sees that, and the next step is `/copilot:setup`. Other output rules stay as they are: Copilot's own answer is still returned verbatim.

## Solution requirements
- Pick one way and record the decision in the spec folder (a new spec or a dated entry, per `docs/development.md` "Keeping the spec current"):
  - the helper reports readiness (for example `task-resume-candidate` adds the result of the version check), so `rescue.md` can stop before routing; or
  - the subagent returns the companion's stderr when `task` fails before Copilot starts, instead of nothing.
- Keep the login check cost in mind: setup's login check uses one premium request, so do not run it on every rescue.
- Change `rescue.md`, `agents/copilot-rescue.md` and `skills/copilot-cli-runtime/SKILL.md` together, so they agree.
- Add the change to the README section "Differences from the Codex plugin", with the reason (correctness).

## Acceptance criteria
- [ ] With the CLI missing (fake CLI not on `PATH`), the rescue path gives a message that names `/copilot:setup`.
- [ ] With an old CLI version, the same.
- [ ] A normal rescue still returns Copilot's output verbatim.
- [ ] `tests/commands.test.mjs` checks the new rules in the three files.
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/022-rescue-setup-step/

***

**Comment** by `tmathura`, 2026-10-11T20:40:32Z, https://github.com/tmathura/copilot-plugin-cc/issues/22#issuecomment-6113517696

Reported upstream: openai/codex-plugin-cc#350. It was already reported there.

***

**Comment** by `tmathura`, 2026-10-12T19:32:19Z, https://github.com/tmathura/copilot-plugin-cc/issues/22#issuecomment-6131217262

## Decision (2026-10-12)

Chosen: **the subagent returns the companion's output when `task` fails**, not "the helper reports readiness".

Why:

- The companion's `task` already names the next step. A missing CLI gives "Copilot CLI is not installed (…). Install it with `npm install -g @github/copilot`, then rerun `/copilot:setup`." An old CLI gives "Copilot CLI 1.0.92 is not supported. … rerun `/copilot:setup`." A missing login gives Copilot's own login steps. The gap was only the rule "If the Bash call fails or Copilot cannot be invoked, return nothing" in the agent and the runtime skill.
- It covers every path. The readiness option would only work when `rescue.md` runs `task-resume-candidate`. That helper is skipped with `--resume`/`--fresh`, and is never run when Claude starts the `copilot-rescue` subagent on its own.
- It costs nothing. The readiness option adds a version check to every rescue. A login check there would cost a premium request each time.

Rejected: `task-resume-candidate` adds the result of the version check, and `rescue.md` stops before routing.

Where the decision is recorded: here and in the README section "Differences from the Codex plugin". The port spec (`specs/001-copilot-plugin-port/`) is history since #26, so no dated entry goes there, and this bug fix gets no new spec.
