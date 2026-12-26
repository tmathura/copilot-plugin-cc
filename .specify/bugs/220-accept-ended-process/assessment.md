# Bug Assessment: A cancel fails on a Windows that is not in English

- **Slug**: 220-accept-ended-process
- **Created**: 2026-12-25
- **Source**: pasted text (issue #220)
- **Verdict**: valid
- **Severity**: medium. On such a computer, the cancel of a job whose process has ended gives an error, and the job keeps its pid.

## Report (summarized)

`taskkill` answers in the language of the system. `looksLikeMissingProcessMessage` knows only English texts, so a process that has already
ended counts as one that could not be stopped.

## Reproduction

`terminateProcessTree(999999, { platform: "win32", ... })` with a simulated answer, exit code 128 and the text
`FEHLER: Der Prozess "999999" wurde nicht gefunden.`, throws. On an English Windows, `taskkill /PID 999999 /T /F` gives exit code 128 and
`ERROR: The process "999999" not found.` (tried on 2026-12-25). No system in another language was tried.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/process.mjs`, `terminateProcessTree`: the branch for an answer that names no process.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: in that branch, the answer also counts as "already ended" when all of these are true:

- the exit code is 128;
- the only number in the answer is the pid that was asked for, so it names no other process, in any language;
- the process with that pid is gone (`isAlive`).

The check of the English text stays as it is, so nothing changes on an English Windows. An answer that names other processes takes the present path: each one is checked.

**Alternatives**: the exit code alone. `taskkill` gives 128 also when it could not stop a child. A list of texts for each language: it is
never complete.

**Files likely to change**: `plugins/copilot/scripts/lib/process.mjs`, `tests/process.test.mjs`, `README.md` ("Differences from the Codex
plugin"), `plugins/copilot/CHANGELOG.md` and the version files (1.0.53, patch).

**Tests to add** in `tests/process.test.mjs`, all with a simulated `taskkill`:

- The German answer with exit code 128 and an ended process: no error, `delivered` is false.
- The same answer, but the process is alive: an error with the text of `taskkill`.
- A German answer that also holds the number of another process, with the root gone: an error.
- The German answer for an ended process, but with exit code 1: an error with the text of `taskkill`.
- Exit code 128 with no text, and with a longer number that holds the pid (`12345` for `1234`): an error.
- The present test with exit code 1 ("Zugriff verweigert") stays an error.

## Risks & Considerations

- The German text is made up from the known form of the answer. A real Windows in another language was not tried.
- A system could write the pid with other digits or with a separator. Then the answer stays an error, as today.
- The word `PID` in the lines about children is taken to be the same in each language. That is so today.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect. The README names the difference.
- II. Only reviewed code: met, the normal review loops run. The fix is written in this repo.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. A process that still runs stays an error.
- V. Cross-platform: met. Only the Windows branch changes.
- VI. Tested: met.

## Open Questions

None.
