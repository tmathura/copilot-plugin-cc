---
kind: "issue"
number: 130
title: "Add the docs a new contributor and a user need"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-21T09:13:45Z"
updated_at: "2026-12-30T22:39:28Z"
closed_at: "2026-12-27T11:58:47Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/130"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,55]
---

# Issue #130: Add the docs a new contributor and a user need

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/130

## Problem

The documentation review on 2026-10-21 found the behaviour docs accurate but not complete. A new contributor or a user has no place to find:

- A `CONTRIBUTING.md`. `docs/development.md` holds the process, but a GitHub reader looks for the file first (the repo has `SECURITY.md` and an issue form already).
- A troubleshooting section: the lock errors ("The lock has no readable owner", "Delete ... .reclaim and retry"), the Windows sandbox error, orphan pids in Task Manager after a cancel, a job stuck in `queued`, and the rule to start a new session before the first `/copilot:*` command (only `README.md:36-39` says it).
- One list of the state files and their fields. `docs/operations.md:35-39` lists three files. The code also has `state.json.lock`, `state.json.lock.reclaim`, the `*.<pid>.<uuid>.tmp` owner files (`plugins/copilot/scripts/lib/state.mjs:203-282`), `closedSessions` with a 30-day TTL (`state.mjs:28`), `config.stopReviewGate`, the folder name `<basename>-<16 hex of sha256(real path)>` (`state.mjs:63-69`), the `jobs/stop-gate-<pid>-<rand>.patches` folders, and the job fields `pid`, `copilotPid`, `stopGateRunId`, `write`, `request`.
- One list of every environment variable the plugin reads or sets: `COPILOT_COMPANION_LAUNCHED_AT`, `COPILOT_COMPANION_STOP_GATE_RUN_ID`, `CLAUDE_ENV_FILE`, `CLAUDE_PROJECT_DIR`, `GIT_DIR`, `CLAUDE_PLUGIN_ROOT`, with `COPILOT_COMPANION_SESSION_ID` (now only in `docs/architecture.md:144`) and the ones `docs/configuration.md` has.
- A companion CLI reference: subcommands, flags and the `--json` output shapes. The contract exists only in `specs/005-copilot-plugin-port/contracts/companion-cli.md`, which the constitution calls history. The `setup` report also checks `node` and `npm` (`copilot-companion.mjs:214-215`), which no doc says.
- The limits that decide behaviour: the inline-diff limit of 2 files and 256 KiB and the untracked file cap of 24 KiB (`plugins/copilot/scripts/lib/git.mjs:11-13`), the lock timeout of 5 s, the status poll of 2 s, the SessionEnd budget of 3500 ms with a 2000 ms stop wait and 500 ms reserve, and the `taskkill` limit of 5 s. The docs say only "small" and "large".
- A test guide: how to run one test file, how the fake copilot behaviours are chosen, and what `tests/runtime-helpers.mjs` gives.
- A picture of the data on disk (the state folder tree), as `docs/architecture.md` has for the flows.

## Expected behaviour

A contributor finds how to contribute, how to run and write tests, and what every file and variable is for, in the repo. A user finds what to do when a job or a lock is stuck.

## Solution requirements

- Planning: Claude plan mode. Docs only, so this is not a release. Type label `documentation`.
- Add `CONTRIBUTING.md` that points at `docs/development.md` and `docs/conventions.md`, and says what to run before a PR.
- Add a "Troubleshooting" section to `docs/operations.md`, and the state file, field and environment variable lists, with the limits above and their code constants.
- Add the companion CLI reference to `docs/architecture.md` or a new `docs/companion-cli.md`, so it does not live in a history folder.
- Add a short "Tests" section to `docs/development.md` or `docs/conventions.md`.
- Follow the "Each fact lives in one file" rule (see the ticket on docs duplication): add each fact once and link to it.

## Acceptance criteria

- [x] `CONTRIBUTING.md` exists and links to the process and the conventions.
- [x] `docs/operations.md` has a troubleshooting section that covers the lock errors, orphan pids, a stuck queued job and the new-session rule.
- [x] One doc lists every state file and job field, and one doc lists every environment variable, each with its code location.
- [x] One doc lists the companion subcommands, flags and `--json` shapes.
- [x] One doc gives the limits above with their values.
- [x] A tests section says how to run one file and how the fake copilot CLI is driven.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `CONTRIBUTING.md`, a troubleshooting part and the state files in `docs/operations.md`, one table of the environment variables in `docs/configuration.md`, and a new `docs/companion-cli.md`.
- Difference: Codex puts the "Tests" section in `docs/development.md`. The plan puts it in `docs/conventions.md`, which has a section on tests already.
- The limit of two files for an inline diff in this issue is old. The code has only a limit on the size, and the docs say that.
- Taken from the plan review: the fields of `state.json` and of the lock owner file (both); each shape of `--json`, not one run for each subcommand (Codex); a message of another program names its version and system (Codex); a queued job has no message, so the text names what the user sees (Codex); the new-session rule moves and the README links to it (Codex); the four commands run (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
