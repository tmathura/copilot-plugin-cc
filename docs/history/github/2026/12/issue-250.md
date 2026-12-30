---
kind: "issue"
number: 250
title: "Use the singular for a count of one in the history pages and the export message"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-23T20:39:15Z"
updated_at: "2026-12-30T22:42:27Z"
closed_at: "2026-12-30T07:34:02Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/250"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
---

# Issue #250: Use the singular for a count of one in the history pages and the export message

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:15Z, https://github.com/tmathura/copilot-plugin-cc/issues/250

## Problem

`scripts/history.mjs` writes plurals for every count:

- the index line (`scripts/history.mjs:1867`): the built `docs/history/README.md:13` shows "1 release runs"; also "merged changes" and "raw copies";
- the export message (`scripts/history.mjs:2674`) always says "new sensitive finds".

claude-runway fixed both in tmathura/claude-runway#35 (PR tmathura/claude-runway#38) and tmathura/claude-runway#39 (PR tmathura/claude-runway#44).

## Expected behaviour

A count of one uses the singular ("1 release run", "1 merged change", "1 raw copy", "1 new sensitive find"). Other counts keep the plural.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- One small helper in `scripts/history.mjs`, used in both places.
- Tests in `tests/history.test.mjs` for 0, 1 and 2.
- The next export rebuilds the pages; do not edit built pages by hand.

## Acceptance criteria

- [x] The index line and the export message use the singular for one.
- [x] Tests cover 0, 1 and 2.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one small function gives the singular for 1 and the plural for each other number. It is used in the index and in the message of the export.
- Difference: Copilot and Codex leave the built pages to the next export. The plan builds them in this PR, because `npm test` fails while a built page is behind.
- Two present tests ask for "1 merged changes" and "1 new sensitive finds". They change, as the issue asks.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied, but the one that no page may be built in this PR (Copilot, see above).

loop ended: no finding changed a requirement or a contract
