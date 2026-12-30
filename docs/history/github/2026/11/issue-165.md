---
kind: "issue"
number: 165
title: "Add badges and a note on AI use to the README"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-11-15T20:07:45Z"
updated_at: "2026-12-30T22:40:19Z"
closed_at: "2026-12-30T02:52:12Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/165"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,63]
---

# Issue #165: Add badges and a note on AI use to the README

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-15T20:07:45Z, https://github.com/tmathura/copilot-plugin-cc/issues/165

## Problem

`README.md` does not say that the code is written with AI help. The commits carry `Co-Authored-By: Claude` lines, and the ticket workflow (`.claude/skills/workflow-manual/SKILL.md`) has Claude Code write each change, Codex and Copilot review it, and the owner approve the plan and each merge. A reader of the README cannot see this, or how the work is checked.

The README also has no badges. A reader must open other pages to see whether CI passes on `main`, what the latest release is, which licence applies and which Node.js version is needed.

For comparison, https://github.com/coaxk/subarr puts a badge row under its intro, and then one quoted line: "Built with AI assistance from Claude. Code is open, every PR is human-reviewed. ..."

## Expected behaviour

Below the two intro paragraphs of `README.md`, and above `## What you get`:

1. A badge row with these badges, in this order:
   - CI: the status of `.github/workflows/pull-request-ci.yml` on `main`, linked to that workflow's runs.
   - Release: the latest GitHub release, linked to the releases page.
   - License: Apache-2.0, linked to `LICENSE`.
   - Node: the `engines.node` value from `package.json`, linked to `#requirements`.
2. One quoted note (`> ...`) on AI use. It says:
   - the code is written with Claude Code;
   - Codex and Copilot review each change;
   - the owner approves the plan and each merge;
   - CI runs the tests on Ubuntu, macOS and Windows;
   - it links to `docs/development.md` for the workflow.

## Solution requirements

- Change `README.md` only.
- Each badge reads its value live (GitHub Actions badge, shields.io `github/v/release`, `github/license`, and a dynamic JSON badge on `package.json` for Node). No value that needs an edit at a release or a version bump.
- No badge for a number that goes out of date by hand, such as a test count or the minimum Copilot CLI version.
- No badge for a service the repo does not use (coverage, npm, downloads, security scanners).
- The note states only what the repo does today. It makes no claim about telemetry or security scans.
- The note follows `docs/conventions.md` for wording, and is three sentences at most.
- No new section heading. The README layout stays close to upstream.

## Acceptance criteria

- [x] The README shows four badges (CI, release, license, Node) between the intro and `## What you get`.
- [x] Each badge renders on github.com and its link opens the right page.
- [x] The CI badge shows the status of the `main` branch.
- [x] The Node badge shows `>=22` and reads it from `package.json`.
- [x] One quoted note on AI use follows the badges and links to `docs/development.md`.
- [x] Each statement in the note matches `docs/development.md` and the workflow skills.
- [x] `npm test` and `claude plugin validate .` pass.

Scope, 2026-12-30: the note leaves out what is not true today. The macOS CI job is paused, so the note names Ubuntu and Windows only. The owner approves a plan only when a ticket starts without an issue, so the note does not name the plan. The owner approves each merge, or starts a run that merges by the project's rules, and the note says so.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: `README.md` only, four badges with live values, and one short note.
- Difference to the issue: the note says less, because it must be true. The macOS CI job is paused, and the owner can start a run that merges by the rules of the project.
- Taken from the plan review: the note names the approval of the plan too (both); it says "as a rule" for the reviewers (Codex); it is one quoted block (Codex); the images and the link targets are looked at in GitHub's preview (Codex); all four commands run (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
