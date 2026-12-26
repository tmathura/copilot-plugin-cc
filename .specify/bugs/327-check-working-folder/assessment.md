# Bug Assessment: A --cwd folder that does not exist gives a wrong answer

- **Slug**: 327-check-working-folder
- **Created**: 2026-12-26
- **Source**: pasted text (issue #327)
- **Verdict**: valid
- **Severity**: medium. It needs a mistake in the folder name, but a `task --write` can then change files in another repo.

## Report (summarized)

`resolveCommandCwd` makes the path of `--cwd` absolute and does not look at it. A folder that does not exist then gives another error for
each command, or none.

## Reproduction

Tried on 2026-12-26 on Windows, on `main` (1.0.46), from the root of a git repo, with `--cwd no-such-folder`:

- `review`: `git is not installed. Install Git and retry.`, exit code 1;
- `setup`: node, npm and copilot are "not found", exit code 0;
- `status`: "No jobs recorded yet.", exit code 0;
- `task`: Copilot runs in the repo around the missing folder, exit code 0.

Expected: an error that names the folder, exit code 1, no Copilot, nothing saved.

## Suspected Code Paths

- `plugins/copilot/scripts/copilot-companion.mjs`, `resolveCommandCwd`: every command gets its folder here, also through
  `resolveCommandWorkspace`.
- `runCommand` in `lib/process.mjs`: a program that is started in a missing folder fails with `ENOENT`, the same code as a missing program.
- `findGitMarkerRoot` in `lib/workspace.mjs`: it looks for `.git` from the missing folder upwards, so it finds the repo around it.

## Root Cause Hypothesis

As above. Confidence: high.

## Proposed Remediation

**Preferred**: with a `--cwd`, `resolveCommandCwd` looks at the resolved path with `fs.statSync`. When the path does not exist
(`ENOENT` or `ENOTDIR`) or is not a folder, it throws `The --cwd folder does not exist or is not a folder: <absolute path>`. `main` already prints such an error and ends with
exit code 1. One text covers a missing path and a file, because the repair is the same.

Each command calls `resolveCommandCwd` before it reads a prompt file, saves something or starts a program. So one check covers all of them,
also `result`, `cancel` and `task-resume-candidate`. `setup` first refuses two options that exclude each other. That also ends with an error.

The worker of a background task does not make this check: `handleTaskWorker` calls `resolveWorkspaceRoot(options.cwd ?? process.cwd())` in place
of `resolveCommandWorkspace`. The launcher checked the folder already, and gives the worker an absolute path. When the folder goes away in
between, an error at this place would leave the job `queued` for good. The worker then finds the job and runs it, as today.

- A call without `--cwd` is not checked: it works as before.
- An empty value, such as `--cwd=`, still means the current folder, as today. The issue does not ask for another rule.
- A relative path is still resolved from the current folder.
- `~` is not expanded. The error shows the path that the plugin used, so the user sees why it fails.
- A folder that cannot be read gives the error of the system, which names the path.

**What changes for a deleted folder**: `status`, `result` and `cancel` with `--cwd <a deleted subfolder>` found the jobs of the repo around it.
Now they stop with the error, and the user gives the root of the repo. The hooks do not use `--cwd`, so a session whose folder was deleted
works as before.

**Alternatives**:

- Two error texts, one for a missing path and one for a file (Copilot). Not needed: the path in the error shows which one it is.
- A check in each command. It is the same check many times.
- The check before every other check of the options (Codex). Not needed: those stop with an error too, and nothing runs.

**Files likely to change**: `plugins/copilot/scripts/copilot-companion.mjs`, `tests/runtime-setup.test.mjs`, `README.md` (the `--cwd` sentence
and "Differences from the Codex plugin"), `docs/companion-cli.md` (the `--cwd` sentence), `plugins/copilot/CHANGELOG.md` and the version files (1.0.63, patch).

**Tests to add**, in one table: `review`, `adversarial-review`, `setup --enable-review-gate`, `status`, `result`, `cancel`, `task-resume-candidate`, `task --write` and
`task --background`, each with a missing folder and with a file, from the root of a repo:

- exit code 1, nothing on stdout, and an error that names the path;
- the fake Copilot was not started, also not for its version;
- the plugin data folder holds nothing new.

More tests:

- in the same table, for `status`: `-C` with a missing folder, and a path below a file;
- `task --prompt-file` with a missing file and a missing `--cwd` folder: the error is the one on `--cwd`;
- a relative `--cwd` to a folder that exists works, and an empty `--cwd=` still means the current folder;
- a worker that is started in the root of the repo, with a `--cwd` subfolder that is gone and is also the folder in the request: the job ends
  as `completed`, and Copilot ran once, in the root.

The present tests stay as they are.

## Risks & Considerations

- A script that passes a missing folder to `status` or `setup` got exit code 0 and now gets 1. That is what the issue asks for.
- A folder that goes away before the worker starts makes that start fail. The launch then marks the job as failed, as today.

## Constitution Check

- I. Upstream parity: met. Upstream has the same defect (read in its version 1.0.6). The README names the difference.
- II. Only reviewed code: met, the normal review loops run.
- III. Copilot CLI through documented interfaces only: does not apply. The Copilot call does not change.
- IV. Safe by default: met. A task can no longer run in a repo that the user did not name.
- V. Cross-platform: met. A path below a file gives `ENOTDIR` on Linux and macOS and `ENOENT` on Windows. Both are covered.
- VI. Tested: met.

## Open Questions

None.
