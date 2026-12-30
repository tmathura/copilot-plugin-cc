---
kind: "issue"
number: 128
title: "Keep each fact in one doc and shorten the README differences section"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-21T09:13:39Z"
updated_at: "2026-12-27T09:41:16Z"
closed_at: "2026-12-27T09:41:16Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/128"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,49]
---

# Issue #128: Keep each fact in one doc and shorten the README differences section

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:39Z, https://github.com/tmathura/copilot-plugin-cc/issues/128

## Problem

`docs/conventions.md:63` says "Each fact lives in one file." The documentation review on 2026-10-21 found the same facts stated in several files:

- The supported Copilot CLI version 1.0.93: `README.md:24`, `README.md:340`, `docs/configuration.md:8`.
- The 14-minute gate limit: `README.md:431`, `docs/architecture.md:157`, `docs/operations.md:28`.
- The 5-second stop wait: `README.md:333`, `docs/architecture.md:76`, `docs/operations.md:52`.
- `COPILOT_COMPANION_PLUGIN_DATA`: `README.md:460-463`, `docs/configuration.md:85-89`, `docs/architecture.md:48`.
- The permission profiles: `README.md:227-230` restates `docs/configuration.md:67-70`.
- The README section "Differences from the Codex plugin" (`README.md:254-465`, 211 lines) restates most of `docs/architecture.md` and `docs/operations.md`. Some facts live only there: the Windows lock retry of up to 2 seconds (`README.md:425`, code `state.mjs:26`) and the SessionEnd 5-second budget (`README.md:451`).

A user has to read 211 lines to find one behaviour, and a change to a value must be made in up to three places.

## Expected behaviour

Each fact lives in one file, and the other files link to it. The README differences section is a short table: one row per difference with its reason and a link into `docs/` for the detail, as the constitution asks (Principle I: each change listed with its reason).

## Solution requirements

- Planning: Claude plan mode. Docs only, so this is not a release. Type label `documentation`.
- Choose the home of each fact: user-set values in `docs/configuration.md`, job behaviour in `docs/operations.md`, code behaviour in `docs/architecture.md`. Move the facts that live only in the README into `docs/`.
- Rewrite the README differences section as a table: difference, reason (Copilot cannot, security, correctness, platform), link. Keep every difference; the list is complete today against `CHANGELOG.md` 1.0.1 to 1.0.17.
- Keep the plain language rules of `docs/conventions.md`.

## Acceptance criteria

- [ ] Each of the five facts above is stated in one file, and the others link to it.
- [ ] The README differences section is a table with one row per difference, each with a reason and a link, and no difference is lost.
- [ ] A reader can find the inline-diff limits, the stop waits and the state folder rules in `docs/` without the README.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: a list of all differences first, then a table with a reason and a link, and one home for each fact.
- Difference: both blind plans put the lowest Copilot version in `docs/configuration.md`. The plan keeps it in the README "Requirements", because a user needs it before the install.
- Taken from the plan review: the version has one home, not two (both); the waits are separate facts, each with its name (both); one line for each behaviour, not for each bullet (Codex); the four commands run (both); moved text is made short (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
