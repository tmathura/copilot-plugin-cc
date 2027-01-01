---
kind: "issue"
number: 507
title: "Report a damaged job list instead of an empty one"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T21:49:57Z"
updated_at: "2026-12-31T22:00:09Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/507"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,34]
---

# Issue #507: Report a damaged job list instead of an empty one

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:57Z, https://github.com/tmathura/copilot-plugin-cc/issues/507

## Problem

When the state file of a workspace cannot be read, `listJobs` in `plugins/copilot/scripts/lib/state.mjs:743` returns an empty list with no error. Tried on 2026-12-31 with a `state.json` that holds `{ broken`: the result is `[]`.

`/copilot:status`, `/copilot:result` and `/copilot:cancel` use this list. So a running job seems to be gone, and nothing tells the user that the file is damaged. `docs/operations.md` says that these commands "cannot find the jobs" then, but a user must know that text to understand the empty list.

## Expected behaviour

The commands say that the job state cannot be read, with the file and the reason. They do not show an empty list. A state file that does not exist yet still means that there are no jobs.

## Solution requirements

- Read the list strictly in `listJobs`, with the error text that `loadState` has for a strict read.
- Look at each caller: the companion, `job-control.mjs` and `stop-review-gate-hook.mjs`. The review gate still gives its note and does not block Claude.
- `/copilot:setup` still shows its report.
- A `--cwd` folder that was deleted keeps its present behaviour.
- Change "Cannot read the job state" in `docs/operations.md` to match.
- This changes the plugin, so it is a patch release.

## Acceptance criteria

- [ ] Tests show that status, result and cancel name the file and the reason when the state file is damaged.
- [ ] A test shows that a missing state file still gives an empty list.
- [ ] A test shows that the review gate does not block Claude with a damaged state file.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
