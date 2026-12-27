# Bug Verification: The command hints and the usage text leave out flags

- **Slug**: 123-list-every-accepted-flag
- **Tested**: 2026-12-27
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug does not reproduce. On the fixed code, only the hint of `/copilot:rescue` leaves options out. They are the ones
that the assessment names. No test failed.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (old code) | a script that looks for each accepted option in the hints and the usage text, on the files of `origin/main`, copied to a temporary folder | reproduces | The options of the assessment are missing. |
| Reproduction (post-fix) | the same script on the fixed files | pass | No option is missing, except the ones left out on purpose in the hint of `/copilot:rescue`. |
| New / updated tests | `tests/commands.test.mjs`, in the full run | pass | 20 pass, 0 fail. All six new tests passed. |
| Regression suite | `npm ci --include=dev`, then every test file with `node --test` | pass | 887 tests: 843 pass, 0 fail, 44 skipped. |
| Type check | `npm run build` | pass | Exit 0. |
| Version check | `npm run check-version` | pass | All version metadata matches 1.0.57. |
| Plugin check | `claude plugin validate .` | pass | Validation passed. |
| Whitespace check | `git diff --check` | pass | Exit 0. It looks only at changes that are not committed: the four changed files of review round 1. |

The test files ran in parallel, not one by one. The SessionEnd test file ran first, in parts, at most 3 at once. Then the
other files with a time limit ran, at most 5 at once. Then the rest ran, at most 10 at once.

## Output Excerpts

Reproduction, old code:

    review: hint: --model -m --json --cwd -C | usage: --model -m --json --cwd -C
    adversarial-review: hint: --model -m --json --cwd -C | usage: --model -m --json --cwd -C
    status: hint: --poll-interval-ms --json --cwd -C | usage: --wait --timeout-ms --poll-interval-ms --cwd -C
    result: hint: --json --cwd -C | usage: --cwd -C
    cancel: hint: --json --cwd -C | usage: --cwd -C
    setup: hint: --json --cwd -C | usage: --cwd -C
    task: hint: --write --resume-last -m --prompt-file --json --cwd -C | usage: -m --prompt-file --json --cwd -C

Reproduction, fixed code:

    review: hint: none | usage: none
    adversarial-review: hint: none | usage: none
    status: hint: none | usage: none
    result: hint: none | usage: none
    cancel: hint: none | usage: none
    setup: hint: none | usage: none
    task: hint: --write --resume-last -m --prompt-file --json --cwd -C | usage: none

Full run, 42 test runs:

    tests: 887, pass: 843, fail: 0, cancelled: 0, skipped: 44

## Residual Risks

- The command texts are instructions to Claude. The tests check their words. No check ran the commands in a real Claude Code
  session, for example a review with `--cwd` or a status with `--json`.
- The checks ran on Windows only. macOS and Linux were not tested here.
- 44 tests were skipped.

## Recommendation

Close the bug. The reproduction passed and no test failed.
