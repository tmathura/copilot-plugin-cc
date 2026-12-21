---
kind: "issue"
number: 201
title: "State each spec fact in one file and keep runbook steps out of the spec"
state: "open"
state_reason: null
labels: ["documentation"]
author: "tmathura"
created_at: "2026-12-18T23:41:42Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/201"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,40]
---

# Issue #201: State each spec fact in one file and keep runbook steps out of the spec

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:42Z, https://github.com/tmathura/copilot-plugin-cc/issues/201

## Problem

- When a decision changes, the rules say to copy it into up to seven files of the spec folder: `.specify/memory/constitution.md:156-160`, and `docs/development.md` "Keeping the spec current" step 2 (`:242-245`).
- Each copy can go stale, and reviews then find the stale copies one at a time. The constitution says so itself (`constitution.md:166-167`).
- `docs/conventions.md:63` ("Each fact lives in one file") covers the docs only.
- No rule keeps operating steps (operator steps, commands) out of a spec. `docs/operations.md` is the place for them.

Another repo with a similar workflow added a "state each fact once" rule and a "no runbook detail in a spec" rule, each checked as a warning (2026-12-11).

## Expected behaviour

- Each fact (a number, a rule, a contract shape, a decision) is stated in one spec file. The other files link to it or cite its id.
- The dated record of a changed decision (the `research.md` entry and the "Clarifications" entry in `spec.md`) is the record, not a copy.
- A copy that a `speckit-*` skill needs is allowed, for example the field limits that `speckit-tasks` quotes into a task.
- The sweep replaces a restated copy of a changed fact with a reference.
- A spec states the behaviour a feature needs. A task writes the operating steps to `docs/operations.md` during implementation.
- The docs check in `workflow-manual` Step 7 reports a restated fact or runbook detail as a finding.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change "Implementation-to-Spec Consistency" in `.specify/memory/constitution.md`. Raise its version as its Governance section says. If #202 lands in the same period, raise the version once.
- Change `docs/development.md` "Keeping the spec current" and the Docs bullets of `docs/conventions.md`.
- Merged spec folders are history: do not edit them.

## Acceptance criteria

- [ ] The constitution, `docs/development.md` and `docs/conventions.md` state the same rule.
- [ ] The sweep steps say to replace a restatement with a reference, and to keep the dated record.
- [ ] Runbook detail is named, and its place is `docs/operations.md`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
