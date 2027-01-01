---
kind: "issue"
number: 529
title: "Show why a review command failed in the review tests"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-01T11:47:11Z"
updated_at: "2027-01-01T19:35:32Z"
closed_at: "2027-01-01T19:35:17Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/529"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Likely cause","Plan comparison"]
body_text: true
body_lines: [10,53]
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

- [x] When the companion ends with no output in a review test, the failure message holds its exit code or signal, and its stderr.
- [x] When a review test gets another exit code than it expects, the failure message holds stdout and stderr.
- [x] When a git command of the test setup fails, the message holds the command, its exit code and its output.
- [x] `npm test` passes on Windows and Linux.

## Likely cause

In two of the three cases the log shows that a command on Windows ended with exit code 1: once with an empty stderr, and once a plain `git config` of the setup with no text at all. In the other case it shows only an empty stdout. A process that another process stops on Windows ends in just that way (tried here with `taskkill /F` and with `process.kill`: exit code 1, no signal, no text). So another test that runs at the same time can have stopped it, with a process id that Windows gave to a new process. Several tests stop saved process ids in their cleanup, after a check that only says that the id is in use. No log links one of them to a failure, so the cause stays open. Nothing points to the plugin. At the next failure, exit code 1 with two empty outputs speaks for this cause, and any other text against it.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: the helpers return the raw result, `JSON.parse` fails before the check of the exit code, and `git()` shows only one text. One function in the helpers describes a command, with limits and no environment.
- Different: where the text is added. Copilot CLI gives each run an expected exit code and stops before `JSON.parse`. That needs a change at each call, and it misses a wrong text with the right exit code. Codex puts a wrapper around the two review test files. Claude uses one `afterEach` in the helpers, which holds for every test file that imports them, with no change in a test. Taken: Claude's.
- Different: Codex also takes in the commands that the safety tests start with `spawn`. First not taken, then taken for the two review tests that check an exit code, after the plan review.
- Taken from Codex: `gitBytes()` too, and a mark for an empty output.
- From the plan review: `t.diagnostic` in place of a change of the error, a new list for each test, and a child test run without `NODE_TEST_CONTEXT`.
- Found in the full test run: one helper loaded the test helpers into the companion process. It now gives only the source of the function that it needs.
- Refactor: none.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-01T17:36:46Z, https://github.com/tmathura/copilot-plugin-cc/issues/529#issuecomment-8286915550

Plan review round 1 (2027-01-01): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 1 finding

fixed: Codex: text that is added to the error does not show in each report form

fixed: Codex: a child test can show or clear the commands of its parent

fixed: Codex: the inner test run skips its file when it gets NODE_TEST_CONTEXT, and the shown arguments can look like output

fixed: Codex: a review test that starts the companion with spawn checks an exit code and throws the output away

fixed: Codex: the trial on Windows shows a possible cause only, so the cause stays open

fixed: Copilot CLI: a command that runs while the test file loads is shown for the first test

loop ended: no finding changed a requirement or a contract
