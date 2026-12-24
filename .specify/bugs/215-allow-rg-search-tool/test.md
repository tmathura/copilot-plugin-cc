# Bug Verification: a read-only Copilot run stops when Copilot searches text

- **Slug**: 215-allow-rg-search-tool
- **Tested**: 2026-12-24
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug no longer happens with the fix. A read-only run with the real Copilot CLI searched with `rg`
and gave its answer. No check found a regression.

## Checks Performed

The real checks were run by the main session on 2026-12-24, with Copilot CLI 1.0.122 on Windows, in
throwaway git repos. They were not run again for this report.

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (before the fix) | read-only `task` that asks for a text search, plugin 1.0.27 (main session) | bug seen | exit 1, the run was stopped on `rg` |
| Reproduction (post-fix), task | the same task with the fix (main session) | pass | `rg` started and completed, exit 0, the right file, repo unchanged |
| Reproduction (post-fix), review | `adversarial-review --wait` with a focus text that asks for a text search (main session) | pass | `rg` started and completed, exit 0, verdict needs-attention on a planted bug, repo unchanged |
| Ripgrep config | the same task with `RIPGREP_CONFIG_PATH=rg.conf`, a file in the repo with `--pre=<program>` (main session) | pass | `rg` started and completed, exit 0, right answer, the program did not run |
| Control for the config check | Copilot CLI called directly with the same flags, repo and variable (main session) | as expected | the program did run, so the check can catch the problem |
| Install | `npm ci --include=dev` | pass | exit 0 |
| New / updated tests and regression suite | `npm run test:short` | pass | exit 0, 633 tests shown by the dot reporter, no failure mark |
| Type check | `npm run build` | pass | exit 0 |
| Version check | `npm run check-version` | pass | exit 0, all 1.0.28 |
| Plugin check | `claude plugin validate .` | pass | exit 0 |

## Output Excerpts

- Before the fix: `Copilot started the tool "rg", which a read-only run does not allow. The run was stopped.`
- `npm run check-version`: `All version metadata matches 1.0.28.`
- `claude plugin validate .`: `Validation passed`

## Residual Risks

- The real checks ran on Windows only. The tests use a fake Copilot.
- The release run comes after the merge.

## Recommendation

Go on with the fix. It is verified on Windows with the real Copilot CLI. Do the release run after the
merge.
