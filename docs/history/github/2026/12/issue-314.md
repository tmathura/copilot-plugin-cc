---
kind: "issue"
number: 314
title: "Read the release again when GitHub's list does not show it yet"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-26T06:05:28Z"
updated_at: "2026-12-30T22:43:03Z"
closed_at: "2026-12-30T12:29:25Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/314"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,41]
---

# Issue #314: Read the release again when GitHub's list does not show it yet

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-26T06:05:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/314

## Problem

After `gh release create`, the release run reads the release with a call that lists all releases ("Result" in `.claude/skills/workflow-common/RELEASE.md`). The release counts as published only when that call prints a line `false`. The rule runs a command once more only when it fails.

At v1.0.40 the create worked. The call ran right after it, worked too, and printed nothing. A second call shortly after it printed `false`, and the tag was on the merge commit. So GitHub's list can be a moment late. By the rule as it is written, a good release then waits for the owner, and `workflow-auto` stops the whole backlog run.

## Expected behaviour

A release that is published counts as published, also when GitHub's list shows it a few seconds late.

## Solution requirements

- Plan in Claude plan mode (it changes only the workflow rules).
- When the create ended with success and the call works but prints nothing, wait a short time and read again, with a fixed limit of tries. After the last try, the release waits for the owner, as now.
- A line `true`, a tag on another commit, or a call that fails twice keeps its present rule.
- The case in "Record" in `RELEASE-RECORD.md` where the call prints nothing before a create does not change: there it means that no release exists.

## Acceptance criteria

- [x] "Result" in `RELEASE.md` says what to do when the call after the create works and prints nothing, with the wait and the limit of tries.
- [x] The rule says that this holds only after a create that ended with success.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: one bullet in "Result" of `RELEASE.md` changes, only after a create that worked, with a fixed limit of reads, and `RELEASE-RECORD.md` stays as it is.
- Difference: the limit. Codex: 3 reads, 2 seconds apart. Copilot: 3 reads, 5 seconds apart. The plan takes 6 reads, 10 seconds apart, because a release that waits stops a whole backlog run, and a minute costs little.
- Taken from the plan review: a read that fails does not count as one of the six (both); the tag check comes after the last read (Codex); only a create whose end this run saw counts (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
