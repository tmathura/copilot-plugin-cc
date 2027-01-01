---
kind: "issue"
number: 529
title: "Show why a review command failed in the review tests"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-01T11:47:11Z"
updated_at: "2027-01-01T11:47:12Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/529"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #529: Show why a review command failed in the review tests

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-01T11:47:11Z, https://github.com/tmathura/copilot-plugin-cc/issues/529

## Problem

On the Windows CI machine, a test that runs a review command fails now and then, and the log does not show why. Each time, the one rerun passed with the same code:

- CI run 53132656085 (`main`, merge of #526), attempt 1: "an adversarial review whose second try gives no valid verdict fails after exactly two runs and says why" in `tests/runtime-review-safety.test.mjs`. The command printed nothing on stdout, so `JSON.parse` failed with `Unexpected end of JSON input`. The log holds neither the exit code nor stderr.
- CI run 53110946058 (PR #522), attempt 1: "review sends /review with the working-tree diff on the read-only profile" in `tests/runtime-review.test.mjs`. The command ended with exit 1 after 1.1 seconds. Stderr was empty, and the test does not show stdout.
- CI run 53068424619 (`main`), attempt 1: a test of `tests/runtime-review-safety.test.mjs` failed in its setup, because a git command ended with exit 1. The log has no text from git.

So nobody can tell if it is the test machine, the tests or the plugin. If it is the plugin, a user can get a review command that ends with no output.

## Expected behaviour

When a command that a test runs gives an answer that the test does not expect, the log shows how it ended: its exit code or signal, the start error if there is one, stdout and stderr. The next failure of this kind then shows its cause.

## Solution requirements

- Do it once, in the shared test helpers that run the companion and git, not in each test.
- Show only the output of the test's own commands, and limit its length. Print no environment.
- A test that passes prints nothing more than now.
- Do not add a second try, and do not hide a failure.
- Look for the cause with the three cases above. If it is found in the plugin, write it in this issue and fix it in a ticket of its own.

## Acceptance criteria

- [ ] When the companion ends with no output in a review test, the failure message holds its exit code or signal, and its stderr.
- [ ] When a review test gets another exit code than it expects, the failure message holds stdout and stderr.
- [ ] When a git command of the test setup fails, the message holds the command, its exit code and its output.
- [ ] `npm test` passes on Windows and Linux.
