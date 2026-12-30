---
kind: "issue"
number: 136
title: "Read the previous spec review page once when --out names the same file"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-21T20:26:29Z"
updated_at: "2026-12-30T04:56:38Z"
closed_at: "2026-12-30T04:56:38Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/136"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,40]
---

# Issue #136: Read the previous spec review page once when --out names the same file

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T20:26:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/136

## Problem

`.claude/skills/spec-review-page/build.py` reads the previous page twice: `previous_snapshot(out)` at line 242 for the overwrite check, then `previous_snapshot(page_path)` at line 250 for the hint and the delta check. When `--out` is omitted, `out` is `page_path`, so the same file is opened and parsed twice. When `--out` names the spec folder's own `review.html` by another spelling (relative path, `..`, 8.3 short name on Windows), the two reads are of the same file too. The builder already has `same_file` (line 139) but does not use it here.

Two reads of one file cost little, but they can disagree when the file changes between them, and the second read repeats an error the first already reported. A copy of this builder in another of the owner's repos reuses the first read when the two paths are the same file (2026-10-21). Found while comparing the copies.

## Expected behaviour

When `out` and the spec folder's `review.html` are the same file, the builder reads it once and uses that result for the overwrite check, the hint and the delta check.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- After the `is_link(out)` check, when `same_file(out, page_path)` or `--out` is omitted, set `prev` from `out_prev` and skip the second read. Keep the two reads when the paths differ (an `--out` preview).
- Keep the error texts as they are, so the existing tests still match.
- Add a test with `--out` set to the spec folder's `review.html` through a relative path.

## Acceptance criteria

- [ ] With `--out` omitted or equal to the spec folder's page, the page is read once (a stub or a count in the test proves it).
- [ ] An `--out` preview still compares with the spec folder's page, as the test "an --out preview compares with the spec folder's page" says.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: when the page to write is the page of the spec folder, the first read is used for both checks. A preview file still gets a second read.
- The plan review of Codex is applied. The error texts do not change.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`.

loop ended: no finding changed a requirement or a contract
