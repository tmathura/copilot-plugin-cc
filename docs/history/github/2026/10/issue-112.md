---
kind: "issue"
number: 112
title: "Use the remote branch when the default branch has no local ref"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T09:12:52Z"
updated_at: "2026-12-30T22:38:41Z"
closed_at: "2026-10-27T08:59:09Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/112"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,51]
---

# Issue #112: Use the remote branch when the default branch has no local ref

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:12:52Z, https://github.com/tmathura/copilot-plugin-cc/issues/112

## Problem

`detectDefaultBranch` (`plugins/copilot/scripts/lib/git.mjs:112-118`) reads `refs/remotes/origin/HEAD`. When it points at `origin/main`, the function returns `main` without checking that `refs/heads/main` exists. The candidate loop below it (lines 120-130) does check local then remote, but only runs when `origin/HEAD` is not set.

Reproduced on 2026-10-21: `git clone -b feature <origin>` gives `origin/HEAD`, `origin/main` and a local `feature` only. `resolveReviewTarget` returns `baseRef: "main"`, and `collectReviewContext` fails with `merge-base HEAD main: exit=128: fatal: Not a valid object name main`. This is the shape of a single-branch clone and of many CI checkouts. The code comes from upstream codex-plugin-cc, so the defect very likely exists there too.

## Expected behaviour

A branch review works in a clone whose default branch exists only on the remote. The base is `origin/<name>` unless `refs/heads/<name>` exists.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- In the `origin/HEAD` branch of `detectDefaultBranch`, return `<name>` when `refs/heads/<name>` exists, else `origin/<name>`.
- Add a test with a single-branch clone of a temp repo.
- Record the difference from upstream in the README section "Differences from the Codex plugin" (correctness).
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [x] A branch review in a clone with `origin/HEAD` but no local default branch runs against `origin/<name>`.
- [x] A clone that has the local branch still uses `<name>`.
- [x] A test covers both.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot and Claude agree: one `show-ref --verify --quiet refs/heads/<name>` check in the
  `origin/HEAD` branch of `detectDefaultBranch`, returning `<name>` or `origin/<name>`; the
  candidate loop stays. All three reject "always return `origin/<name>`", because the issue wants
  the local branch when it exists.
- Codex adds: test both the automatic scope and `--scope branch`, and assert that the clone has
  `origin/HEAD` and `origin/main` but no local `main`. Taken.
- Copilot adds: update the "Changed from upstream" header comment of `tests/git.test.mjs`. Taken.
- Both suggest `git clone -b feature`, as the issue's reproduction does. Taken.
- Claude reproduced the failure on `main` (757e52b) and found the same code in upstream v1.0.6.
- Plan review (4 rounds, both approve in round 4) added: a real `--single-branch` clone (with `main`
  fetched and `origin/HEAD` set), a test for an `origin/HEAD` that points at a missing ref, a
  remote-only variant of the special-character name test, label checks, and the `git.mjs` header
  line. Rejected: dropping the single-branch test (the issue asks for it).

Bug notes: .specify/bugs/112-use-remote-default-branch/
