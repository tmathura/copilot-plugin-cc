---
kind: "issue"
number: 543
title: "Find a secret in more tag and header forms"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2027-01-02T03:37:04Z"
updated_at: "2027-01-02T03:37:05Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/543"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,43]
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

## Expected behaviour

The check finds a random value in each of these forms, or a comment in the code says why a form is left out.

## Solution requirements

- Use `looksRandom` to judge the value, as the entries of #501 do.
- Confirm each form with a failing test first. Build each sample from parts, so that the check of the repo does not find it.
- Leave a form out when it cannot be told from common code, prose or a template. A false find of a secret stops each export with exit 4.
- Keep the kind and the text of each find of today, and the time limits of the tests.
- No file under `plugins/copilot/` changes, so this is not a release.

## Acceptance criteria

- [ ] Each form in the list has a test that finds it, or a comment with the reason why it is left out.
- [ ] Tests with common code, prose and a hash after a tag give no find.
- [ ] The comparison of the old and the new script on this repo and on `node_modules` shows no lost find and no false find.
- [ ] The test on repeated texts passes with a part for each new form.
- [ ] `npm test`, `npm run build` and `npm run check-version` pass.
