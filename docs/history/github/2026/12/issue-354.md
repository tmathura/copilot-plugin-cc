---
kind: "issue"
number: 354
title: "Stop a test when a git command of its setup fails"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-27T00:29:04Z"
updated_at: "2026-12-27T13:56:42Z"
closed_at: "2026-12-27T13:56:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/354"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,45]
---

# Issue #354: Stop a test when a git command of its setup fails

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-27T00:29:04Z, https://github.com/tmathura/copilot-plugin-cc/issues/354

## Problem

On 2026-12-27 the Windows CI job of PR #353 failed once in `tests/git.test.mjs`, "a junction or folder link to a git-ignored folder in the repo leaks no name or text". That PR changes only history files.

The test adds and commits `.gitignore`, and then makes a review. In the failed run, the review showed `.gitignore` as a new file that is not staged, so `git add` had not worked. The log does not say why. The test calls git with the helper `run` from `tests/helpers.mjs`, which gives back the result and checks nothing. So the test went on with a wrong repo and failed later, in a check on something else.

About 110 set-up lines in `tests/` call `run("git", ...)` and ignore the result. The helper `git(repo, ...)` in the same file does check the exit code and shows git's error text.

## Expected behaviour

When a git command in the set-up of a test fails, the test stops at that line and shows what git said.

## Solution requirements

- Each set-up call of git whose result nobody reads checks the exit code. It uses the helper that exists.
- The git calls in `initGitRepo` check it too.
- A call that a test expects to fail, or whose result the test reads, stays as it is.
- No retry and no wait: this ticket makes the cause visible, it does not hide it.

## Acceptance criteria

- [ ] No line in `tests/` starts a git command for the set-up and ignores its result.
- [ ] A test whose set-up command fails shows the command's error text. Checked by hand with a wrong git command.
- [ ] All tests pass on Windows and Linux.
- [ ] Only files in `tests/` change.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `run` returns the result and checks nothing, so a failed `git add` or `git commit` of a set-up goes unseen. Each set-up call becomes a call of the helper `git(repo, ...args)`, which exists, also the seven calls in `initGitRepo`. Calls whose result is read, or that may fail by design, stay. No retry and no wait.
- Different: Claude first wanted `run` to check git itself. The change is smaller, but each call that fails by design then needs an option, and the issue asks for the helper that exists. Not taken; Copilot rejects it too.
- Taken from Codex: a regression test in `tests/helpers.test.mjs` that `git()` throws with git's text.
- Taken from Copilot: the list of calls that stay, each with its reason.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Applied: `git()` also shows git's normal output or the start error when there is no error text; the calls that may fail by design get no check; the new test looks for the file name only; the search command; the calls with `shell: false`; both CI jobs as a check. Rejected: none.

loop ended: no finding changed a requirement or a contract
