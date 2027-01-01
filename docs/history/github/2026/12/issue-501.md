---
kind: "issue"
number: 501
title: "Find more forms of secrets in the sensitive-text check, and make it fast on repeated texts"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-31T21:49:39Z"
updated_at: "2026-12-31T22:01:27Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/501"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,49]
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

- [ ] The tests for the cookie rules pass unchanged.
- [ ] Each form in the list has a test that finds it, or a comment with the reason why it is left out.
- [ ] Tests with common code, prose, paths and templates give no find.
- [ ] A test checks repeated texts of 65,536 characters against a time limit.
- [ ] The comparison of the old and the new script shows no lost find.
- [ ] `npm run history -- check` and a trial export in a throwaway clone give no false find.
- [ ] `npm test`, `npm run build` and `npm run check-version` pass.
