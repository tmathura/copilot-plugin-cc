---
kind: "issue"
number: 121
title: "Skip the symlink tests when the OS refuses to create a symlink"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T09:13:19Z"
updated_at: "2026-12-30T22:39:07Z"
closed_at: "2026-12-30T08:29:26Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/121"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,38]
---

# Issue #121: Skip the symlink tests when the OS refuses to create a symlink

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:19Z, https://github.com/tmathura/copilot-plugin-cc/issues/121

## Problem

Two tests in `tests/git.test.mjs` create file symlinks with `fs.symlinkSync` and no `try`/`catch`: line 153 ("skips broken untracked symlinks") and line 375 ("never reads the target of an untracked symlink"). On Windows without Developer Mode or admin rights, and in a Git Bash process that did not inherit the right (seen on 2026-10-21, with Developer Mode on), `symlinkSync` throws `EPERM` and both tests fail. The rest of the suite handles this: `tests/spec-review-page.test.mjs:262-275, 283-289` wrap the same call and `t.skip`, and `tests/runtime-hooks.test.mjs:155,182` use a `junction` on Windows. CI passes because `windows-latest` runners are elevated.

## Expected behaviour

A developer runs `npm test` on any Windows setup and sees the two tests skipped with a reason, not failed, when the OS refuses the symlink.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Wrap the two `symlinkSync` calls as `tests/spec-review-page.test.mjs` does, and `t.skip` on `EPERM`. Keep the tests running where symlinks work (CI and most machines).
- Add the skip reason to `docs/development.md` or the test guide, so a developer knows why the count differs.

## Acceptance criteria

- [ ] On a Windows machine without the symlink right, `npm test` passes with the two tests skipped.
- [ ] On CI (ubuntu, macOS, Windows) the two tests still run and pass.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: only the two tests that the issue names get the guard: `EPERM` skips the test with a reason, and each other error still fails it. A skip for all of Windows would be wrong, because CI on Windows can make links.
- Taken from the plan review: only these two calls change; the log of both CI jobs is read, so that the tests really run there.
- macOS is not tested: its CI job is paused.
- Plan review: 1 round, `needs-attention`.

loop ended: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-30T22:39:07Z, https://github.com/tmathura/copilot-plugin-cc/issues/121#issuecomment-8236875256

Acceptance criteria that are not met

- On a Windows machine without the symlink right, `npm test` passes with the two tests skipped.
  Reason: PR #456 says that a real Windows account without the right to make symlinks was not checked; the skip was only tried with a stand-in for the refused link.
- On CI (ubuntu, macOS, Windows) the two tests still run and pass.
  Reason: The CI logs show that the two tests ran and passed on Ubuntu and Windows, but macOS was not checked, because its CI job is paused.
