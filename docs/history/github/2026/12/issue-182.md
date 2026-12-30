---
kind: "issue"
number: 182
title: "Add a command that counts review rounds and findings per reviewer"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:40:35Z"
updated_at: "2026-12-29T23:06:58Z"
closed_at: "2026-12-29T23:06:58Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/182"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #182: Add a command that counts review rounds and findings per reviewer

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:40:35Z, https://github.com/tmathura/copilot-plugin-cc/issues/182

## Problem

Nothing shows how each reviewer does: Codex, Copilot CLI, `code-review`, the docs check, Copilot (GitHub) and CodeRabbit. This repo builds the Copilot CLI plugin, so how often its findings hold and how often it approves is direct feedback on the product. `.claude/skills/workflow-common/collect-rejected.mjs` lists only rejected lines.

Another repo with a similar workflow added a count command (2026-12-04).

## Expected behaviour

One command prints, per reviewer, for one ticket or all tickets: rounds reviewed, approvals, findings raised, fixed, rejected as wrong, rejected for another reason, not applied, and unknown.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- A Node script in `.claude/skills/workflow-common/` (Node is the only script tool in `REFERENCE.md` "Shell and paths").
- Usage: `node review-stats.mjs [<issue>] [--unknowns] [--ref <ref>]`.
- It reads git refs only, never the working tree: round commit bodies on `main` and on open branches, and `review-rounds.md` once #181 is in. It reads closing records and bot reviews from the PRs with `gh`.
- Rules: a skip is not a round reviewed; a loop exit alone is not an approval; a copy and its commit body count once; an older record that names no reviewer counts as `unknown`, never a guess.
- `--unknowns` lists, per ticket, what stayed unknown.
- Tests with a fixture repo and a fake `gh`.
- Depends on #180.
- **Past fixed findings.** Old round commits carry per-reviewer counts such as "Codex 2 findings". Before it marks a past finding as unknown, the command works out fixed findings as the count minus that reviewer's `rejected:`, `repeat:` and `not applied:` lines, and reads the PR body's Review rounds and the bot threads. Only what is still unknown after that is listed by `--unknowns`.

## Acceptance criteria

- [ ] The command prints the eight columns per reviewer for one issue and for all issues.
- [ ] Closing bot reviews from the PR are counted.
- [ ] Old records without names show as unknown, and `--unknowns` lists them.
- [ ] For old records, fixed findings are worked out from the counts and the not-fixed lines, before anything counts as unknown.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.



## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a Node script that reads git refs and the PRs with `gh`, prints counts for each reviewer, and puts everything that is not clear under unknown.
- Difference: the plan takes one source for each loop of a ticket, the first that exists. Codex and Copilot join several sources and remove the doubles. One source cannot count a finding twice.
- Taken from the plan review: the two reviewers with the old name `Copilot` are told apart by the loop (both); reviews, threads and PR comments fill the gaps of old PRs (both); an old rejection with no class counts as unknown (Codex); `--ref` reads only that ref (Codex); an entry with no reviewer goes to the row unknown (both).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
