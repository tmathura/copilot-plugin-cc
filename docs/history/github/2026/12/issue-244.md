---
kind: "issue"
number: 244
title: "Pause the macOS job in CI"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:02:08Z"
updated_at: "2026-12-23T20:17:32Z"
closed_at: "2026-12-23T20:17:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/244"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,27]
---

# Issue #244: Pause the macOS job in CI

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:02:08Z, https://github.com/tmathura/copilot-plugin-cc/issues/244

## Problem
GitHub often gives the job `CI (macos-latest)` no runner. The job then waits 15 minutes and is cancelled with "The job was not acquired by Runner of type hosted even after multiple attempts". It is a required check on `main`, so it blocks PRs that have no fault. On 2026-12-23 this happened on #237, #238, #239, #240 and #242. Each time the owner had to take the check out of the ruleset for the merge and put it back.

## Expected behaviour
For now, CI runs on Ubuntu and Windows only, and a PR can merge without a macOS job.

## Solution requirements
- Take `macos-latest` out of the matrix in `.github/workflows/pull-request-ci.yml`.
- Take `CI (macos-latest)` out of the required checks of the ruleset on `main`. The other rules stay.
- Correct each text that says CI runs on macOS: the constitution, `README.md`, `docs/development.md` and `.claude/skills/workflow-common/REFERENCE.md`.
- The plugin must still work on macOS (constitution, Principle V). Code and tests for macOS stay.
- Say how to turn the job on again.

## Acceptance criteria
- [ ] A PR gets the jobs `CI (ubuntu-latest)` and `CI (windows-latest)`, and no macOS job.
- [ ] The ruleset requires these two jobs, and nothing else in it changed.
- [ ] No rule or doc says that CI runs on macOS today.
- [ ] `docs/development.md` says how to turn the macOS job on again.
