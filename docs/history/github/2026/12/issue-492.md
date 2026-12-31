---
kind: "issue"
number: 492
title: "Set the Node types to the oldest supported Node version"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-31T07:52:25Z"
updated_at: "2026-12-31T10:43:24Z"
closed_at: "2026-12-31T10:43:02Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/492"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,43]
---

# Issue #492: Set the Node types to the oldest supported Node version

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T07:52:25Z, https://github.com/tmathura/copilot-plugin-cc/issues/492

## Problem

`@types/node` is at `^25.9.13` in `package.json`, but the plugin supports Node 22 and later (`engines`), and CI runs on Node 22. The type check then accepts an API that Node 22 does not have, and only a test that runs that code would show it.

The types are at 25 since #8 (`^25.9.9`). #469 moved them to 25.9.13. So a revert of #469 alone does not solve this.

The owner decided that the types stay at the oldest Node version that the plugin supports, as in the sister repos. #491 holds the decision on a higher minimum. `docs/development.md` ("Dependabot") and the comment in `.github/dependabot.yml` already say that the types must match that version.

## Expected behaviour

The type check uses the types of Node 22, the oldest version that the plugin supports.

## Solution requirements

- Set `@types/node` to the newest 22.x version (`^22.20.8` on 2026-12-31) in `package.json`, and let npm change `package-lock.json`.
- Change nothing else: typescript stays at the version that `main` has.
- Leave the `ignore` rule for new major versions in `.github/dependabot.yml` as it is. Updates to a newer 22.x version still come.
- If the type check fails with the older types, the code uses an API that Node 22 lacks: correct the code, not the types.
- Do not change a file under `plugins/copilot/` or `.claude-plugin/marketplace.json` for the version itself (this is not a release).

## Acceptance criteria

- [x] `package.json` and `package-lock.json` have `@types/node` 22.x.
- [x] No other package but `undici-types`, which `@types/node` needs, changes its version.
- [x] `npm run build`, `npm test`, `npm run check-version` and `claude plugin validate .` pass.

## Plan comparison

- Codex, Copilot CLI (blind plans) and Claude agree: only `package.json` and `package-lock.json`, changed by npm, and the normal commands and CI as the proof.
- Added by Claude: a test of the effect in throwaway copies. A planted file that imports `URLPattern` from `node:url`, which Node 22 lacks, passes the type check with the types 25.9.13 and fails it with 22.20.8.
- Dropped: a plain revert of #469. It gives the types 25.9.9, which are too new as well.
- Taken from the plan review: the exact reach of the type check, what to do when it fails, and the checks of CI apart from the local ones.

Plan review: 1 rounds, Codex needs-attention, Copilot CLI approve; exit: no finding changed a requirement or a contract

***

**Comment** by `tmathura`, 2026-12-31T08:07:55Z, https://github.com/tmathura/copilot-plugin-cc/issues/492#issuecomment-8248412173

Plan review round 1 (2026-12-31): Codex needs-attention, 3 findings; Copilot CLI approve, 3 findings

fixed: Codex: the plan asks for a diff of two files also when the type check shows code that must change

fixed: Codex: the plan says that the type check reads only the named files, but it also follows their imports, and the tests in CI do not cover all others

fixed: Codex: the plan lists the same commands for here and for CI, which runs them in another form

rejected: Copilot CLI: npm can also change other entries of the lock file: by design: the plan has this check already

rejected: Copilot CLI: the type check covers few files: out of scope: the issue does not ask for a wider check, and the finding asks for no change here

rejected: Copilot CLI: run the build again on the real branch: by design: the plan has this check already

loop ended: no finding changed a requirement or a contract
