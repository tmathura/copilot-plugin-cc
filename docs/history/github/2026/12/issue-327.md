---
kind: "issue"
number: 327
title: "Stop with a clear error when the --cwd folder does not exist"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T11:11:18Z"
updated_at: "2026-12-27T13:23:27Z"
closed_at: "2026-12-27T13:23:27Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/327"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,59]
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


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one check in `resolveCommandCwd`, only when `--cwd` is given, and one table of tests for each command with a missing folder and with a file.
- Copilot has two error texts, one for a missing path and one for a file. Codex and Claude have one, because the repair is the same.
- Codex's test of `setup --enable-review-gate`, which must save nothing, is taken.
- Claude adds `result`, `cancel` and the background task to the tests, and says what changes for a folder that was deleted.
- Taken from the plan review, round 1: a path below a file on Linux (Copilot); the worker does not make the check, so that its job cannot stay `queued` (both); tests for `-C` and `--prompt-file`, and the line in `docs/companion-cli.md` (both).
- Rejected: the check before the other checks of the options (Codex; they stop with an error too), a saved job in the test of `cancel` (Codex; the command stops before it reads any job).
- Taken from round 2: an empty value stays as it is, because the issue does not ask for a change (Copilot; round 1 had added a rule for it); the plan names how the worker leaves out the check (both); `task-resume-candidate` is in the tests (Codex).
- Rejected in round 2: the same text for each other error of the system (Copilot; that error names the path already).
- Taken from round 3: the exact form of the worker test (both) and a test of the empty value (Copilot).
- Rejected in round 3: again the order of the checks in `setup` (Codex), and one look at the folder in place of two in `setup` and `task` (Codex; the second look costs nothing).
- Plan review: 3 rounds, last result Codex and Copilot `needs-attention`.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/327-check-working-folder/
