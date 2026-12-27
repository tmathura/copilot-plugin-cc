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
| `plugins/copilot/commands/review.md`, `adversarial-review.md`, `status.md`, `result.md`, `cancel.md`, `setup.md` | modified | the hint; the two reviews also skip the size check with `--cwd` and name that folder for `/copilot:status`; `status.md` and `setup.md` show the output as it is with `--json`, and `status.md`, `cancel.md`, `result.md` and `setup.md` name the folder of `--cwd` in the commands that they show |
| `tests/commands.test.mjs` | tests added | six tests, see below |
| `README.md` | modified | `--json`, `--cwd` and `--poll-interval-ms`, the folder that a job belongs to, and the difference from the Codex plugin |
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
- "the command texts fit --cwd and --json".

The first four tests were written first. On the old code the whole file failed, because the table did not exist. With the table and
the old texts, the first two failed. The other two passed then: they hold behaviour that was already right.
The fifth came with a review of the fix. It failed on the old text of the two commands.
The sixth came with a second review. It failed on the old texts too. Review round 1 added one check to it, and the work after it three more. Each failed first.

## Local Verification

- `node --test tests/commands.test.mjs` → 20 pass, 0 fail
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
- 2026-12-26, a second early review: the hints and the README now name `--cwd` and `--json`, but some command texts did
  not fit them.
  - A review with `--cwd` saves its job under that folder, but Claude told the user to check `/copilot:status`, which
    lists only the jobs of the current folder. Now Claude names the same folder in that message. The README says that
    a job belongs to the folder that its command worked on.
  - With `--json`, `/copilot:status` still became a table, and Claude gave the output of `/copilot:setup` in its own
    words. Now both show the output as it is.
- 2026-12-27, review round 1: `/copilot:status --cwd <folder>` showed follow-up commands such as `/copilot:cancel <id>` with no folder,
  so they did not find the job from the current folder. `status.md` now tells Claude to add the same option to them.
- 2026-12-27, after review round 1: `cancel.md`, `result.md` and `setup.md` had the same gap. They now have the same rule. With `--json`,
  the output stays as it is.
- 2026-12-27, review round 2: the rule also covered the line `copilot --resume=<id>`, and Copilot has no option `--cwd`. The rule now
  names only `/copilot:` commands.

## Follow-ups

None.
