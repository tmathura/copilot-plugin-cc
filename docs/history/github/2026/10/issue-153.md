---
kind: "issue"
number: 153
title: "Keep Copilot's review tools out of the .git folder"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-27T23:42:15Z"
updated_at: "2026-12-25T00:35:55Z"
closed_at: "2026-12-25T00:35:55Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/153"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,71]
---

# Issue #153: Keep Copilot's review tools out of the .git folder

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-27T23:42:15Z, https://github.com/tmathura/copilot-plugin-cc/issues/153

## Problem

In a review or a read-only task, Copilot's `view` tool can open `.git/config` in the repo. A remote
URL there can hold a token (`https://<token>@github.com/...`). Copilot can quote what it reads in its
answer, and the answer goes into the job file and the job log. Principle IV of the constitution says
tokens and other credentials MUST NOT appear in the job files or the logs.

Checked on 2026-10-28 with the real Copilot CLI 1.0.95 on Windows: in a repo with no link, a
read-only task (the review's tool profile: `view`, `glob`, `grep`) asked to view `.git/config`
printed a marker set with `git config probe.marker ...`. Found while planning #149, which keeps the
plugin's own review context free of files behind links; this gap is in Copilot's own tools, with no
link needed.

## Expected behaviour

Copilot's tools in a review or a read-only task cannot read the repo's `.git` folder, or, if Copilot
CLI gives no way to stop it, the README states the limit and no token from `.git/config` reaches the
job files through the plugin.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Check Copilot CLI's documented options for limiting a read tool by path (for example a deny rule
  with a path pattern for `view`, `glob` and `grep`), and use one if it exists.
- If none exists, state the limit in the README, and check whether the plugin can keep a token out of
  the job file in another documented way.
- A test with the fake CLI for the arguments the plugin passes; a run with the real CLI to show the
  result.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A review cannot read `.git/config` with Copilot's tools, or the README states that it can.
- [ ] The plan says which Copilot CLI option was checked, and what it does.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot and Claude agree: the read-only profile in `buildCopilotArgs` limits tools, not
  paths; first look for a Copilot CLI path rule; if one works, add it there for reviews, the gate
  and read-only tasks, and update the argument tests; else state the limit and look at
  `--secret-env-vars`.
- Codex pointed at GitHub's CLI reference, which documents the `read` permission kind (`read(.env)`);
  the CLI's own `help permissions` leaves it out. Claude probed Copilot CLI 1.0.95 and 1.0.93:
  `--secret-env-vars` does not redact a value from the answer; `read(.git)` alone does not stop
  `view`; `read(.git/**)` stops `view` but not `grep` on the `.git` folder; both together refuse
  every route probed (`view` on `.git/config`, `.GIT/config`, a nested repo, an absolute path and
  `../.git` from a subfolder; `grep` on `.git`, `./.git`, `.git/`, `.GIT` and the absolute path)
  while `.github/`, `.gitignore` and plain files still read. Taken: both rules.
- Copilot would also consider the write profile; kept as it is, because a `--write` task's shell
  reads `.git` anyway; the README states it.
- Plan review (5 rounds; both approve in round 5) added: the `grep` route in the real-CLI check
  through the plugin, the login-check test, a refused-read test with the event shape the real CLI
  sends, the `.git*` files that must stay readable, the subfolder case, and the README limits.
  Rejected: a `.git` probe in the release-run steps (a workflow change for its own ticket).
- Second plan (2026-12-25): the first assessment was never committed, so it was written again from the points above. The blind plans did not run again. New probes with Copilot CLI 1.0.129 and 1.0.93 gave the same result. With both rules, a junction to `.git`, short and odd Windows spellings, a worktree and a subfolder are refused too.
- Plan review of the second plan (1 round, Codex and Copilot). Applied: the real check must show each refused call, also in a real review; the README text on folder links; the limits (bare repo, git folder with another name, a resumed older session, tested on Windows only). Rejected: a new test for a CLI that refuses the new flag (Codex), because the existing `reject-flags` test covers any refused flag; a rule for the real git folder (Copilot), because the issue is about `.git`, so it is a stated limit.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/153-keep-tools-out-of-git-folder/
