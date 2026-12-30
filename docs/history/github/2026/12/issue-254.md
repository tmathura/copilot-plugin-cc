---
kind: "issue"
number: 254
title: "Start the CodeQL scan of a PR when GitHub does not start it"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-23T20:39:27Z"
updated_at: "2026-12-28T12:52:35Z"
closed_at: "2026-12-28T12:52:35Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/254"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,44]
---

# Issue #254: Start the CodeQL scan of a PR when GitHub does not start it

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-23T20:39:27Z, https://github.com/tmathura/copilot-plugin-cc/issues/254

## Problem

A merge needs a CodeQL result on the PR head (`.claude/skills/workflow-common/REFERENCE.md:51`, `:53`). Sometimes GitHub does not start the default-setup scan for a head. The PR then stays `BLOCKED`, and no rule says how to see this or what to do.

claude-runway met this and tracks it in tmathura/claude-runway#58. In this repo it is a risk, not yet a seen failure.

## Expected behaviour

- The readiness step sees that the PR head has no CodeQL run after a set time.
- It starts the scan (for example by pushing an empty commit, or by the API if one exists), and says so in the PR.
- The review loops do not run a new round for a head that only adds an empty commit.
- Under `workflow-auto`, a scan that still does not start is a "PR is not ready" case.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- First find the right way to start the scan, and write it in the PR.
- Change `PR-REVIEW-LOOP.md` or "Repo" in `REFERENCE.md`, the review range rule in `REVIEW-LOOP.md` for an empty commit, and the "Step 9, the PR is not ready" row in `workflow-auto`.

## Acceptance criteria

- [ ] The workflow says how to see a missing CodeQL run and how to start it.
- [ ] An empty commit made to start the scan gets no review round.
- [ ] `workflow-auto` has a row for a scan that does not start.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: when the head of a PR has no CodeQL scan after a fixed time, start it once, and wait inside a limit. A commit that changes nothing starts no new review round.
- Difference: Codex and Copilot push an empty commit. The plan first tries on a real PR if closing and opening the PR starts the scan, because that adds no commit. The empty commit is the second way, with their check that nothing changed.
- Taken from the plan review: a rerun of an older run does not count (Codex); a line in the PR stops a second start (Copilot); each commit after the last round is checked, not only the last one (Copilot); an export makes no empty commit (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
