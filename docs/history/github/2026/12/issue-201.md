---
kind: "issue"
number: 201
title: "State each spec fact in one file and keep runbook steps out of the spec"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-12-18T23:41:42Z"
updated_at: "2026-12-30T22:41:31Z"
closed_at: "2026-12-23T19:38:15Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/201"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,54]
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

- [x] The constitution, `docs/development.md` and `docs/conventions.md` state the same rule.
- [x] The sweep steps say to replace a restatement with a reference, and to keep the dated record.
- [x] Runbook detail is named, and its place is `docs/operations.md`.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- **Agree:** Claude, Codex and Copilot change the same four files: the constitution, `docs/development.md`, `docs/conventions.md` and `workflow-manual/SKILL.md` Step 7. The constitution holds the rule and the others link to it. No plugin file and no merged spec folder changes, so this is no release.
- **Differ, constitution version:** Codex proposed 4.0.0, because a "copy it" rule becomes a "link to it" rule. Claude and Copilot proposed 3.3.0. Taken: 3.3.0. The aim of the section (one consistent spec folder) stays, and no principle is removed or changes meaning.
- **Differ, `quickstart.md`:** only Claude's plan names it. `speckit-plan` writes test commands there on purpose, so they are allowed as text that a `speckit-*` skill needs.
- **Taken from Codex:** a trial of the new docs check on a sample spec change: it must report a restated fact and an operating step, and accept a reference, a dated record and a quoted field limit.
- **Taken from Copilot:** the finding names where the fact or the step belongs.
- **Simpler option, not taken:** no edit of `workflow-manual`, because the docs check reads the conventions already. The issue asks that this check reports the two cases, so Step 7 names them.
- Copilot's first run stopped, because it started a tool that a read-only run does not allow (#215). The second run gave the plan. Its prompt had one more line, which named the allowed tools.
- **Plan review:** 2 rounds, last result Codex `needs-attention`, Copilot `needs-attention`. Applied: the sweep also searches `research.md`; the check compares the changed text with the whole spec folder; the setup and test commands in `quickstart.md` are allowed; the generated `review.html` does not count; the check leaves out what the constitution allows; the trial has expected results. Rejected: split the ticket, because it changes four files (Codex, Copilot): `workflow-auto` goes on past the 3-file limit. Rejected: compare unchanged files with each other too (Copilot): the whole folder of a feature is new on its branch, so the first round reads all of it.

loop ended: no finding changed a requirement or a contract
