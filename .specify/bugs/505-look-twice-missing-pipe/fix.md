# Bug Fix: One list of pipes that misses a pipe counts as an ended process

- **Slug**: 505-look-twice-missing-pipe
- **Fixed**: 2027-01-01
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`pipeExists` now reads the list of pipes once more, at once, when the name is not in the first list. A pipe counts as gone only when both
lists miss it. Patch release 1.0.67.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/process.mjs` | modified | `pipeExists` looks a second time; no caller changed |
| `tests/process.test.mjs` | added tests | two tests, with the helper `standInForPipes` |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.67 |

## Tests Added or Updated

All in `tests/process.test.mjs`. No present test changed.

- "a pipe counts as gone only when two lists in a row miss it": four cases, on each system. Each case checks a stop, `isKnownReuse` and the
  count of the reads.
  - "only the first list misses it": the first failing test, written before the fix.
  - "both lists miss it"
  - "the second read fails"
  - "the first list has it"
- "a held child gets its pipe also when the first list misses it": on Windows only. The second list is a stand-in that has
  every name.

## Local Verification

All on Windows.

- Before the fix, `node --test tests/process.test.mjs` → exit code 1: 70 tests, 59 passed, 5 failed, 6 skipped. The five are the four
  below and the test that holds the first three:
  - "only the first list misses it": "Expected values to be strictly equal", `'reused'` and not `'stopped'`. The stop took the living
    process for another program.
  - "both lists miss it": `1 !== 2`. Only the count of the reads was wrong.
  - "the second read fails": `'reused' !== 'unsure'`.
  - "a held child gets its pipe also when the first list misses it": the input `'no pipe'` did not match `/^copilot-companion-/`.
- "the first list has it" passed before the fix, as the assessment says.
- In the first and the third case, the check of the stop failed first, so the test did not get to `isKnownReuse`. A small script outside the
  repo showed that part: with the old code `isKnownReuse` gave `true` in both cases, and with the new code it gives `false`.
- After the fix, `node --test tests/process.test.mjs tests/state.test.mjs` → exit code 0: 168 tests, 158 passed, 0 failed, 10 skipped.
- `npm run check-version` → all versions are 1.0.67; `npm run build` → passed; `git diff --check` → no problems.

## Deviations from Assessment

- 2027-01-01, review round 1: in the Windows test for the pipe of a new child, the second list was the real one. Windows could miss the pipe
  there too, and the test would then fail with a right fix. Now the second list is a stand-in that has every name. Only the test changed.

## Follow-ups

None.
