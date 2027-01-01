# Bug Assessment: The session start hook adds its variables to the env file again and again

- **Slug**: 504-write-session-variables-once
- **Created**: 2026-12-31
- **Source**: pasted text (issue #504)
- **Verdict**: valid
- **Severity**: high. It needs a long session, but on Windows the Bash tool can then refuse every normal command.

## Report (summarized)

`appendEnvVar` adds two lines to the file in `CLAUDE_ENV_FILE` each time the `SessionStart` hook runs, and never looks at the file. Claude
Code runs the hook at the start of a session and again after a resume, a `/clear` and a summary, and puts the text of the file in front of
each Bash command.

## Reproduction

Tried on 2026-12-31 on Windows, on `main` (1.0.64), with a `CLAUDE_ENV_FILE` in a temp folder:

1. Run `session-lifecycle-hook.mjs SessionStart` four times with the same input. The file has 8 lines. Expected: 2.
2. Write `export FOO=1` with no line end to the file and run the hook once. The file then starts with
   `export FOO=1export COPILOT_COMPANION_SESSION_ID='s-1'`, and a shell that reads it gets `FOO=1export`. Expected: `FOO=1`.

Not tried: a session that is long enough for the Bash tool to refuse a command. The issue gives that from a session with the Codex plugin.

## Suspected Code Paths

- `plugins/copilot/scripts/session-lifecycle-hook.mjs`, `appendEnvVar`: a plain `fs.appendFileSync`. `handleSessionStart` is its only
  caller, for `COPILOT_COMPANION_SESSION_ID` and `COPILOT_COMPANION_PLUGIN_DATA`.
- `shellEscape` in the same file gives the only form of a value that the hook writes: single quotes, with `'"'"'` for a quote. A line break
  stays as it is, so one export can cover several lines.

## Root Cause Hypothesis

As above: the function adds without a look at what is there. Confidence: high.

## Proposed Remediation

**Preferred**: `appendEnvVar` reads the file (no file counts as an empty one), takes out each complete export of the same name that has the
form of `shellEscape`, and adds the new export at the end.

- An export counts only when it starts at the start of a line and its closing quote is the end of a line or of the file. So an export of
  several lines goes as a whole, and no half of it stays.
- The new export always goes to the end, also when the value did not change. So the value of the last start wins: after a change back to an
  old value, and when the file holds an export of the same name in another form. A start with the same values leaves the same text.
- When the text that stays has no line end, a line end comes first.
- Everything else in the file stays as it is, byte for byte, also an export of the same name in another form, because the hook did not write
  it. The file is read as `latin1`, where each byte is one character. `writeFileAtomic` writes a string as UTF-8, so it gets a `Buffer`: the
  text that stays, back from `latin1`, and then the new export in UTF-8.
- The write goes through `writeFileAtomic` of `lib/state.mjs`, so a shell never reads half a file. It is exported already. An error still
  ends the hook with exit code 1, as today.

Claude Code gives each `SessionStart` hook a file of its own (seen on this computer: `sessionstart-hook-<n>.sh` in the folder of the
session). So no other hook writes to the file between the read and the write. The number of a hook can change between two starts, so the file
can hold older lines of another plugin. They stay.

**Alternatives**:

- Add nothing when the export is anywhere in the file (upstream PR 876). Old copies stay, and a value that changes back keeps the wrong one
  as the last.
- Write nothing when the file has exactly one export and it is the new one (the first form of this plan). A later export of the same name in
  another form would then win. The rule also costs more code than a write that leaves the same text.
- Skip each quoted text of others, so that a line in it never counts as our export. It needs a reader for shell text, and an apostrophe in a
  comment would make it miss our own old copies. The case below under "Risks" is not worth that.
- Write the whole file new. It would remove the lines of others.
- Work line by line, as the upstream PRs 657, 668 and 748 do, and 870 with a marked block. An export with a line break in its value would
  leave a half behind, and that breaks each Bash command. 657, 668 and 748 also take out empty lines of others.
- A plain write in place of an atomic one. It is no shorter, and a shell can read half a file.

**Upstream**: the defect is in openai/codex-plugin-cc 1.0.6 too. Searched on 2026-12-31 in its issues and PRs: it is reported many times
(the first one that is still open is openai/codex-plugin-cc#528), and no fix is merged. So this is no port, and no new report is needed. The issue gets
the comment `Reported upstream: openai/codex-plugin-cc#528` at the end of the ticket. The hook changes of the open PRs 657, 668, 748, 870
and 876 were read for ideas (see "Alternatives"), and no code comes from them.

**Files likely to change**: `plugins/copilot/scripts/session-lifecycle-hook.mjs` (also its notice of the changes from upstream),
`tests/runtime-hooks.test.mjs`, `README.md` ("Differences from the Codex plugin"), `docs/architecture.md` ("Hooks"),
`plugins/copilot/CHANGELOG.md` and the version files (1.0.66, patch; 1.0.65 is #503).

**Tests to add**, all through the hook as a program:

- the same input three times: each export is there once. This one is written first and must fail before the fix;
- a session id with a quote and a line break, then another one, then the first one again: each time a `bash` that reads the file gets the
  value of the last run, and the file has one export of each name;
- a file with old copies of both exports, one of them with a line break in the value and one as the last line with no line end, between
  lines of others: after one run the lines of others are the same, in the same order, and each export is there once;
- a last line of another program with no line end: a `bash` that reads the file gets its value and the new ones;
- one export of ours, then an export of the same name in another form: a `bash` that reads the file gets the value of the last run;
- a line of others with a byte that is not UTF-8 keeps that byte;
- a `CLAUDE_ENV_FILE` that is a folder: the hook ends with exit code 1 and names the error, and nothing is left next to the folder. That a
  failed replacement keeps the old file is tested for `writeFileAtomic` already (`tests/state.test.mjs`).

The first four fail before the fix. The last three pass before it too: they guard what a rewrite of the file could break.

**Checks**: `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

The present tests stay as they are.

**Refactor that the tests need**: `findBash`, now private in `tests/runtime-typed-arguments.test.mjs`, moves to `tests/helpers.mjs` and is
exported. Its present caller, the constant `BASH` there, imports it and keeps its behaviour. The new caller is
`tests/runtime-hooks.test.mjs`. Reason: a plain `bash` on Windows can be the one of WSL, which cannot reach the files of the test.

## Risks & Considerations

- A line that an older version already damaged (reproduction 2) stays as it is. The hook cannot tell what the line was, and the file belongs
  to one session, so the next session has a good one.
- The new file has the permissions of `writeFileAtomic` (only the user can read it). The Bash tool runs as the same user.
- A value of another program that itself holds a full line in exactly the form of our export would lose that line. A value that was
  escaped as `shellEscape` does cannot hold one, because its quotes look different then. The two names belong to this plugin, so no case of
  this is known.

## Open Questions

None.

## Constitution Check

- I. Upstream parity: met. Upstream has the defect. The README gets a row for the difference, with the reason "Correctness".
- II. Only reviewed code: met. The code is written here, and the normal review loops run.
- III. Copilot CLI through documented interfaces only: not relevant. No Copilot call changes.
- IV. Safe by default: met. The hook writes only the file that Claude Code names for it, and the values stay quoted for the shell.
- V. Cross-platform: met. The code uses `node:fs` only. The tests with `bash` run on Windows with Git Bash, as other tests here do.
- VI. Tested: met, by the tests above. They cover the damaged forms of the file.

Mode: bug triage
