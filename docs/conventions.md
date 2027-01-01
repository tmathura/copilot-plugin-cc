# Conventions

How to write code, tests, docs and commands in this repo. The
[constitution](../.specify/memory/constitution.md) wins if this file disagrees with it.

## Size of a change

Write the least that does the whole job, in code, docs and workflow files. Add no option, file, heading or
placeholder for later. (Source: memory, 2026-10-08.)

## Code

Match the style of the upstream file you port. Upstream codex-plugin-cc has no style guide. Its code
shows these rules:

- ESM `.mjs` files, for the plugin and for the Node tools of the repo (constitution, Principle V, says which
  runtimes the repo tooling can use). Imports use the `node:` prefix: built-ins first, then a blank line, then local
  files (`scripts/lib/git.mjs`).
- Double quotes, semicolons, 2-space indent, LF line endings.
- Small functions with named exports. Helpers stay private to their module. A second caller is a reason to
  export one: reuse comes before new code, and code that mirrors upstream keeps its module boundaries
  (constitution, "Development workflow").
- Collaborators come in through an `options` argument, so that tests can replace them, as
  `runCommandImpl` and `killImpl` do in `scripts/lib/process.mjs`.
- Functions return a result object (`{ status, stdout, stderr, error }`). A `*Checked` version throws
  instead (`runCommandChecked` in `scripts/lib/process.mjs`).
- Error text says what failed, like `formatCommandFailure` in `scripts/lib/process.mjs`. Where the
  plugin knows the fix, the error also says what to do next.

Where this repo is different from upstream:

- Start child processes with an argument array and no shell. Upstream `scripts/lib/process.mjs` uses a
  shell on Windows. This repo does not (constitution, Principle IV).
- No runtime dependencies.
- Rename `codex` to `copilot` in names.

### Comments

Write a comment only to say why the code is the way it is, when the code cannot show it. Do not
describe what the code does. Do not put ticket or spec ids in comments; they belong in commits and
PRs. The exception is the notice that a file was changed from upstream, which the license requires.

Before:

```js
// Call git without a shell (#12, see spec 003) - loops over args and passes them to spawnSync
```

After:

```js
// Repository-derived arguments must never pass through a shell.
```

## Tests

- A behaviour change comes with its tests in the same PR.
- Run tests with `node --test tests/*.test.mjs` and `node:assert/strict`. Node 22 expands the glob
  itself, so this works on Windows too.
- Use the fake `copilot` CLI of `tests/fake-copilot-fixture.mjs`, and the helpers of `tests/helpers.mjs` for
  temp folders and git repos.
- Cover the failure paths in the constitution, Principle VI.
- Tests do not use the network or a real login.
- Tests do not wait with a fixed sleep. Poll for the condition, with a time limit.
- Name a test file after the module or the behaviour it covers.

### Run a part of the tests

```bash
node --test tests/git.test.mjs                                          # one file
node --test --test-name-pattern="untracked" tests/git.test.mjs          # the tests with this in their name
npm run test:short                                                      # all, with a short report
```

### The fake Copilot

`tests/fake-copilot-fixture.mjs` writes a `copilot` program to a temp folder, and `buildEnv` puts that folder
first on the `PATH`. The program answers as the real CLI does, without a network or a login.

- The second argument of `installFakeCopilot(binDir, behavior)` chooses what it does: `ok`, `fail`,
  `hang`, `not-logged-in` and others. `FAKE_COPILOT_BEHAVIOR` in the environment of one run wins over it. The
  comment in that file lists every behaviour and every `FAKE_COPILOT_*` variable.
- It records each run: the arguments, the environment, the prompt, the working folder and the files of each
  `--add-dir` folder. It does not list the files of the working folder, which Copilot can read too.
  `readFakeCopilotRuns` gives the records to the test.

### The helpers

- `tests/helpers.mjs`: a temp folder, a git repo, `run` for a program. A failed test shows how its last
  commands ended, with their output. For a child of `spawn` with pipes, call `noteChild`.
- `tests/runtime-helpers.mjs`: whole runs of the companion against the fake Copilot. `setUpTasks` gives a
  data folder and a `companion(args)` function, `runReview` runs one review, `setUpGate` gives a repo with the
  review gate on, `readJobs` reads the job list, and `waitFor` polls for a condition with a time limit.

## Docs

- Each fact lives in one file. Other files link to it. In a spec folder, they link to it or cite its
  id; the constitution ("Implementation-to-Spec Consistency") says which copies are allowed.
- Operating steps go in `docs/operations.md`, not in a spec. A spec states the behaviour that a
  feature needs.
- Change the docs in the same PR as the behaviour.
- Write plainly, in the style of ASD-STE100: short sentences, one idea in each, everyday words. Keep
  code names exactly as they are.
- Draw diagrams as Mermaid blocks.

## Commands

The command files (`plugins/copilot/commands/*.md`) copy upstream `plugins/codex/commands/*.md`. They
are the contract for each command: its arguments, its flags and what it prints. When a command must
be different from upstream, add one row with its reason to the table in the README section "Differences
from the Codex plugin", and put the details in the doc that the row links to.
