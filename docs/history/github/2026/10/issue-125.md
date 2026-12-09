---
kind: "issue"
number: 125
title: "Treat EPERM from linkSync as a busy lock only when a lock file exists"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:31Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/125"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,30]
---

# Issue #125: Treat EPERM from linkSync as a busy lock only when a lock file exists

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/125

## Problem

`tryLinkLock` (`plugins/copilot/scripts/lib/state.mjs:233`) reads `EPERM` from `fs.linkSync` on Windows as "another process still holds or deletes the lock". On a volume with no hard links (an exFAT or FAT32 USB drive, a VirtualBox or VMware shared folder, some SMB shares) `CreateHardLink` fails with `EPERM` on every attempt. Every state update then spins for the full 5-second lock timeout and reports "The lock has no readable owner; delete it and retry", although no lock file exists. This happens only when `CLAUDE_PLUGIN_DATA` or the home folder is on such a volume. A volume that returns `EINVAL` or `ENOSYS` instead throws at once, which is fine. Found by code review on 2026-10-21, from the code; not seen in a run.

## Expected behaviour

On a volume without hard links, the plugin fails fast with an error that names the cause and the folder, or falls back to a lock that works there. It does not spin for 5 seconds and blame a lock file that does not exist.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- When `linkSync` fails with `EPERM` and no lock file exists after a short retry, throw an error that says the state folder's volume does not support hard links and how to move the state folder (`COPILOT_COMPANION_PLUGIN_DATA`, `docs/configuration.md`).
- A test with a `linkSync` stub that always throws `EPERM` while the lock file is absent.
- Add the case to the troubleshooting text (see the docs ticket on missing docs), or to `docs/operations.md`.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] With a `linkSync` that always fails with `EPERM` and no lock file, `updateState` fails within one retry with an error that names the volume problem and the fix.
- [ ] A real busy lock on Windows still waits and reclaims as today.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
