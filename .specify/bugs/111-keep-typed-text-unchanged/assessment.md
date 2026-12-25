# Bug Assessment: The companion changes focus text and one-argument prompts

- **Slug**: 111-keep-typed-text-unchanged
- **Created**: 2026-12-25
- **Source**: pasted text (issue #111)
- **Verdict**: valid
- **Severity**: medium. Copilot gets a wrong path or a sentence with missing characters, with no message. No
  data is lost. It is as old as the plugin and hits Windows users most.

## Report (summarized)

The companion splits the text that a user types after a command like a shell does. The splitter drops each
backslash, opens a quote at each `'` or `"`, and joins the words with one space. So a Windows path, an
apostrophe, a quoted word or a line break in a focus text or a one-argument prompt reaches Copilot changed.

The issue was written before #115. Since #115 (1.0.32), bash hands the typed text over unchanged on stdin,
and the rescue agent sends its request on stdin with no splitting. What is left is the companion's own
splitter.

## Symptom

Expected: only the options at the start are read, and the rest reaches Copilot as it was typed. Seen: the
rest is split into words, without its backslashes and quotes, and joined again.

## Reproduction

`parseArgs(splitRawArgumentString(<text>), <the options of a review>)` on commit 6cab926:

| Text | Result |
| --- | --- |
| `--base release/2026 focus on C:\repo\x` | base `release/2026`, words `focus`, `on`, `C:repox` |
| `--scope working-tree it's broken` | scope `working-tree`, one word `its broken` |
| `--cwd ".\worktrees\qa" x` | cwd `.worktreesqa`, word `x` |

The test "typed text runs nothing in any command" in `tests/runtime-typed-arguments.test.mjs` shows it for a
real `/copilot:adversarial-review`: the focus text `'…' \n "a b"` arrives as `… n a b`.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/args.mjs:80`, `splitRawArgumentString()`: drops backslashes and quotes, and
  the white space between words.
- `plugins/copilot/scripts/copilot-companion.mjs:193`, `normalizeArgv()`: uses it for the typed text on
  stdin (`--args-stdin`) and for a call with exactly one argument (`task "<text>"`).
- `copilot-companion.mjs`, `handleReviewCommand()` and `readTaskPrompt()`: join the words with one space.

## Root Cause Hypothesis

The options and the free text are split in one step by shell rules, although no shell rule holds for the free
text. Confidence: high, reproduced.

## Proposed Remediation

**Preferred**: in `review`, `adversarial-review` and `task`, read only the known options at the start of the
one text, and keep what follows them as one unchanged text.

- A new function `splitLeadingOptions(raw, config)` in `args.mjs` returns the words of the options at the
  start, then `--` and the rest of the text as one entry. `parseArgs` then works as it does now, and the
  handlers get one positional. The first word that is no known option of the command starts the free text.
  A `--` where the next option could stand ends the options and is not part of the free text, as now. A `--`
  inside the free text is text. With no free text, no `--` is added, so that an option with a missing value
  still gives today's error. Empty quotes as a value (`--base ""`) count as a missing value, also with text
  after them. The function knows the same options and short names as `parseArgs`, `-C` too.
- The white space before and after the options is dropped. Inside the free text nothing changes. A review
  still drops the white space at both ends of its focus text, as now.
- `normalizeArgv` uses it for the typed text on stdin of the two reviews (`--args-stdin`), and for a call of
  one of the three commands with one argument. A request that `task` reads from stdin is not split, as now. A call with several arguments stays as it is. `setup`, `status`, `result` and `cancel` have no
  free text and stay as they are: options after a job id are still read.
- In the splitter, a backslash is dropped only when it stands before a quote, white space or another
  backslash. There it keeps its meaning (`--cwd some\ dir`, `--cwd "C:\\dir\\"`), so each value that works
  today still works. Before any other character it stays. So `--cwd ".\worktrees\qa"` and
  a base with a backslash keep it, for all commands. This is the option value case that a review of #115
  found.
- The texts that Claude follows get one rule: an option counts only at the start of the request, and an
  option word inside the text is text and is kept. The places are `commands/rescue.md` (which also adds its own
  `--resume` or `--fresh` at the start), the rescue agent, its runtime skill, and `commands/adversarial-review.md`,
  where it holds for the run mode and for the target of the size estimate (`--base`, `--scope`). `/copilot:review` takes no text, so it stays as it is.

**What changes for users**, as the issue asks ("Only the flags at the start are parsed"):

- An option after the start of the focus text is text. `/copilot:adversarial-review check auth --base main`
  read `--base main` before. The argument hint and the README examples have the options first.
- Quotes around a whole focus text stay in the text.
- An option word in the middle of a `/copilot:rescue` request stays in the request.

A call with several arguments, such as `task "fix it" --write`, does not come from a command. Its words are
split by the shell already, so it stays as it is.

**Alternatives**:

- Only change the backslash and quote rules of the splitter. It is smaller, but quotes around a word and line
  breaks are still lost, so the second acceptance criterion fails.
- Rescue with `--prompt-file`. Not needed: since #115 its request comes on stdin, which is never split.

**Files likely to change**:

- `plugins/copilot/scripts/lib/args.mjs`, `plugins/copilot/scripts/copilot-companion.mjs`
- `plugins/copilot/commands/rescue.md`, `plugins/copilot/commands/adversarial-review.md`,
  `plugins/copilot/agents/copilot-rescue.md`, `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`
- `tests/args.test.mjs`, `tests/runtime-typed-arguments.test.mjs`, `tests/runtime-task.test.mjs`,
  `tests/commands.test.mjs`
- `README.md` ("Differences from the Codex plugin")
- `plugins/copilot/CHANGELOG.md` and the version files (1.0.33, a patch: a fix)

**Tests to add or update**:

- `splitLeadingOptions`: no text, options only, options and text, a quoted option value, `--name=value`, the
  short options `-m` and `-C`, an option with a missing value, `--`, an unknown option at the start, a known option inside
  the text, a line break right after an option.
- The splitter keeps a backslash in an option value, and a backslash before a quote, a space or a backslash
  still works as now (`--cwd "C:\\dir\\" --json` gives the folder and the option).
- The command file of `/copilot:adversarial-review`, run in bash with the fake Copilot: options, then a text
  with `C:\repo\x`, an apostrophe, a quoted word, two spaces and a line break. The prompt holds the text
  unchanged, and the option works.
- `task` with one argument: the same text reaches Copilot unchanged, with an option before it.
- `/copilot:adversarial-review` with only `--base`, and with `--base ""`: exit 1, `Missing value for --base`, and Copilot does not
  start.
- The four texts above hold the rule on options at the start.
- `/copilot:cancel` and `status`: an option after the job id is still read.
- Two existing tests expect the changed text: "typed text runs nothing in any command" (`n a b`), and "a
  one-string task prompt that keeps its double quotes through the split runs" in `tests/runtime-task.test.mjs`
  (`Dont add "x" here`). The issue asks for the other behaviour, so both now expect the unchanged text. The
  session name becomes `Don't add x here`, because a name never holds double quotes. No other existing expectation changes.

Then `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .`.

## Risks & Considerations

- A user who puts `--base` after the focus text now gets a review of the default target. The changelog and
  the README say that options come first. The review output names its target.
- An option value in double quotes that ends with a backslash, such as `--cwd "C:\dir\"`, still reads `\"` as
  a quote, as now. A network path (`\\server\share`) as an option value still loses one of its first two
  backslashes, as now; `\\\\server` gives both.
- Safety does not change: the text is never run, and a review stays read-only.

## Open Questions

None.

## Constitution Check

- **I. Upstream parity**: met. The difference from upstream is for correctness, and the README section
  "Differences from the Codex plugin" lists it. Upstream has the same splitter.
- **II. Only reviewed code**: met. The code is written in this repo, with no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. How Copilot is called does not change.
- **IV. Safe by default**: met. Which options are allowed, the read-only mode and the write mode do not
  change. A write option inside a prompt text is no longer read as an option.
- **V. Cross-platform**: met. The rules are the same on each system. CI runs the tests on Windows and Linux.
- **VI. Tested, including failure paths**: met. The tests above cover each case and the missing value.
