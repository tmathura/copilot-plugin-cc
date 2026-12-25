# Bug Fix: The companion changes focus text and one-argument prompts

- **Slug**: 111-keep-typed-text-unchanged
- **Fixed**: 2026-12-25
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The two reviews and `task` now read only the known options at the start of a one-string text. The rest
reaches Copilot unchanged. A backslash in an option value also stays before a letter, a digit, `_`, `.`
or `-`, and at the end of the text. Patch release 1.0.33.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `plugins/copilot/scripts/lib/args.mjs` | modified | new `splitLeadingOptions`; `readWord`, which it shares with `splitRawArgumentString`, holds the new backslash rule; file notice updated |
| `plugins/copilot/scripts/copilot-companion.mjs` | modified | `freeText: true` in the config of the reviews and `task` selects `splitLeadingOptions`; file notice updated |
| `plugins/copilot/commands/rescue.md`, `plugins/copilot/commands/adversarial-review.md`, `plugins/copilot/agents/copilot-rescue.md`, `plugins/copilot/skills/copilot-cli-runtime/SKILL.md` | modified | the rule that an option counts only at the start; rescue adds its own `--resume` or `--fresh` there |
| `tests/args.test.mjs`, `tests/runtime-typed-arguments.test.mjs`, `tests/runtime-task.test.mjs`, `tests/commands.test.mjs` | tests added and updated | see below |
| `README.md` | modified | the difference from the Codex plugin; the rescue section says that flags come first |
| `plugins/copilot/CHANGELOG.md` and the version files | modified | 1.0.33 |

## Tests Added or Updated

- `tests/args.test.mjs` "the splitter keeps a backslash before a letter, a digit, "_", "." or "-",
  and at the end": also checks where the backslash is still removed, such as in `my\ dir\ \(1\)`.
- `tests/args.test.mjs` "only the known options at the start are split from the free text": the cases that
  the assessment lists, a quoted option and a quoted first word of the text.
- `tests/runtime-typed-arguments.test.mjs` "the focus text reaches Copilot as it was typed, and the options
  before it work": the real command text in bash.
- `tests/runtime-typed-arguments.test.mjs` "a missing option value stops the adversarial review before
  Copilot starts": `--base`, `--base ""`, and `--base ""` with text after it.
- `tests/runtime-typed-arguments.test.mjs` "status and cancel still read an option after the job id".
- `tests/runtime-task.test.mjs` "a one-string task reads the options at the start and sends the rest
  unchanged": a `--write` inside the text gives no write access.
- `tests/commands.test.mjs` "Claude reads an option only at the start of the request": the four
  texts, and in rescue the place of the note on the mode.
- Changed expectation, as the assessment says: "typed text runs nothing in any command" and "a one-string
  task prompt that keeps its double quotes through the split runs". No other existing expectation changed.

The new tests and the two changed ones failed before the fix. `tests/args.test.mjs` failed as a whole then,
because `splitLeadingOptions` did not exist.

## Local Verification

- `npm run build` → exit 0
- `npm run check-version` → exit 0, "All version metadata matches 1.0.33."
- `node --test tests/args.test.mjs` → 5 pass, 0 fail
- `node --test tests/runtime-typed-arguments.test.mjs` → 15 pass, 0 fail
- `node --test tests/runtime-task.test.mjs` → 24 pass, 0 fail
- `node --test tests/commands.test.mjs` → 12 pass, 0 fail
- The full `npm test` and `claude plugin validate .` ran in the test step: see `test.md`.

## Deviations from Assessment

**2026-12-25**, after a review of this fix. Two rules of the assessment broke option values that work today,
so the fix differs from it:

- **A quoted option at the start** is still an option, such as `"--base=main" check auth`. The first version
  took each word that starts with a quote as text.
- **The backslash rule**: the assessment drops a backslash only before a quote, white space or another
  backslash. That broke a path that a Unix terminal escaped, such as `/tmp/my\ dir\ \(1\)`. Now a backslash
  stays only before a letter or a digit of any script, `_`, `.` or `-`, and at the end of the text. Before
  any other character it is dropped and the next character is kept, as before this fix.

The same review led to two clearer texts: the rescue command puts its note on the mode after the request,
and the README, the changelog and the adversarial review command say which word starts the text.

**2026-12-25**, after code review round 1. Two texts that Claude follows are clearer: the rescue agent and
its runtime skill say that the note on the mode is not part of the task text, and the adversarial review
command names all its options, so that Claude and the companion find the same start of the text. After
round 2, the note starts with `Note for the subagent:`, so that the agent leaves out no line of the user.

**2026-12-25**, after the first PR review. The note has two exact forms and counts only with `--resume`.
Any other last line stays in the text, also one that starts with the same words.

Two small text changes go with it: the README section on `/copilot:rescue` also says
that the flags come first, and two comments in `tests/runtime-task.test.mjs` that described the old split
were corrected or removed.

## Follow-ups

None.
