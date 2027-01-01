---
kind: "issue"
number: 499
title: "Cut the workflow rules down to how we want things built"
state: "closed"
state_reason: "not_planned"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-31T20:07:55Z"
updated_at: "2026-12-31T21:29:30Z"
closed_at: "2026-12-31T21:29:30Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/499"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #499: Cut the workflow rules down to how we want things built

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T20:07:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/499

## Problem

The workflow rules (the `workflow-*` skills and `docs/development.md`) grew from about 24,000 words on 2026-12-20 to about 62,000 on 2026-12-31. A session reads a large part of them each time. Of 301 merges to `main`, 117 are history exports, 87 change workflow rules, and 71 change the plugin.

Most of the text covers cases that might happen. Many of them never did, and some have no benefit, such as the one-week wait before a finished Dependabot PR is closed. #199 removed rules for rare cases on 2026-12-23, and the rules grew faster after it.

## Expected behaviour

The rules say how we want things to be built, in a short text. There is no rule for a case that has not happened. An issue is handled when it comes.

## Solution requirements

- Rewrite the workflow skills and `docs/development.md` to the normal path and the principles behind it. Remove the recovery procedures, the special cases and the second copies.
- Keep: no direct or forced push to `main`; the checks for secrets and private details; tests and CI before a merge; the plugin test before a release; a plan before a plugin change; the reviews; a question to the owner when a requirement is unclear.
- A Dependabot PR is merged itself when CI passes. The owner decides on a new major version.
- One history export for each run, not for each ticket.
- Remove scripts and tests that only serve a removed rule.
- Add no new check or test that guards the size of the rules.
- Change nothing under `plugins/copilot/`. This is not a release.
- The review of this ticket is one round, so that it does not grow new rules.

## Acceptance criteria

- [ ] The workflow skills and `docs/development.md` hold less than half of the words that they had.
- [ ] Each item under "Keep" is still in the rules.
- [ ] The constitution agrees with the shorter workflow.
- [ ] The tests, the build, the version check and `claude plugin validate .` pass.

***

**Comment** by `tmathura`, 2026-12-31T21:29:29Z, https://github.com/tmathura/copilot-plugin-cc/issues/499#issuecomment-8265869956

Closed as not planned. The owner decided to keep the workflow rules as they are, so PR #500 is closed without a merge.
