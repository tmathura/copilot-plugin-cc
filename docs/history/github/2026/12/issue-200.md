---
kind: "issue"
number: 200
title: "Print short test output in the ticket workflow"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:38Z"
updated_at: "2026-12-30T22:41:29Z"
closed_at: "2026-12-22T20:57:03Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/200"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,61]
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

- [x] A passing run in the workflow prints less than 1 KB.
- [x] A test made to fail shows its name, its assertion message and its location in the short output.
- [x] CI output does not change.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

Blind plans: Codex gave one. Copilot gave none: both calls stopped when it started the tool `rg`,
which a read-only run does not allow (#215).

- **Agreed:** change the Test row of "Commands" in `REFERENCE.md` to
  `node --test --test-reporter=dot tests/*.test.mjs`, keep `npm run check-version`, and leave
  `npm test` and CI as they are. No plugin file changes, so there is no release.
- **Different, the summary:** a passing `dot` run prints no totals. Codex would add a reporter file
  and a `test:short` script for a one-line summary. Claude keeps the plain command, which this issue
  names: the exit code says pass or fail, and a failing run ends with the list "Failed tests:".
- **Different, `docs/development.md` step 5:** Codex would replace the command there with a pointer
  to the table. Claude keeps `npm test` for a person and adds one sentence with the pointer.
- **Added by Claude:** in Node before 22.2, `dot` prints only `X` for a failure, with no details
  (read in Node's source). The Test row says to run `npm test` in that case.

Plan review (Codex and Copilot, 1 round). Both raised the same two findings, and both were rejected:

- The passing run prints no summary: rejected, because this issue names this exact command and
  measured its output. The exit code and the "Failed tests:" list give the result.
- The failure on Node 22.0 and 22.1 is not checked: rejected, because the exit code does not depend
  on the reporter, and the Test row points to `npm test`, which does not change.

loop ended: no finding changed a requirement or a contract
