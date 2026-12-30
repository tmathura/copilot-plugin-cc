---
kind: "issue"
number: 177
title: "Read only the changed items in a history export"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-09T09:47:16Z"
updated_at: "2026-12-30T17:10:20Z"
closed_at: "2026-12-30T17:10:20Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/177"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,53]
---

# Issue #177: Read only the changed items in a history export

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-09T09:47:16Z, https://github.com/tmathura/copilot-plugin-cc/issues/177

## Problem

#162 ports the history export from tmathura/claude-runway (`scripts/history.mjs`). Each export reads all of GitHub again. The issue and PR lists come in pages of 100, which is cheap, but each PR also costs about two more calls: one for its reviews and one for its review threads. Today that is about 200 calls and a minute or two for one export. At about 1,000 PRs it is over 2,000 calls, about 20 minutes, and close to half of GitHub's limit of 5,000 calls an hour. An export runs after each ticket, so the cost grows with every merged PR.

## Expected behaviour

A normal export reads the full issue and PR lists, and reads the reviews, review threads and comments only of the items that changed since their raw copy was written. Its cost then grows with the number of changed items, not with the size of the repo.

## Solution requirements

- Keep reading the full issue, PR and release lists, so an item that GitHub no longer has is still marked `gone`.
- Store GitHub's `updated_at` of each item in the top block of its raw copy. Read the reviews, review threads and comments of an item only when its `updated_at` is newer than the stored one, or when it has no raw copy. Keep every other raw copy as it is.
- Take `version_set` of a merged PR from its raw copy when one exists, so the git lookups run once for each PR.
- Add an option `--full` that reads everything, as today. It covers a change that does not move `updated_at` (GitHub may not count an edited review comment as an update). Say in `docs/development.md` ("History") when to run it.
- The output of a normal export and of `--full` must be the same when GitHub did not change.
- Keep the rules of #162 on sensitive text: every text that is read is scanned, a kept copy is checked again at each export, and a public secret stops the export.
- Do not change the record's layout or fields.

## Acceptance criteria

- [ ] A test with a fake `gh` shows that an export with no change on GitHub reads no reviews and no review threads, and changes no file.
- [ ] A test shows that a new comment on one PR makes the export read that PR only, and update only its raw copy and the pages built from it.
- [ ] A test shows that `--full` reads every item, and gives the same files as a normal export when GitHub did not change.
- [ ] A test shows that an item that GitHub no longer has is still marked `gone`.
- [ ] `docs/development.md` ("History") says what a normal export reads, and when to run `--full`.
- [ ] `npm run build`, `npm test`, `npm run check-version` and `claude plugin validate .` pass.

Depends on #162


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: read the lists in full, read the details only of the items that changed, use the raw copy for the rest, and add `--full`.
- Difference: with `--export-base` the plan still reads all of GitHub. This is the proof before the merge, and a copy that was changed by hand must be found (plan review, Codex).
- Taken from the plan review: the one read of all comments goes away (Codex); a release run entry of an item that did not change stays live (both); a PR that is merged after its copy gets its version (Codex); an item that is back after `gone` is read (Codex); list texts and kept copies are scanned each time (both); a new private term makes the item read again (Codex).
- A named limit: export PRs have no raw copy, so their details are read each time.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract

Changed after planning, from an early review (`code-review`):

- `--export-base` keeps a copy that differs from GitHub only by an older `updated_at`: each commit or PR that names an issue moves that time, so the proof before the merge would never end clean.
- A full read keeps the one call that lists all comments of the repo, because it is cheaper than one call for each item.
