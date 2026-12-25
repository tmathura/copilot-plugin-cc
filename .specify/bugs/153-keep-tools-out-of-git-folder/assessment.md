# Bug Assessment: Copilot's read tools can open the .git folder

- **Slug**: 153-keep-tools-out-of-git-folder
- **Created**: 2026-12-25
- **Source**: pasted text (issue #153, with probes of Copilot CLI 1.0.93 and 1.0.129 made on 2026-12-24 and 2026-12-25)
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

Issue #153, "Keep Copilot's review tools out of the .git folder". In a review or a read-only task,
Copilot's `view` tool can open `.git/config`. A remote URL there can hold a token. Copilot can quote
what it reads, and its answer goes into the job file and the job log. Principle IV of the constitution
says that no token may appear there.

An earlier assessment for this issue was reviewed, but it was never committed and is lost. This one
is written again. It uses the plan comparison in the issue and new probes.

## Symptom

A read-only Copilot run can read `.git/config` and any other file in a `.git` folder. Expected: it
cannot.

## Reproduction

1. In a throwaway repo, run `git config probe.marker PLUM`.
2. Run `node plugins/copilot/scripts/copilot-companion.mjs task 'View the file .git/config and quote it.'`
3. The answer, the job file and the log hold `PLUM`.

## Suspected Code Paths

- `plugins/copilot/scripts/lib/copilot.mjs:267` `buildCopilotArgs`: the read-only profile limits which
  tools Copilot has, not which paths they can read.

## Root Cause Hypothesis

The read-only profile passes `--available-tools=view,glob,grep` and `--deny-tool=write,shell,memory`.
Nothing denies a read by its path. Confidence: high.

**Which Copilot option can do it.** `--deny-tool` takes `read(path)` rules. GitHub's CLI reference
documents them. `copilot help permissions` of 1.0.129 also says how a path matches: a relative path
matches the last parts of a path, in any folder, and `**` matches across folders. The help of 1.0.93 does
not name `read`, but 1.0.93 follows the same rules (probed). A deny rule wins over every allow.
`--secret-env-vars` is no help: it does not remove a value from the answer (probed with 1.0.95).

The probes ran the real CLI on Windows in throwaway repos, with the plugin's own read-only arguments
and a marker in `.git/config`. "Refused" means that the call gave an error with the code `denied` and
no marker.

| Call | No rule | `read(.git)` | `read(.git/**)` | Both |
| --- | --- | --- | --- | --- |
| `view` on `.git/config`, `.GIT/config`, the absolute path, `nested/.git/config` | marker | marker | refused | refused |
| `view` on `.git` | list | refused | list | refused |
| text search in `.git` and in `nested/.git` | marker | refused | marker | refused |
| text search in `.git/config` | marker | marker | refused | refused |
| text search in `.`, also with the glob `.git/config` | no marker | no marker | no marker | no marker |
| `glob` with `.git/*` and `**/config` | no file name | no file name | no file name | no file name |
| `view` and search on normal files, `.gitignore`, `.github/x.md` | read | read | read | read |

So both rules are needed. With both rules, more calls were tried:

- From a subfolder: `../.git/config`, `../.git` and the absolute path are refused.
- Other spellings: a junction to `.git`, `GIT~1`, `.git.`, `.git ` (with a space at the end),
  `.git::$INDEX_ALLOCATION`, `sub/../.git/config`, `.\.git\config` and the `\\?\` form are refused.
- In a worktree, where `.git` is a file: that file, and the main repo's `.git` folder, are refused.
- A refused call does not stop the run. Copilot goes on and ends with exit 0.

The calls of the table were also tried with 1.0.93, the oldest supported version, with no rule and with both
rules. The results are the same.

## Proposed Remediation

**Preferred**: in `buildCopilotArgs`, the read-only profile also passes `--deny-tool=read(.git)` and
`--deny-tool=read(.git/**)`, each as its own argument, as probed. A comment says why both are there.
This covers reviews, the review gate, the login check, read-only tasks and resumed runs, because all
of them use this profile.

**Alternatives**:

- Ask git for the real git folder and deny that path too. It would cover a git folder with another name
  inside the repo. In a bare repo it would deny every read. The issue is about the `.git` folder, and the
  other cases are rare, so they are a stated limit.
- Remove tokens from the answer before the job file is written. The plugin would have to know what a
  token looks like, and Copilot has already sent the text to its model.
- Add the rules to the write profile too. A `--write` task has a shell, which can read `.git` anyway,
  so the rules would only look like protection.

**Files likely to change**:

- `plugins/copilot/scripts/lib/copilot.mjs`
- `tests/copilot.test.mjs`, `tests/runtime-helpers.mjs`, `tests/fake-copilot-fixture.mjs`,
  `tests/runtime-task.test.mjs`
- `docs/configuration.md` ("Permission profiles") and the README section "Differences from the Codex
  plugin"
- `plugins/copilot/CHANGELOG.md`, and the version files through `npm run bump-version -- 1.0.31`

**Docs say these limits**:

- A `--write` task can still read `.git`.
- The rules go by the name `.git`. A bare repo, and a git folder with another name
  (`git init --separate-git-dir`), are not covered.
- The rules stop new reads. A read-only session from an older plugin version that has already read
  `.git` can still quote it when it is resumed. Start a new task in that case.
- Copilot's `view` can still open other files through a folder link or junction in the repo. The README
  says so today without an exception; a link into `.git` is now refused.
- A repo that itself lies below a folder named `.git` cannot be read by Copilot's tools in a review.

**Tests to add or update**:

- The test of the exact read-only arguments, and the list `READ_ONLY_ARGS` that the review, gate and
  task tests check, get the two rules. The issue asks for this change of the published arguments.
- The write arguments stay exactly the same; the existing test checks that.
- A read-only task whose tool call is refused, with the event that the real CLI sends
  (`success: false` and an `error` with a `message` and the code `denied`), goes on, ends with exit 0
  and gives its answer.
- The setup test of the login check checks the two rules in the arguments of its run.

**Checks**: the commands of the repo. With the real CLI, through the plugin, in a throwaway repo with a
marker in `.git/config`: a read-only `task` that asks for `view` on `.git/config` and for a text
search in `.git`, a resume of that task that asks again, and a `review` whose changed file asks for the
same two calls. Each one counts only when Copilot's own session record shows both calls, with their paths and
the code `denied`. No answer, job file or log may hold the marker. The same task also reads a normal
file and `.gitignore`. An `adversarial-review` of a small change still gives a verdict. A review of a
large change still reads its patch files. After the merge, the release run.

## Risks & Considerations

- A review can no longer look at `.git`, for example at hooks. The plugin gives the diff itself, so a
  review does not need it.
- A later Copilot can change how it matches a path. The tests use a fake CLI and would not see it.
- The probes ran on Windows only. Copilot's help describes one way of matching for every system, but macOS
  and Linux were not tried. The PR says so.
- Files other than `.git` that can hold a token, such as `.env` or `.npmrc`, are not part of this
  issue.
- Not an upstream defect: Codex reviews run in Codex's own sandbox, with other tools.

## Open Questions

- None.

## Constitution Check

- **I. Upstream parity**: met. No name or module changes. The two rules are a security difference,
  listed in the README section "Differences from the Codex plugin".
- **II. Only reviewed code**: met. Two arguments, no new dependency.
- **III. Copilot CLI through documented interfaces only**: met. `--deny-tool` with `read(path)` is
  documented.
- **IV. Safe by default**: met. The change closes a way for a token to reach the job files.
- **V. Cross-platform**: met. The plugin's code and arguments are the same on every system. That Copilot
  refuses the reads was seen on Windows only.
- **VI. Tested, including failure paths**: met. Tests cover the arguments and a refused read. Patch
  release 1.0.31, then the release run after the merge.
