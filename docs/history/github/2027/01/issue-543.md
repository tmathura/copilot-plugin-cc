---
kind: "issue"
number: 543
title: "Find a secret in more tag and header forms"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-02T03:37:04Z"
updated_at: "2027-01-02T08:46:35Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/543"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,72]
---

# Issue #543: Find a secret in more tag and header forms

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2027-01-02T03:37:04Z, https://github.com/tmathura/copilot-plugin-cc/issues/543

## Problem

The sensitive-text check (`PATTERNS` in `scripts/history.mjs`) misses a random value in some written forms with a tag, and in some headers. The reviews of #501 found them. They were left out there, because that issue does not list them.

Tried on 2027-01-02 with an invented random value. `<value>` stands for it. The check gives no find for:

- a tag between the sign and the value: `token: <code><value></code>`, `<b>password</b>: <code><value></code>`;
- a colon inside the tag: `<b>token:</b> <value>`;
- a tag with an attribute: `<password encrypted="false"><value></password>`;
- an end tag on the next line, or with a space in it: `<token><value></token >`;
- a quoted value with a space in it inside a tag, or the whole element in code marks;
- an `Authorization` header with a bare key, or with a scheme other than `Bearer`, `token` and `Basic`: `Authorization: <value>`, `Authorization: ApiKey <value>`.

The Markdown form `**token:** <value>` is found, and so is `<token><value></token>`.

The reviews of #542 found more forms that are missed. `<escape>` stands for a written line break (a backslash and `n`) or an encoded slash:

- an `Authorization` header with `Basic` or `token`, a key name such as `API_KEY=`, a phone number and a home folder path directly after `<escape>`;
- a token directly after a colour code in a log (an escape character, then `[32m`).

And one form is found with the wrong kind: a GitHub token or a URL password after an encoded slash, in front of a host with a dot, is reported as an email address. Its text is replaced in the export, but the export does not stop, so nobody is told to revoke it. With a space in place of the encoded slash, it is a secret.

## Expected behaviour

The check finds a random value in each of these forms, or a comment in the code says why a form is left out. A token or a URL password in front of a host with a dot is a secret, also after an encoded slash.

## Solution requirements

- Use `looksRandom` to judge the value, as the entries of #501 do.
- Confirm each form with a failing test first. Build each sample from parts, so that the check of the repo does not find it.
- Leave a form out when it cannot be told from common code, prose or a template. A false find of a secret stops each export with exit 4.
- Keep the kind and the text of each find of today, but for the form above that has the wrong kind. Keep the time limits of the tests.
- No file under `plugins/copilot/` changes, so this is not a release.

## Acceptance criteria

- [ ] Each form in the list has a test that finds it, or a comment with the reason why it is left out.
- [ ] Tests with common code, prose and a hash after a tag give no find.
- [ ] The comparison of the old and the new script on this repo and on `node_modules` shows no lost find and no false find.
- [ ] The test on repeated texts passes with a part for each new form.
- [ ] `npm test`, `npm run build` and `npm run check-version` pass.

**Scope change (2027-01-02):** the forms that the reviews of #542 found are added, because they are in the same patterns.


## Plan comparison

Codex and the Copilot CLI each made a plan from the text of this issue alone. Claude made a third one.

**All plans agree:** failing tests first, with samples built from parts; `looksRandom` judges each new value; a limit in each part of the patterns; the header entries of today stay in front; a colour code counts as a start; a token that an email address covers becomes a secret; compare the old and the new script; no release.

**Differences:**

- **Where the tag forms go.** The Copilot CLI changes the parts of the present pattern for key names. Codex adds matching for wrappers and for pairs of tags. Taken: two entries of their own in the last search, so that the finds of today stay as they are.
- **Which tags count.** The Copilot CLI takes a fixed list of tags that format text. Taken, because any other tag after the sign is a placeholder.
- **The header.** Codex names a simpler option: only a bare key and `ApiKey`. The Copilot CLI takes each scheme of one word. Taken: each scheme of one word, because the value has to look random.
- **After an escape.** The Copilot CLI changes the start of the header pattern itself. Codex uses the last search of #542. Taken: the last search, for the same reason as the tag forms.

**Refactor:** the last search of #542 (`findAfterEscape`) runs for each text and uses `ok`. Its only caller is `findSensitive`.

**Changed by the plan review:** all new forms go in the last search, because a new entry beside the present ones can change the text of a find of today. Fewer inline tags count, the header needs a `:` or `=`, and a value after an escape ends at the next written line break.

Plan review: 2 rounds, Codex needs-attention, Copilot CLI needs-attention; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2027-01-02T07:58:00Z, https://github.com/tmathura/copilot-plugin-cc/issues/543#issuecomment-8302248361

Plan review round 1 (2027-01-02): Codex needs-attention, 7 findings; Copilot CLI needs-attention, 10 findings

fixed: Codex: a new tag entry can change the text and the hash of a find of an entry with ok

rejected: Codex: a UUID after authorization or in a tag with an attribute is a false find: by design: a key can have that form, and a UUID after a key name is a find today

fixed: Codex: a file name with a hash after a key name and an escape is a false find

fixed: Codex: the last search never calls ok, so the check of a Basic login is lost there

fixed: Codex: the example with a key name after an escape is mostly found today, so a test has to show what is missed

fixed: Codex: the change from an email address to a secret is wider than the issue, and the URL password has no export test

fixed: Codex: the written forms of a colour code and three commands of the acceptance criteria do not match the issue

fixed: Copilot CLI: the last search never calls ok and does not use the group that ok gives

fixed: Copilot CLI: a new find over a find of an entry with ok changes its text and its hash

fixed: Copilot CLI: a token fully inside an email address gives no part, so the change of the kind needs its own rule

fixed: Copilot CLI: a value after a key name and an escape does not end at the next written line break

fixed: Copilot CLI: the header entry takes a comma, a bar or a tag as the sign

fixed: Copilot CLI: the characters of a header value are not named

fixed: Copilot CLI: the list of inline tags is longer than the issue needs

fixed: Copilot CLI: the written forms of a colour code are not asked for

fixed: Copilot CLI: the check whether a text has an escape does not see a colour code, and the code needs a limit

fixed: Copilot CLI: tests are missing for prose, a long value, an ordinary email address and the cleaned text after an escape

***

**Comment** by `tmathura`, 2027-01-02T08:46:12Z, https://github.com/tmathura/copilot-plugin-cc/issues/543#issuecomment-8303033551

Plan review round 2 (2027-01-02): Codex needs-attention, 5 findings; Copilot CLI needs-attention, 7 findings

fixed: Codex: a new tag form can change a find of the search after an escape

fixed: Codex: the header entry takes the name of a call in code as a value

rejected: Codex: the change from an email address to a secret also covers the other escapes: by design: the issue expects a secret for each token in front of a host with a dot, also after an encoded slash

fixed: Codex: no test has a Basic value after an escape that is no login

fixed: Codex: the cause names the gaps in the tag pattern too broadly

fixed: Copilot CLI: a new form over a value that is found already leaves the tag as a find

rejected: Copilot CLI: a value that an entry of today lets pass must stay no find (part of the finding above): by design: the new forms judge it with looksRandom, as the entries with ok do today

fixed: Copilot CLI: the change from an email address to a secret covers two kinds, but the cause is the same for each known token

fixed: Copilot CLI: templates, placeholders and the header of AWS have no named tests

fixed: Copilot CLI: tests are missing for quoted values, prose after a colour code, more forms of a colour code and a line with many of them

fixed: Copilot CLI: the plan does not say which rule ends a value after a key name and an escape

fixed: Copilot CLI: the entry for inline tags has to use the parts of the present pattern

loop ended: no finding changed a requirement or a contract
