---
kind: "issue"
number: 124
title: "Decide what to do with code that has no caller or runs twice"
state: "open"
state_reason: null
labels: ["enhancement","question"]
author: "tmathura"
created_at: "2026-10-21T09:13:28Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/124"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,47]
---

# Issue #124: Decide what to do with code that has no caller or runs twice

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-21T09:13:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/124

## Problem

A code review on 2026-10-21 found code in the plugin that nothing calls, that runs twice per command, or that exists in three copies. The constitution (Principle I) asks for module and function names to match upstream where the transport allows, so some of this may be kept on purpose. The owner must decide which items to remove and which to keep as parity.

No caller, or no effect:

- `interruptPromptModeTurn` (`plugins/copilot/scripts/lib/copilot.mjs:651`) always returns `{ attempted: false }`. `cancelJob` returns it and `handleCancel` renders `turnInterruptAttempted` and `turnInterrupted`. A Codex leftover.
- `MODEL_ALIASES` (`copilot-companion.mjs:89, 119-128`) is an empty map, so `normalizeRequestedModel` only trims. Reviews do not go through it (`handleReviewCommand` passes `options.model` raw).
- `inferLegacyJobPhase`, `looksLikeVerificationCommand` and `isProgressBlockTitle` (`lib/job-control.mjs:112-162`, about 60 lines) run only for a record with no `phase`; every record this version writes has one.
- `createTempDir`, `writeJsonFile`, `safeReadFile` and `ensureAbsolutePath` in `lib/fs.mjs` have no caller under `plugins/copilot/scripts`.
- The `findLatestTaskThread` fallback (`copilot-companion.mjs:550-554`) is unreachable: without a session id, `visibleJobs` is already all jobs and `findLatestResumableTaskJob` applies the same filter. The export in `copilot.mjs:657-672` then exists only for its test.

Runs twice, or lives in three copies:

- `resolveReviewTarget` and `validateNativeReviewRequest` run twice per review, and `ensureGitRepository` three times (`copilot-companion.mjs:853-858, 349-358`). Each is a git spawn.
- A background task runs the Copilot version probe in the launcher and again in the worker (`copilot-companion.mjs:922`, `lib/copilot.mjs:646`). On Windows each probe is a `node` plus npm-shim start.
- `status --wait` runs `git rev-parse` on every 2-second poll (`copilot-companion.mjs:511-527`, through the uncached `resolveWorkspaceRoot` in `job-control.mjs`). Also `--timeout-ms 0` becomes the 240 s default because `Number("0") || DEFAULT`.
- `sortJobsNewestFirst` exists in `job-control.mjs:14`, inline in `state.mjs:161` and again in `copilot.mjs:659`.
- `runShortCommand` (`lib/prompt-mode.mjs:105`) passes `options.timeoutMs` to `setTimeout` as is; an undefined or zero limit would fire at once. Every caller sets it today.

## Expected behaviour

The owner has decided, item by item, what is removed and what stays for upstream parity. Removed code is gone with its tests; kept code has a one-line comment that says why it stays.

## Solution requirements

- The owner decides first (`question` label). Then plan with Spec Kit spec flow (it changes the plugin).
- Remove only what the owner approved. Keep names that upstream has where Principle I asks for it.
- Make the double git spawns and the double version probe single where that needs no new structure.
- Record each removal that departs from upstream in the README section "Differences from the Codex plugin".
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry, even when users see no change.

## Acceptance criteria

- [ ] Each item above has a decision in this issue: remove, or keep with the reason.
- [ ] The approved removals are done, with their tests.
- [ ] A review runs `resolveReviewTarget` once, and a background task probes the Copilot version once.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
