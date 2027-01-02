---
kind: "issue"
number: 501
title: "Find more forms of secrets in the sensitive-text check, and make it fast on repeated texts"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-31T21:49:39Z"
updated_at: "2027-01-02T03:36:35Z"
closed_at: "2027-01-02T03:36:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/501"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,71]
---

# Issue #501: Find more forms of secrets in the sensitive-text check, and make it fast on repeated texts

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T21:49:39Z, https://github.com/tmathura/copilot-plugin-cc/issues/501

## Problem

The sensitive-text check (`PATTERNS` and `findSensitive` in `scripts/history.mjs`) misses many written forms of a secret. The repo is public and git keeps each commit, so a secret that the check misses cannot be taken back.

Tried on 2026-12-31 with an invented random value of 21 letters and digits. `<value>` stands for it. The check gives no find for:

- the names `token`, `private_key`, `access_key`, `my-token` and `dbPassword`;
- an unquoted value of a known key name that starts with `$` or `(`;
- an `Authorization` header with the scheme `Basic` or `token`;
- `token := <value>`, `"token" => "<value>"`, and a type before the sign, as in `token: string = "<value>"`;
- a value on the next line in a YAML text block (`token: |`);
- a value in round or square brackets;
- a key name in bold (`**api_key**: <value>`);
- a home folder path in its WSL form, and one with a small `users`.

The check is also slow on some texts. A text of 65,536 characters, the longest comment on GitHub, that only repeats one short part takes 2.5 seconds (`a.`), 1.7 seconds (`a_`) and 3.1 seconds (`eyJ-`). The time grows faster than the length.

## Expected behaviour

The check finds a random value in each of these forms, or a comment in the code says why a form is left out. A text of 65,536 characters takes about one second at most, also when it repeats one short part.

## Solution requirements

- Confirm each form with a failing test first. Build each sample from parts, so that the check of the repo does not find it.
- Leave a form out when it cannot be told from common code, prose or a template, and give the reason. A false find of a secret stops each export with exit 4.
- Keep each find of today, and replace each find to its end.
- Measure each pattern alone, and change only the slow ones.
- Compare the old and the new script on this repo and on `node_modules`. Tell the owner the kind and place of each new find in the history, never its value, before the merge.
- No file under `plugins/copilot/` changes, so this is not a release.
- Keep the cookie rules: a second cookie after a comma, and an attribute value with a `=` in it, still count.

## Acceptance criteria

- [x] The tests for the cookie rules pass unchanged.
- [x] Each form in the list has a test that finds it, or a comment with the reason why it is left out.
- [x] Tests with common code, prose, paths and templates give no find.
- [x] A test checks repeated texts of 65,536 characters against a time limit.
- [x] The comparison of the old and the new script shows no lost find.
- [x] `npm run history -- check` and a trial export in a throwaway clone give no false find.
- [x] `npm test`, `npm run build` and `npm run check-version` pass.

## Plan comparison

Codex and the Copilot CLI each made a plan from the text of this issue alone. Claude made a third one.

**All plans agree:** change only `scripts/history.mjs` and `tests/history.test.mjs`; write a failing test first for each form, with samples built from parts; an ambiguous name such as `token` counts only when its value looks like a key; `Basic` and `token` count only after an `Authorization` name; the slow patterns are the email address, the URL with a password and the JWT; compare the old and the new script on the repo and on `node_modules`; the cookie tests stay as they are; no release.

**Differences:**

- **One wider pattern or new entries.** Codex extends the present key pattern. The Copilot CLI and Claude add new entries next to it. Taken: new entries. The present ones stay as they are, so no find of today can change, and each new one can be timed alone.
- **What counts as a key.** The Copilot CLI keeps the present test (12 characters, a letter and a digit). Claude takes a stricter test for the new entries: the value must look random, by how often small letters, capitals and digits change and by how much of it is made of words. The present test would find names in code such as `base64ToUtf8String`. Taken: the stricter test. So a value of few characters, or of plain words, after a new name is missed.
- **Speed.** Codex starts with a cheap look for the needed sign. The Copilot CLI uses a look behind, so that a run of characters is read once. Claude makes the part after the run optional and skips a match without it. That also reads each run once, and a test can show that the finds stay the same. Taken: the optional part.
- **From Codex:** each old find must stay fully covered, also when a new find joins it, and a check of the cleaned text must find nothing more.
- **From the Copilot CLI:** repeated `$`, `(`, `[` and `"` in the speed test.

**Left out, each with a comment in the code:** `/users/<name>` with no drive (it is the usual form of a web address); a value in the query of a link after a key name (an id looks the same).

No refactor of other code is needed.

**Changed by the plan review:** a find of today keeps its kind and text, so that a find that the owner has acknowledged does not count as new; a new find that covers nothing more is left out. The tests also have markers, links, line numbers, long values with many key names, and samples at the edges of the three changed patterns.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-01T23:56:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/501#issuecomment-8294097952

Plan review round 1 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 7 findings

fixed: Codex: a new Authorization find starts before the present Bearer find, so its hash changes and an acknowledged find counts as new

fixed: Copilot CLI: a new entry that overlaps a present find can change its text or kind, and the comparison does not check the exact kind and text

fixed: Copilot CLI: the plan does not say if the rule for a value that holds another key applies to the new entries

fixed: Copilot CLI: no test shows that a marker of this script is no value after the new signs

fixed: Copilot CLI: the random texts and the speed test miss the characters at the edges of the three changed patterns, such as a repeated a@a.

fixed: Copilot CLI: no test shows the line numbers after joined finds, with CRLF, and with many finds

fixed: Copilot CLI: the plan does not say where the limits of the new patterns are, and the speed test has no repeated a, _ and -

fixed: Copilot CLI: no test shows that the general names give no find in the new home folder forms

fixed: Codex: no test shows that a link with /mnt/c/users/ in it gives no find

fixed: Codex: the speed test misses a repeated secret, which takes half a second today, and values longer than the limit

rejected: Codex: a random value after a dollar sign or in round brackets, and a UUID after token, can be normal code: by design: a name in code is mostly words and does not look random, a UUID after such a name can be a real key, and the comparison on node_modules shows what the rule finds in real code

fixed: Codex: no samples in the tests have the same signs as a secret but a name of code as the value (part of the finding above)

rejected: Codex: a tag, a table, a hash and curly brackets are not in the list of the issue: by design: they are written forms of the same names and the same header, the same pattern reads them, and the issue asks that no secret is missed

***

**Comment** by `tmathura`, 2027-01-02T00:01:05Z, https://github.com/tmathura/copilot-plugin-cc/issues/501#issuecomment-8294174339

Plan review round 2 (2027-01-02): Codex needs-attention, 7 findings; Copilot CLI needs-attention, 7 findings

rejected: Codex: the present pattern for key names reads a repeated secret again from each start, so its time grows faster than the length: by design: 65,536 characters take 0.47 seconds, which is under the limit of the issue, and the issue asks to change only the slow patterns; the speed test holds this case

rejected: Copilot CLI: a long repeated secret stays slow, and the present pattern needs a fix too: by design: 65,536 characters take 0.47 seconds, which is under the limit of the issue, and the issue asks to change only the slow patterns; the speed test holds this case

fixed: Codex: no speed test has a long value with many key names in it, which would show a second slow search in the new patterns

fixed: Codex: the plan does not say when a new find is left out before the finds are joined, and that a private word over a whole secret still becomes a secret

fixed: Copilot CLI: the plan does not say how a find of today keeps its text and its hash

repeat: Codex: a random value after a dollar sign or in round brackets, and a UUID after token, can be normal code: same reason as round 1: by design: a name in code is mostly words and does not look random, a UUID after such a name can be a real key, and the comparison on node_modules shows what the rule finds in real code

rejected: Codex: a Basic value that is only an example in docs is a find too: by design: a real password can be a plain word, so nothing tells it from an example

fixed: Codex: the plan does not say that the rule for a marker holds for the new entries only

rejected: Codex: the plan drops the present finds of a token in the query of a link: wrong: the entry for a signed URL stays as it is

fixed: Codex: random texts alone do not make sure that the comparison of the three patterns has any finds, and it must compare kind, text and line

rejected: Codex: a trial export can skip items that did not change, so it can hide false finds: wrong: the comparison of the old and the new script reads the raw copy of each issue and PR in docs/history, without the list of acknowledged finds

repeat: Codex: a tag and curly brackets are not in the list of the issue: same reason as round 1: by design: they are written forms of the same names and the same header, the same pattern reads them, and the issue asks that no secret is missed

fixed: Copilot CLI: no test shows a new find inside a present value that is let pass, and that the cleaned text then has no find

fixed: Copilot CLI: the plan does not say that a small users after one letter with no colon is no find, and the WSL form has no test with a real name

rejected: Copilot CLI: a page cursor or a form token in code looks random too, such as nextToken: by design: nothing in the text tells it from a login token, and the present pattern already finds next_token

fixed: Copilot CLI: samples at the edges of the three changed patterns are missing, such as two @ signs and a JWT start inside another one

fixed: Copilot CLI: the plan does not say where the owner gets the list of new finds

loop ended: no finding changed a requirement or a contract
