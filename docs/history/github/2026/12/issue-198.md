---
kind: "issue"
number: 198
title: "Run implementation, tests and finding checks in subagents that name their model"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:32Z"
updated_at: "2026-12-30T22:41:24Z"
closed_at: "2026-12-23T14:15:52Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/198"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,63]
---

# Issue #198: Run implementation, tests and finding checks in subagents that name their model

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:32Z, https://github.com/tmathura/copilot-plugin-cc/issues/198

## Problem

The ticket workflow does all heavy work in the main session, on its most costly model.

- `workflow-manual` Step 4 implements in the main session (`.claude/skills/workflow-manual/SKILL.md:144-163`). Step 5 runs the tests there too (`:165-179`).
- Step 7 checks every review finding there (`.claude/skills/workflow-common/REFERENCE.md:200-222`), in every round of every loop.
- `npm test` alone prints 541 lines (about 50 KB) on each run (measured 2026-12-19). That text stays in the main context for the rest of the run, and Step 5 runs again in every review round.
- Only the spec review page step uses a subagent that names its model (`REFERENCE.md:241-243`).

Another repo with a similar workflow moved implementation, builds, tests, the check skills and the first check of each finding into subagents whose Agent call names the model (2026-12-11).

## Expected behaviour

- The main session keeps the verdicts, the gates, the scope decisions and the round record.
- Other work runs in a subagent: implementation, with the tests of that task; the install, build, test, version check and plugin validation; `speckit-analyze` and `/speckit-bug-test`; the first check of a round's findings.
- Each Agent call names its model.
- A subagent never asks the owner, never decides a gate, and never starts a subagent. When its skill needs one of these, it stops and returns the question with the state of the tree.
- The main session checks the report (exit code, last line, cited evidence) before it uses it.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add a "Subagents" section to `.claude/skills/workflow-common/REFERENCE.md`:
  - **Implementation:** `speckit-implement` tasks, `/speckit-bug-fix`, plan-mode edits, and a review round's fix to code (a script included). `model: opus`. A round's fixes to spec, doc and rule text stay in the main session.
  - **Checks that judge the work:** `speckit-analyze`. `model: opus`.
  - **Commands and test runs:** the "Commands" rows (install, build, test, `check-version`, `claude plugin validate .`) and `/speckit-bug-test`. `model: sonnet`.
  - **First check of findings:** one `model: sonnet` call per round, for all the round's findings. It returns file, line and the text found. A check that needs one grep or one file read stays in the main session. The main session decides every verdict.
  - **Page step:** `model: sonnet`, as today.
- Point to that section from `workflow-manual` Steps 4, 5, 7 and 8b, and from "Checking review findings".
- Say that `workflow-auto` answers a returned question as its table says.
- Add one sentence to the root `CLAUDE.md`.
- Must not change: every reviewer still runs on every change, docs-only changes included; the main session writes the round record; `speckit-analyze` still runs every round.
- Check that rule 3 of the after-compaction hook in `.claude/settings.json` still holds (a check counts as run only when its output was seen). Update `tests/shared-settings.test.mjs` if the hook text changes.

## Acceptance criteria

- [x] Every Agent call in `.claude/skills/workflow-*` names its model.
- [x] Steps 4, 5 and 7 of `workflow-manual` run their implementation, tests and first finding checks in subagents.
- [x] A subagent that meets a question or a failing test returns it to the main session and changes nothing more.
- [x] The root `CLAUDE.md` and `REFERENCE.md` state the same rule.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Planned blind: Codex. Copilot's plan is missing: both calls stopped on its `rg` search tool (#215).
- Agree: Claude plan mode, one shared "Subagents" section in `REFERENCE.md`, short pointers in the steps, the models that the issue names, one batch check of findings, not a release.
- Differ: Codex would leave rule 3 of the after-compaction hook as it is. Claude changes it, because "you ran it" does not say what holds for a check that a subagent ran.
- Taken from Codex: the pointers in "Commands" and "Spec Kit", so that indirect callers (the export, a merge of `main`) follow the rule too; the stop at the first failed test; the `/speckit-analyze` call written out in the review round.
- Plan review (Codex and Copilot): 1 round, 12 findings, 11 applied: `/speckit-analyze` in each review round (both), the rules of the caller win over the shared section, `/speckit-bug-test` still writes a failed result to `test.md`, the report is checked for every command and for the staged files, a way to recover a lost report (both), findings are filtered before the batch call, the code fixes of the PR review loop go to a subagent, a subagent stops on a scope decision, and no test of the model table, because it would prove little. Rejected: Codex: the plan changes more than 3 hand-written files: `workflow-auto` runs this ticket, and its table waives that limit.

loop ended: no finding changed a requirement or a contract
