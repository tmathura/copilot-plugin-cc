---
kind: "issue"
number: 17
title: "Keep equals signs in long option values"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-10-08T19:34:34Z"
updated_at: "2026-10-13T19:50:48Z"
closed_at: "2026-10-12T18:03:07Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/17"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,28]
---

# Issue #17: Keep equals signs in long option values

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T19:34:34Z, https://github.com/tmathura/copilot-plugin-cc/issues/17

## Problem
`parseArgs` in `plugins/copilot/scripts/lib/args.mjs` splits a long option with `token.slice(2).split("=", 2)`. JavaScript's `split` with a limit drops everything after the second piece, so `--option=a=b` gives the value `a` instead of `a=b`. A value that contains `=` is cut short without any error, for example `--base=refs/x=y` or a `--model` or focus value with `=` in it.

This bug comes from upstream codex-plugin-cc (commit `db52e28`). #7 copied `args.mjs` unchanged under T021. The Copilot review of PR #15 (round 7) found it and left it for its own ticket.

## Expected behaviour
`parseArgs(["--option=a=b"], { valueOptions: ["option"] })` gives `option: "a=b"`. A boolean option written as `--flag=false` still works as it does now.

## Solution requirements
- Split a long option at the first `=` only, and keep the rest of the text as the value.
- Change nothing else in `parseArgs` or `splitRawArgumentString`.
- `args.mjs` is no longer an unchanged copy: add the change notice at the top of the file, and add the change to the README section "Differences from the Codex plugin" with the reason (correctness).

## Acceptance criteria
- [ ] A test shows that `--option=a=b` gives `a=b`, and that `--option=` gives an empty string.
- [ ] Existing argument behaviour (`--flag`, `--flag=false`, `--option value`, `-x value`, `--`) is unchanged and tested.
- [ ] `npm test` and `claude plugin validate .` pass.

Bug notes: .specify/bugs/017-keep-equals-option-values/
