---
kind: "issue"
number: 327
title: "Stop with a clear error when the --cwd folder does not exist"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T11:11:18Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/327"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,40]
---

# Issue #327: Stop with a clear error when the --cwd folder does not exist

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T11:11:18Z, https://github.com/tmathura/copilot-plugin-cc/issues/327

## Problem

Each command of the companion takes `--cwd <folder>`. `resolveCommandCwd` in `plugins/copilot/scripts/copilot-companion.mjs` does not check that the folder exists. A typing mistake, or a `~` that nothing expands, then gives a wrong answer.

Tried on `main` (v1.0.46) from the root of a git repo, with `--cwd no-such-folder`:

- `review`: `git is not installed. Install Git and retry.`
- `setup`: node, npm and copilot are "not found", with the advice to install Copilot.
- `status`: "No jobs recorded yet." and exit code 0.
- `task`: Copilot runs in the repo around the missing folder, because the plugin looks for the repo from the folder upwards. With `--write`, it could change files that the user did not mean.

Found by `code-review` in an early review of #123, which names `--cwd` in the hints of the commands. Nobody has reported it from daily use.

## Expected behaviour

A `--cwd` that is not an existing folder ends the command at once with an error that names the folder. No Copilot starts, and nothing is saved.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- One check, in the place where all commands read `--cwd`.
- A path that is a file gets a clear error too.
- An existing folder, a relative path and a call without `--cwd` work as before.
- `~` is not expanded: that is not part of this issue.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that `review`, `setup`, `status` and `task` with a `--cwd` that does not exist end with an error that names the folder, and that no Copilot starts.
- [ ] A test proves the same for a `--cwd` that is a file.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
