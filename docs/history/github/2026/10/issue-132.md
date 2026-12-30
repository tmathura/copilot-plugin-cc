---
kind: "issue"
number: 132
title: "Say which scripts Principle V covers"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-21T09:13:50Z"
updated_at: "2026-12-30T02:01:53Z"
closed_at: "2026-12-30T02:01:52Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/132"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,39]
---

# Issue #132: Say which scripts Principle V covers

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:50Z, https://github.com/tmathura/copilot-plugin-cc/issues/132

## Problem

Constitution v3.1.0, Principle V: "Repo scripts and the workflow MUST use bash (Git Bash on Windows). They MUST NOT use PowerShell or fixed paths." The repo has `.claude/skills/spec-review-page/build.py` (Python) and `.claude/skills/workflow-common/poll-reviews.mjs` (Node). Neither is PowerShell, and both run the same on every OS, which is what the rule wants. But neither is bash, so the rule as written is broken twice, and a reviewer cannot tell whether a new Node or Python tool is allowed. Found by the documentation review on 2026-10-21.

## Expected behaviour

Principle V says what counts as a repo script and which runtimes are allowed: bash for shell scripts, Node for tooling (it is the runtime the plugin needs anyway), and Python only where a dependency needs it (the spec review page uses `uv`). PowerShell and fixed paths stay forbidden.

## Solution requirements

- Planning: Claude plan mode. The constitution is docs, so this is not a release. Type label `documentation`.
- Open a PR that amends Principle V with one or two sentences, and raise the constitution version: PATCH if the wording only makes the current practice explicit, MINOR if it adds an allowed runtime ("Governance").
- Check `docs/conventions.md` and `.claude/skills/workflow-common/REFERENCE.md` "Shell and paths" for the same rule and align them.

## Acceptance criteria

- [ ] Principle V names the allowed runtimes for repo scripts and tooling, and the two existing scripts comply.
- [ ] The constitution version and "Last Amended" date are raised.
- [ ] `docs/conventions.md` and `REFERENCE.md` do not disagree with it.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: bash for shell commands, Node for tools, Python only for a special need, no PowerShell and no fixed paths. The version goes to the next MINOR.
- Difference: Copilot repeats the rule in `docs/conventions.md`. The plan points to the constitution, so the rule stands once.
- Taken from the plan review (Codex): the text says that it is for repo tooling and not for the code of the plugin, which calls `powershell.exe` on Windows; it covers the commands of the workflow and of CI too; it is two sentences; no sync report.
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
