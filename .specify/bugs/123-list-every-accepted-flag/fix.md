# Bug Fix: The command hints and the usage text leave out flags

- **Slug**: 123-list-every-accepted-flag
- **Fixed**: 2026-12-26
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The options of each public command are now in one table, `COMMAND_FLAGS`. The hints and the usage text name the missing
options. A test compares the table with both texts. The parsing does not change. Patch release 1.0.57.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | the new table `COMMAND_FLAGS`, which each handler passes to the parser; the usage text |
| `plugins/copilot/commands/review.md`, `adversarial-review.md`, `status.md`, `result.md`, `cancel.md`, `setup.md` | modified | the hint; the two reviews also skip the size check with `--cwd` |
| `tests/commands.test.mjs` | tests added | five tests, see below |
| `README.md` | modified | `--json`, `--cwd` and `--poll-interval-ms`, and the difference from the Codex plugin |
| `plugins/copilot/CHANGELOG.md` | modified | 1.0.57 |
| `package.json`, `package-lock.json`, `plugins/copilot/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | modified | version 1.0.57 |

The hint of `/copilot:rescue` does not change: the assessment leaves all its missing options out.

## Tests Added or Updated

All are in `tests/commands.test.mjs`. No existing test changed.

- "each command hint names every option that the command takes, and no other".
- "the usage text names every option that each command takes, and no other".
- "review -m gives Copilot the model".
- "status --wait with no job id says that it needs one".
- "a review of another folder skips the size check, which looks only at the current one".

The tests were written first. On the old code the whole file failed, because the table did not exist. With the table and
the old texts, the first two failed. The last two passed then: they hold behaviour that was already right.
The fifth came with a review of the fix. It failed on the old text of the two commands.

## Local Verification

- `node --test tests/commands.test.mjs` → 17 pass, 0 fail
- `node --test tests/runtime-typed-arguments.test.mjs tests/args.test.mjs` → 20 pass, 0 fail
- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.57."
- `git diff --check` → exit 0
- A script that looks for each accepted option in the hints and the usage text: on the old files it gives the missing
  options of the assessment, and for the hint of `/copilot:rescue` also the other options that it leaves out. On the new files, only the
  hint of `/copilot:rescue` leaves options out, and they are the ones that the assessment names.
- All checks ran on Windows. The full `npm test` and `claude plugin validate .` were not run in this step.

## Deviations from Assessment

- 2026-12-26, an early review: the hint of the two reviews now names `--cwd`, but the size check of these commands looks at
  the current folder. With no change there, Claude could say that there is nothing to review, although the other folder has
  changes. Now the size check is skipped with `--cwd` and `-C`.

## Follow-ups

None.
