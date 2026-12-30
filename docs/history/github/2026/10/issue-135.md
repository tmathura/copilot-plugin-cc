---
kind: "issue"
number: 135
title: "Reject empty header values in the spec review page builder"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-21T20:26:25Z"
updated_at: "2026-12-30T04:11:20Z"
closed_at: "2026-12-30T04:11:20Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/135"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,40]
---

# Issue #135: Reject empty header values in the spec review page builder

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T20:26:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/135

## Problem

`.claude/skills/spec-review-page/build.py` takes `--ticket`, `--title`, `--snapshot` and `--date` as plain required strings (lines 214-217). A value that is empty or only white space is accepted and written as given. `--snapshot ' '` lands in the page's `spec-review-snapshot` meta as spaces, the hint "previous page snapshot: ..." prints the spaces, and the next build's "What moved" diff starts from a hash that does not exist.

A copy of this builder in another of the owner's repos got this fix in its review rounds there (2026-10-21), so the two copies differ. Found while comparing them.

## Expected behaviour

Each of the four header values is stripped, and an empty result fails the build with argparse's usual error that names the option.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add one argparse `type` function that strips the value and raises `argparse.ArgumentTypeError` when nothing is left. Use it for the four options.
- Add a test in `tests/spec-review-page.test.mjs` for `--snapshot ' '` and for `--title ''`.
- Keep the template byte-identical; only the builder changes.

## Acceptance criteria

- [ ] `--snapshot ' '` fails with an error that names `--snapshot`, and no page is written.
- [ ] A value with outer spaces is written trimmed.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one argparse type function strips the four values and refuses an empty one.
- Taken from the plan review: a present test builds its old page with an empty snapshot, so it now empties the snapshot in a good page (Codex, Copilot); a test with no page there before (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
