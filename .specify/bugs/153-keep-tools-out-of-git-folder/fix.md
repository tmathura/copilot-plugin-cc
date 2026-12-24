# Bug Fix: Copilot's read tools can open the .git folder

- **Slug**: 153-keep-tools-out-of-git-folder
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

A read-only run now also passes `--deny-tool=read(.[gG][iI][tT])` and
`--deny-tool=read(.[gG][iI][tT]/**)`, so Copilot refuses to read the `.git` folder. The write profile did not change. Patch release 1.0.31.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/copilot.mjs` | modified | the two rules in the read-only profile of `buildCopilotArgs` |
| `tests/fake-copilot-fixture.mjs` | modified | `FAKE_COPILOT_DENIED` makes the tool call of a normal turn fail with the code `denied`; `buildEnv` drops an inherited value |
| `tests/runtime-helpers.mjs` | modified | `READ_ONLY_ARGS` has the two rules |
| `tests/copilot.test.mjs` | modified | the exact read-only arguments and the login check |
| `tests/runtime-task.test.mjs` | added test | a read-only task whose tool call is refused |
| `docs/configuration.md` | modified | the rules and their limits |
| `README.md` | modified | the new difference, and the corrected text about links and junctions |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.31 |

## Tests Added or Updated

- `tests/copilot.test.mjs` "the read-only profile builds exactly the read-only arguments": has the two
  rules.
- `tests/copilot.test.mjs` "the login check runs one read-only prompt in the plugin data folder": also
  checks the two rules in the arguments of the run.
- `tests/runtime-helpers.mjs` `READ_ONLY_ARGS`: the review, gate and task tests that use it now check
  the two rules.
- `tests/runtime-task.test.mjs` "a read-only task goes on after Copilot refuses a tool call, and gives
  its answer": exit 0, the refusal in the progress output, and the answer.

## Local Verification

- Before the fix: 5 of the 57 tests in `tests/copilot.test.mjs` and `tests/runtime-task.test.mjs`
  failed. Four failed because the two rules were missing. The test of the refused call failed because
  the fake CLI could not refuse a call yet. The plugin already went on after a refused call, so that
  test guards behaviour that did not change.
- Commands run after the fix: `npm run build` → passed; `npm run check-version` → all versions are
  1.0.31; `node --test tests/copilot.test.mjs tests/runtime-task.test.mjs` → 57 tests, 57 passed.
- The other test files that use `READ_ONLY_ARGS` (`tests/runtime-review.test.mjs`,
  `tests/runtime-review-safety.test.mjs`, `tests/runtime-hooks.test.mjs`) → 63 tests, 62 passed,
  0 failed, 1 skipped.
- Not run in this step: the full test suite, and the checks with the real Copilot CLI. They run after
  this step, in the main session.

## Deviations from Assessment

- 2026-12-25, review round 1: the rules are `read(.[gG][iI][tT])` and `read(.[gG][iI][tT]/**)`, not
  `read(.git)` and `read(.git/**)`. On a disk that ignores case, as on most Macs, `.GIT/config` opens the
  same file. Copilot's help does not say whether a rule ignores case. On Windows it does; macOS was not
  tried. With the brackets, the answer does not matter. The help documents brackets in a path pattern. All
  the calls in the assessment that have both rules were tried again with the new rules, with 1.0.129. The
  calls of its table were also tried with 1.0.93. The results are the same.

## Follow-ups

- The release run after the merge.
