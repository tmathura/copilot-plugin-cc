# Bug Verification: The companion changes focus text and one-argument prompts

- **Slug**: 111-keep-typed-text-unchanged
- **Tested**: 2026-12-25
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce, and the fix held. The full test run was made twice on the same code: the first had
one failure, in a state lock test that this fix does not touch, and the second had none.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | the three texts of the assessment, through `splitLeadingOptions` and `parseArgs` with the review options | pass | backslashes and the apostrophe are kept |
| New / updated tests | `node --test tests/<name>.test.mjs` for `args`, `runtime-typed-arguments`, `runtime-task`, `commands` | pass | 5, 15, 24 and 12 pass, 0 fail |
| Regression suite, first run | `npm test` | fail | 686 tests, 642 pass, 1 fail, 43 skipped |
| The failed test file alone | `node --test tests/state.test.mjs` | pass | 48 tests, 45 pass, 0 fail, 3 skipped |
| Regression suite, second run | `npm test` | pass | 686 tests, 643 pass, 0 fail, 43 skipped; computer idle |
| Type check | `npm run build` | pass | exit 0 |
| Version check | `npm run check-version` | pass | exit 0 |
| Plugin validation | `claude plugin validate .` | pass | exit 0 |

## Output Excerpts

Reproduction, on the path that the reviews use now:

```text
--base release/2026 focus on C:\repo\x -> base release/2026, text: focus on C:\repo\x
--scope working-tree it's broken       -> scope working-tree, text: it's broken
--cwd ".\worktrees\qa" x               -> cwd .\worktrees\qa, text: x
```

The assessment called `splitRawArgumentString` directly. That call now keeps the backslashes, but still
drops the apostrophe (`its broken`). This is expected: the reviews and `task` no longer use it for free text.

```text
All version metadata matches 1.0.33.
✔ Validation passed

First full run:
ℹ tests 686  ℹ pass 642  ℹ fail 1  ℹ skipped 43
✖ a reclaimer whose read of a passed level is stale backs off when the level was released
  Error: Timed out after 200 ms waiting for the state lock <temp folder>\state.json.lock.
  The state was not changed. Process 999999 has ended; retry.

Second full run:
ℹ tests 686  ℹ pass 643  ℹ fail 0  ℹ skipped 43
```

## Residual Risks

- On 2026-12-25, before the last changes to the option values and to
  the texts that Claude follows,
  `/copilot:adversarial-review --wait --scope working-tree <text>` and `/copilot:rescue --wait --fresh <text>`
  ran in Claude Code 2.1.358 with the real Copilot CLI 1.0.129 on Windows. A path with backslashes, an
  apostrophe, two spaces, a quoted word, a line break (review only) and option words inside the text reached
  Copilot unchanged. These runs were not repeated for this report.
- The failed test (`tests/state.test.mjs:864`) expects success within 200 ms of real time, so a slow moment
  fails it. It can fail again on a busy computer or in CI. It passed when its file ran alone and in the second
  full run.
- The four targeted test files and the reproduction were not repeated for the second full run. The code did
  not change since they ran.
- The tests ran on Windows only. CI covers Linux.
- 43 tests were skipped in the full run. The skip reasons seen are mostly about Unix features that Windows
  does not have.

## Recommendation

Go on with the pull request, and let CI run the tests on Windows and Linux. The time limit in the lock test
can get its own ticket.
