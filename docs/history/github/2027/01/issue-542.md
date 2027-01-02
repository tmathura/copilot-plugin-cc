---
kind: "issue"
number: 542
title: "Find a token directly after a written line break"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-02T03:37:02Z"
updated_at: "2027-01-02T04:15:13Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/542"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #542: Find a token directly after a written line break

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-02T03:37:02Z, https://github.com/tmathura/copilot-plugin-cc/issues/542

## Problem

The sensitive-text check (`PATTERNS` in `scripts/history.mjs`) misses a token that stands directly after a written escape, as in pasted JSON or a log: a backslash and the letter `n`, then the token. A token after an encoded slash in a link (`%2F`) is missed too. A review of #501 found it.

The patterns of known tokens start with `\b`, which needs a word boundary. The last letter of the escape stands directly before the token, so there is no boundary.

Tried on 2027-01-02 with invented values: a GitHub token, an Anthropic key, an AWS key id and a `Bearer` header give no find after a written `\n`. With a space there, the GitHub token is found.

The repo is public. An issue or a PR with such a log line passes the history export, and the token is then written to `docs/history`.

## Expected behaviour

The check finds a known token also when a written escape (`\n`, `\r`, `\t`) or an encoded character (`%2F`) stands directly before it.

## Solution requirements

- Confirm the fault with a failing test first. Build each sample from parts, so that the check of the repo does not find it.
- Look at each pattern that starts with `\b`. A pattern where this start would give false finds stays as it is, with a comment that says why.
- Keep the kind and the text of each find of today, so that a find that the owner acknowledged does not count as new. Keep the time limits of the tests.
- No file under `plugins/copilot/` changes, so this is not a release.

## Acceptance criteria

- [ ] For each pattern that starts with `\b`, a test finds its value after a written `\n`, `\r` and `\t` and after `%2F`, or a comment says why not.
- [ ] The comparison of the old and the new script on this repo and on `node_modules` shows no lost find and no false find.
- [ ] The test on repeated texts passes with a part for the new start.
- [ ] `npm test`, `npm run build` and `npm run check-version` pass.

***

**Comment** by `tmathura`, 2027-01-02T04:15:13Z, https://github.com/tmathura/copilot-plugin-cc/issues/542#issuecomment-8298628339

Plan review round 1 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 6 findings

fixed: Codex: a Set-Cookie header after a written line break is found today from the word Cookie on, and the new start would change its text

fixed: Codex: a token in a link that is a part of an email address would change its kind

fixed: Codex: a file name that starts with Pwd= after an escape would be a false find

fixed: Codex: many new finds next to many header finds cost too much time

fixed: Codex: the comparison has to look at the text of each find, not only at its line and kind

rejected: Copilot CLI: the value after Password= and an escape is found by no entry today: wrong: a run on main gives the kind "password or key value" for a value that looks random

fixed: Copilot CLI: a token inside a bearer or cookie header after an escape would change the find of today

rejected: Copilot CLI: a cookie after a written line break reads to the real end of the line: by design: it is the same span as after a space today, and a test now fixes it

fixed: Copilot CLI: the plan does not say that the patterns with the flag i also take a capital letter in the escape

fixed: Copilot CLI: tests for other escapes, wrong hex digits and double escapes are missing

fixed: Copilot CLI: the test on repeated texts needs a token after an escape that is too short
