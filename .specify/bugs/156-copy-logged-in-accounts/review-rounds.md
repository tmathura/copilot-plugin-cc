# Review rounds

## Rounds from the squash commit

### * [#156] Address review round 1

```text
* [#156] Address review round 1

Codex: approve.
code-review: COPILOT_HOME letter case on Windows: fixed, matched
without case on Windows only, as buildCopilotEnv does, with a test.
Docs check and code-review: docs/configuration.md said the plugin's
config.json is always owner-only: fixed, it now says the plugin
writes it so. fix.md and test.md updated.

rejected: Copilot: a broken or briefly unreadable user config.json counts as a logout and strips the accounts: the issue asks to remove them when the file is missing or not valid JSON; Node opens files with full sharing on Windows, and Windows writes no account keys today, so no read lock shows

rejected: code-review: the copy can race with a Copilot process that writes the plugin's config.json: an accepted risk in assessment.md; the copy writes only when the accounts change

rejected: code-review: a failed write of the plugin's config.json stops every read-only run, also for token users: the plan decided this; Copilot could not use that folder either

rejected: code-review: compare the plugin file's raw entries, so extra fields or a new order from Copilot cause a rewrite on every run: a guess about Copilot; it never logs in inside the plugin's folder, so it has no reason to rewrite these keys there

rejected: code-review: buildEnv lets suites other than copilot.test.mjs read the real ~/.copilot/config.json: no test result depends on it; the suite that checks the copy uses an empty folder, and setting COPILOT_HOME in buildEnv would change the runtime-task test that expects none

rejected: code-review: a BOM, a block comment or a trailing // comment makes the parse fail: Copilot writes the file itself with whole-line comments only, and nothing shows a BOM or other comments in it

rejected: code-review: README, configuration.md and operations.md each state the copy: the issue asks for each of these files, and the constitution asks for the README difference list
```

### * [#156] Address review round 2

```text
* [#156] Address review round 2

Codex: approve.
Copilot: a broken or briefly unreadable user config.json counts as a
logout: rejected again, same point and no new evidence (round 1).
code-review: the letter-case scan of COPILOT_HOME does nothing in
real runs: fixed, taken out with its test. Every caller passes the
companion's own process.env (the review gate starts the companion as
a child process), and on Windows process.env ignores letter case.
fix.md and test.md updated.

rejected: code-review: the letter-case scan skips a later key when the first match is empty: the scan was taken out in this round

rejected: code-review: with two keys that differ only in letter case, the scan takes the first: the scan was taken out in this round

rejected: code-review: the scan reads process.platform, so it cannot be tested off Windows: the scan was taken out in this round

rejected: code-review: fix.md says the scan treats COPILOT_HOME as buildCopilotEnv does: the entry now records that the scan was taken out
```

### * [#156] Address review round 3

```text
* [#156] Address review round 3

Codex: approve. Copilot: approve. code-review: three findings, all
rejected; nothing changed.

rejected: code-review: a relative COPILOT_HOME is read from the companion's working folder: the companion runs in the workspace, as a write run's Copilot does, and how Copilot itself reads a relative COPILOT_HOME is not known

rejected: code-review: the fallback uses os.homedir(), not HOME or USERPROFILE from the passed env: the same point as in the plan review; every real caller passes the companion's own process.env, so both give the same folder

rejected: code-review: a COPILOT_HOME of spaces counts as set: Copilot gets the same value in a write run and its behaviour with it is not known; trimming could make the plugin read another folder than Copilot does
```
