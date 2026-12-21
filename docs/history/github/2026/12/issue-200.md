---
kind: "issue"
number: 200
title: "Print short test output in the ticket workflow"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:38Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/200"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,35]
---

# Issue #200: Print short test output in the ticket workflow

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:38Z, https://github.com/tmathura/copilot-plugin-cc/issues/200

## Problem

- The workflow runs `npm test` in Step 5 and in every review round (`.claude/skills/workflow-common/REFERENCE.md:124`).
- Node's default reporter prints one line per test. A passing run is 541 lines and 49,582 bytes, and all of it goes into the session's context.
- With `--test-reporter=dot`, the same run prints 27 lines and 556 bytes (measured 2026-12-19).

Another repo with a similar workflow cut the build and test output that its workflow reads (2026-10-30).

## Expected behaviour

- The workflow's test command prints only progress, the failures and the summary.
- A failing test still shows its name, its assertion text, and its file and line.
- CI and a person who runs `npm test` by hand keep the full output.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change the Test row of "Commands" in `.claude/skills/workflow-common/REFERENCE.md`: `node --test --test-reporter=dot tests/*.test.mjs`, or a new `package.json` script that runs it.
- If `docs/development.md` names the command for the workflow, update it too.

## Acceptance criteria

- [ ] A passing run in the workflow prints less than 1 KB.
- [ ] A test made to fail shows its name, its assertion message and its location in the short output.
- [ ] CI output does not change.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
