# Bug Assessment: The command hints and the usage text leave out flags

- **Slug**: 123-list-every-accepted-flag
- **Created**: 2026-12-25
- **Source**: pasted text (issue #123)
- **Verdict**: valid
- **Severity**: low. The flags work, but a user cannot find them.

## Report (summarized)

The `argument-hint` of the review commands leaves out `--model` and `-m`, the one of `/copilot:status` leaves out `--json` and
`--poll-interval-ms`, and the usage text of the companion leaves out `--model` for the two reviews.

## Reproduction

By reading each parser call in `copilot-companion.mjs` next to its hint and its usage line:

| Command | Missing in the hint | Missing in the usage text |
| --- | --- | --- |
| review, adversarial-review | `--model`, `-m`, `--json` | `--model`, `-m`, `--json` |
| status | `--poll-interval-ms`, `--json` | `--wait`, `--timeout-ms`, `--poll-interval-ms` |
| result, cancel, setup | `--json` | none |
| rescue (`task`) | `-m` | `-m`, `--json`, `--prompt-file` |
| all | `--cwd`, `-C` | `--cwd`, `-C` |

## Root Cause Hypothesis

Nothing compares the hints with the parser. Confidence: high.

## Proposed Remediation

**Preferred**:

1. The parser options of each public command (`setup`, `review`, `adversarial-review`, `task`, `status`, `result`, `cancel`) move into one exported
   table in `copilot-companion.mjs`, `COMMAND_FLAGS`, with the `-C` that each of them takes. Each handler passes its entry to the parser.
   The parsing does not change.
2. The hints and the usage text get the missing flags of the table above, with `--cwd` and `-C`. Only these are left out, and the test names
   each one with its reason:
   - `--context-dir` and `--args-stdin` are internal and are in neither text;
   - for `/copilot:rescue`: `-m`, `--write`, `--resume-last`, `--prompt-file`, `--json`, `--cwd` and `-C` are not in the hint. The rescue agent sets
     them, or its rules do not name them. `--wait` stays in the hint: the command itself reads it.
   In the hint and the usage line of status, the wait options stand with the job id, because `--wait` needs one.
3. A test compares the table with each hint and each line of the real `--help` output, both ways. It lists the command files from the
   folder, so a new command cannot be forgotten. It compares the long names and the short names that are meant (`-m`, `-C`), not each
   spelling that the parser lets pass, such as `--m`.

**Alternatives**: a test that reads the parser calls out of the source text. It breaks with each change of the layout.

**Files likely to change**: `plugins/copilot/commands/*.md` (hints), `plugins/copilot/scripts/copilot-companion.mjs`,
`tests/commands.test.mjs`, `docs/configuration.md` or `README.md` where they list the flags of a command, `CHANGELOG.md` and the version
files (a patch release).

**Tests to add** in `tests/commands.test.mjs`: the comparison above; `review -m <model>` reaches Copilot as the model; `status --wait` with no
job id ends with the present error.

## Risks & Considerations

- `/copilot:review --json` prints JSON in the chat. That works today; the hint only shows it.

## Constitution Check

- I. Upstream parity: met. The hints are also incomplete upstream; the README names the difference when there is a line on it.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. Text and a table; no behaviour changes.
- V. Cross-platform: met. The same on each system.
- VI. Tested: met. macOS is not tested: its CI job is paused by an earlier decision.

## Open Questions

None.
