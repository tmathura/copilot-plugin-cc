---
kind: "issue"
number: 542
title: "Find a token directly after a written line break"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2027-01-02T03:37:02Z"
updated_at: "2027-01-02T07:56:38Z"
closed_at: "2027-01-02T07:56:22Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/542"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,57]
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

- [x] For each pattern that starts with `\b`, a test finds its value after a written `\n`, `\r` and `\t` and after `%2F`, or a comment says why not.
- [x] The comparison of the old and the new script on this repo and on `node_modules` shows no lost find and no false find.
- [x] The test on repeated texts passes with a part for the new start.
- [x] `npm test`, `npm run build` and `npm run check-version` pass.

## Plan comparison

Codex and the Copilot CLI each made a plan from the text of this issue alone. Claude made a third one.

**All plans agree:** the cause is the `\b` at the start; one shared start that takes no character; failing tests first, with samples built from parts; a part for the new start in the test on repeated texts; compare the old and the new script on the repo and on `node_modules`; no release.

**Differences:**

- **Where the new start goes.** All three plans put it in the present patterns. The plan review showed that this changes finds of today, for example a `Set-Cookie` header after `\n`. Taken: a last search of its own, which adds only what the finds of today do not cover. So they stay as they are.
- **Which encoded characters.** Codex takes only `%2F`. The Copilot CLI takes `%` with any two hex digits. Taken: each ASCII character, because a token also stands after `%0A` and `%3D` in a link. A letter of another language is left out, because a word can go on after it.
- **The JSON form `\u000a`.** Claude adds it. It is a written escape too, and a trial showed the same fault.
- **The URL with a password.** The Copilot CLI leaves it as it is, because another start would change the text of a find of today. With the last search that cannot happen, so it is in.
- **The bearer token and the connection string.** After an escape they count only when their value looks random. Without that, prose and a file name such as `tPwd=notes.md` after a backslash would be finds.
- **From the Copilot CLI:** a weak value after `\npassword=` is missed as well. That is not part of this issue.

**Refactor:** the code in `findSensitive` that joins finds becomes a function, because it is used twice. Its only caller is `findSensitive`.

**Changed by the plan review:** the new search runs on its own after the present ones and adds only what the finds of today do not cover. An encoded letter or digit is no escape. Some forms stay missed, each with a comment in the code or a line in the PR.

Plan review: 4 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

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

***

**Comment** by `tmathura`, 2027-01-02T04:58:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/542#issuecomment-8299321643

Plan review round 2 (2027-01-02): Codex needs-attention, 4 findings; Copilot CLI needs-attention, 7 findings

fixed: Codex: after an encoded slash, a URL with a password and a host with a dot is an email address today, and the last search does not see it

fixed: Codex: a new cookie find can take in an email address that the owner acknowledged

fixed: Codex: prose after Bearer and an escape would be a false find

fixed: Codex: the plan does not say how a place in the copy becomes a place in the text, and a slow way costs too much time

fixed: Copilot CLI: the longer cookie find also changes the kind of a find of today

rejected: Copilot CLI: a token in an email address after an escape stays a private find and does not stop the export: by design: the issue keeps the kind of each find of today, its text is replaced in an export, and a test now fixes it

fixed: Copilot CLI: the plan does not say how a find is moved back, and a marker has another length than its text

rejected: Copilot CLI: a weak value in a connection string after an encoded sign is missed: by design: main misses it too, and without the check a file name after an encoded slash is a false find; the PR names it

fixed: Copilot CLI: the plan does not say where the check of the connection string goes (part of the finding above)

fixed: Copilot CLI: the test on repeated texts needs a URL, a cookie and many finds next to each other after an escape

fixed: Copilot CLI: a test must not ask for no find after other escapes, and the PR has to name the ones that are left out

rejected: Copilot CLI: the URL with a password needs no new start: wrong: after an encoded slash, one with the host localhost gives no find today

***

**Comment** by `tmathura`, 2027-01-02T05:04:58Z, https://github.com/tmathura/copilot-plugin-cc/issues/542#issuecomment-8299423070

Plan review round 3 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 7 findings

rejected: Codex: a new secret find takes in a private word inside it: by design: a private word can never hide a secret, and each secret of today does the same

fixed: Codex: the blanked copy can leave a part of a URL password in the text

rejected: Codex: a file with a UUID as its name after Pwd= and an escape, and a URL with a port and an email address but no slash, are false finds: rare case: after a space or a slash main finds both too

fixed: Codex: the blanked copy can make a cookie header go on after a real line break

fixed: Codex: the plan does not say that the search goes on after the line that a cookie header has read

fixed: Copilot CLI: the blanked copy needs the same length, its own sign and the real line breaks

fixed: Copilot CLI: parts of a cookie header with no value would be finds

fixed: Copilot CLI: the end of an AWS or Google key would be judged on the blanked text

fixed: Copilot CLI: a new find inside a value that is let pass has no test

rejected: Copilot CLI: a capital letter in the escape counts in three patterns: rare case: a path such as a drive, a backslash and a capital letter directly before the word Cookie and a colon, or before a URL with a password

fixed: Copilot CLI: the plan does not name the other patterns that miss a value after an escape

fixed: Copilot CLI: the comparison must not print a value

***

**Comment** by `tmathura`, 2027-01-02T05:11:19Z, https://github.com/tmathura/copilot-plugin-cc/issues/542#issuecomment-8299527146

Plan review round 4 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 8 findings

rejected: Codex: a private word that starts in a new find and goes on after it gets another text: by design: a private word can never hide a secret, and each secret of today does the same

rejected: Codex: a URL with a port and a sign in its query, with no slash between them, is a false find after an encoded slash: rare case: main finds the same URL after a space

rejected: Codex: a file name and a random value in two joined connection string fields are one find: wrong: the match holds the random value, so the find is right

fixed: Codex: the plan does not say that the list of values that were let pass is not read, and the speed test has no such text

rejected: Codex: a test of the whole export with a token after an escape is missing: other: the present export tests show that a secret find stops it with exit 4, and the change is only in which finds there are

rejected: Copilot CLI: a private word between a new find and a find of today joins them: by design: each secret of today does the same with a private word

fixed: Copilot CLI: an encoded letter or digit before a token is a part of a word

fixed: Copilot CLI: the plan does not say that the random check misses some values

fixed: Copilot CLI: the plan does not say what happens when the new search gives a false find in this repo

fixed: Copilot CLI: the test for an escape in the text must take the same escapes as the patterns

fixed: Copilot CLI: the sentence on capital letters in an escape is not clear

rejected: Copilot CLI: Password= with a random value after an escape is missed today: wrong: a run on main finds it with the key entry that judges the value

fixed: Copilot CLI: the plan does not name the headers and key names that stay missed after an escape

loop ended: no finding changed a requirement or a contract
