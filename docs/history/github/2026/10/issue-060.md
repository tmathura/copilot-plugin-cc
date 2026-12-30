---
kind: "issue"
number: 60
title: "Install dev dependencies in a new ticket worktree"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-13T17:35:58Z"
updated_at: "2026-10-19T23:55:32Z"
closed_at: "2026-10-19T23:55:32Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/60"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,46]
---

# Issue #60: Install dev dependencies in a new ticket worktree

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T17:35:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/60

## Problem

`workflow-branch` makes a new worktree from `origin/main` and copies only `.env` into it. `node_modules/` is not in git, so the new worktree has no dev dependencies. Step 5 of the ticket workflow then runs `npm run build`, which calls `tsc`, and fails:

```
npm notice run tsc -p tsconfig.prompt-mode.json
'tsc' is not recognized as an internal or external command,
operable program or batch file.
```

Seen on 2026-10-13 in the worktree for #59, on Windows. `npm test` still passes, because the tests use only Node built-ins. Only CI runs `npm ci` (`.github/workflows/pull-request-ci.yml`).

## Expected behaviour

In a new ticket worktree, `npm run build` works without a manual step.

## Solution requirements

- After it makes a new worktree, `workflow-branch` runs `npm ci` in it, when `package-lock.json` exists. A resumed worktree that has no `node_modules/` gets the same step.
- If `npm ci` fails, the skill stops and reports the error, as for any failed step.
- Keep it in bash, with tools from REFERENCE.md "Shell and paths" (`npm` is on the list).
- Not a release: no plugin file changes.

## Acceptance criteria

- [ ] A new worktree made by `workflow-branch` passes `npm run build` with no manual step.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


2026-10-13: skill names updated, because #66 renamed the `cpcc-workflow-*` skills to `workflow-*`.


## Plan comparison

- **Agree:** Claude, Codex and Copilot all add an `npm ci` step to `workflow-branch` that every path (new, local-only, remote-only and existing worktree) reaches, and stop when it fails. None of them changes the plugin, so this is not a release. Copilot also rejected copying or linking the main checkout's `node_modules/`, because it goes stale and symlinks are a problem on Windows.
- **Claude only:** `workflow-manual` Resume enters an existing worktree without `workflow-branch`. So a step that lives only in `workflow-branch` misses a resumed worktree.
- **Plan review (7 rounds):** the install also goes first in REFERENCE.md "Commands", which every build path runs: Step 5, the review rounds, the PR review loop, a resume at any step, and the merge of `origin/main`. It runs `npm ci --include=dev` each time with no `node_modules/` check, because such a check can be wrong after a partial install or a changed lockfile, and the install takes about a second. `--include=dev` keeps the dev dependencies when `NODE_ENV=production` is set. If the install fails, the other commands do not run, and Step 5 decides the kind of failure. `docs/development.md` step 5 says the same for someone who runs the steps by hand.
