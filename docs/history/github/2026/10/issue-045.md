---
kind: "issue"
number: 45
title: "Name /copilot:setup when a Copilot run fails because there is no login"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-12T19:36:14Z"
updated_at: "2026-10-13T19:51:14Z"
closed_at: "2026-10-12T20:21:53Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/45"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,38]
---

# Issue #45: Name /copilot:setup when a Copilot run fails because there is no login

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-12T19:36:14Z, https://github.com/tmathura/copilot-plugin-cc/issues/45

## Problem

When a task, a review or a review gate run fails because Copilot is not logged in, the plugin shows Copilot's own error ("Error: No authentication information found." and its login steps). It does not name `/copilot:setup`. Setup has advice that Copilot's steps lack. For example, `buildSetupReport` in `plugins/copilot/scripts/copilot-companion.mjs` says to set `COPILOT_GITHUB_TOKEN` on a system with no credential store, where `copilot login` saves a token that the plugin cannot read.

For a missing or too old CLI, the error already ends with "rerun `/copilot:setup`" (`INSTALL_HINT`, `UPDATE_HINT` in `scripts/lib/copilot.mjs`). A missing login has no such hint.

A background task has the same gap: the error goes only to the job, and `/copilot:status` and `/copilot:result` show Copilot's text.

The code review of #22 found this. #22 made the rescue subagent return the companion's error instead of nothing; it could not change the companion.

## Expected behaviour

A run that fails because Copilot is not logged in says so, and names `/copilot:setup` as the next step, in the foreground output, in a background job's result, and in the review gate's message.

## Solution requirements

- Where the plugin builds a run's failure text (`describeRunFailure` in `copilot-companion.mjs`, or the adapter), add a setup hint when Copilot's stderr matches the existing `NOT_LOGGED_IN_PATTERN`. Keep Copilot's own text.
- Do not run an extra login check, because it costs a premium request.
- Tests with the fake `not-logged-in` Copilot: a foreground task, a background task's result and an adversarial review all name `/copilot:setup`.
- Update the README entry from #22 if its wording changes.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A run without a login shows Copilot's error and names `/copilot:setup`, in the foreground and in `/copilot:result`.
- [ ] No new Copilot call is made for this.
- [ ] `npm test`, `npm run build` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/045-setup-hint-missing-login/
