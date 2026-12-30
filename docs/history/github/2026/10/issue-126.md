---
kind: "issue"
number: 126
title: "Create the state folder with mode 0700 under CLAUDE_PLUGIN_DATA too"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:13:34Z"
updated_at: "2026-10-27T19:52:48Z"
closed_at: "2026-10-27T19:52:48Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/126"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,55]
---

# Issue #126: Create the state folder with mode 0700 under CLAUDE_PLUGIN_DATA too

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:34Z, https://github.com/tmathura/copilot-plugin-cc/issues/126

## Problem

`plugins/copilot/scripts/lib/state.mjs:102-108` sets mode 0700 on the state folder only for the home fallback (`~/.copilot-companion`). With `CLAUDE_PLUGIN_DATA` set, which is the normal case, `state/<slug>/jobs` is created with the default mode (0755 under umask 022) and the files with 0644. `jobs/<id>.json` holds the full prompt, the `request` payload and Copilot's answer; the log holds the progress. Whether another user can read them depends on the mode of Claude Code's data folder, which the plugin does not check. A shared Linux or macOS host is the realistic exposure. `docs/configuration.md:91-92` says the fallback is 0700, which is true, and says nothing about the normal case. Found by code review on 2026-10-21, from the code.

## Expected behaviour

The plugin's own state folder and job files are readable by the owner only, on macOS and Linux, wherever the data folder is.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Create `state/<slug>` and `jobs/` with mode 0700 and the job and log files with 0600 on non-Windows, also under `CLAUDE_PLUGIN_DATA`. Do not change the mode of folders the plugin does not own.
- A test that checks the mode on non-Windows (skip on Windows).
- Update `docs/configuration.md` "Where the plugin keeps its data".
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] On macOS and Linux, the state folder is 0700 and the job and log files are 0600, with and without `CLAUDE_PLUGIN_DATA`.
- [ ] Windows behaviour is unchanged.
- [ ] `docs/configuration.md` says so.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass, and CI passes on ubuntu, macOS and Windows.

## Plan comparison

- Codex, Copilot and Claude agree: on non-Windows, `ensureStateDir` makes `state/<slug>` and `jobs`
  0700 (created with the mode and set again for folders from an older version); `writeJsonAtomic`
  creates its temp file 0600, so `state.json` and `jobs/<id>.json` are 0600 after the rename; the
  log writes in `tracked-jobs.mjs` use 0600; the data folder is left alone; docs, a patch release.
- Codex would also set the mode of an existing log before each append; Copilot and Claude set it once
  where the log is created. Taken: the creation path only; an older log sits in the now-0700 `jobs`
  folder.
- Copilot adds: the lock owner files need no change (a pid and a token, in the 0700 folder). Taken.
- Codex adds: a README difference bullet and the header comments. Taken.
- Claude found that `writeJsonFile` in `lib/fs.mjs` has no caller, so it needs no change.
- Plan review (Codex 11 rounds, Copilot 9; both approve at the end) added: tightening the plugin's
  own `state/<slug>` and `jobs` from an older version, so the acceptance holds after an upgrade;
  each folder best effort in its own `try` with `lstat` first (a link, or a failed `lstat` on
  `state/<slug>`, changes nothing), so `status` and `cancel` never break; `createJobLogFile`
  tightening an existing log; tests that set the umask, use a fresh data folder, and cover links,
  failures and the temp file's mode. Rejected: refusing writes when tightening fails (the folder is
  open whatever the plugin does, and it would block reviews), tightening an old log on every
  append (only a job that runs across an upgrade has one), and a check for links planted in the
  owner-only `jobs` folder.

Bug notes: .specify/bugs/126-state-folder-owner-only/
