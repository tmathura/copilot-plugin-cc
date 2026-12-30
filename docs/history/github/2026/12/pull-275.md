---
kind: "pull"
number: 275
title: "[#115] Keep typed command text away from the shell"
state: "merged"
draft: false
labels: []
author: "tmathura"
created_at: "2026-12-25T09:01:04Z"
updated_at: "2026-12-25T09:26:55Z"
closed_at: "2026-12-25T09:22:33Z"
merged_at: "2026-12-25T09:22:33Z"
merge_commit: "6cab926d073ca41c4d0e063d08e83a4122312329"
head: "bugfix/115-stop-bash-expanding-arguments"
base: "main"
url: "https://github.com/tmathura/copilot-plugin-cc/pull/275"
headings: ["Problem","Change","Testing","Plan comparison","Review rounds","State"]
body_text: true
body_lines: [10,57]
version_set: "1.0.32"
release_runs: ["v1.0.32"]
---

# PR #275: [#115] Keep typed command text away from the shell

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T09:01:04Z, https://github.com/tmathura/copilot-plugin-cc/pull/275

## Problem
The command files put the text that a user types after `/copilot:status`, `result`, `cancel`, `review`, `adversarial-review` and `setup` on a shell command line, in double quotes or with no quotes. So bash could run a `$(...)` or a backtick in typed or pasted text, and it changed a `$VAR`. The rescue agent gave its request to the shell in the same way.

## Change
- Each of the six command files now hands the typed text to the companion on stdin, in a bash heredoc with a quoted end word. Bash expands nothing in it. The companion reads it with a new last option, `--args-stdin`. `status`, `result` and `cancel` name bash as their shell.
- The rescue agent and its runtime skill hand over the request in the same way.
- A new `UserPromptExpansion` hook, `scripts/typed-text-hook.mjs`, refuses text that would end the heredoc or the command block early: a line that is only the end word, and for `status`, `result` and `cancel` three backticks in a row. It also refuses an input that it cannot read.
- Typed option values that Claude puts on a command line itself (`--base` for the size check, `--model`, `--effort`) go in single quotes.
- README, architecture doc and changelog say so. This differs from the Codex plugin, for security, and the README lists it.

Contract changes: the new companion option `--args-stdin`, the new hook, and Git Bash as a requirement on Windows. This is a release, 1.0.32: a patch, because it is a fix and no command, flag or output changes.

## Testing
Locally on Windows, on the final code: `npm ci --include=dev`, `npm run build`, `npm test` (679 tests, 636 pass, 0 fail, 43 skipped), `npm run check-version` and `claude plugin validate .` all ended with exit 0. In an earlier run, at the same time as the build, one test that this PR does not touch (`tests/state.test.mjs`, a 200 ms lock limit) failed once; it passed in each later run.

New tests run the real text of each command file in bash, with a stand-in companion and with the fake Copilot CLI.

Tried in Claude Code 2.1.358 with Copilot CLI 1.0.129, by the session that wrote the change:
- `/copilot:status $(>marker)`: no marker file, and the answer names no job `$(>marker)`.
- `/copilot:status` with a line that is the end word and a command after it, and with three backticks inside a line: refused by the hook, with the reason.
- `/copilot:status` with no text: the job table.
- `/copilot:adversarial-review --wait` and `/copilot:rescue --wait` with `$(touch marker)` in the text: no marker file, and Copilot's answer quotes the text as it was typed.
- `/copilot:setup` with `$(touch marker)`, and `/copilot:review --wait`: no marker file, and both work.
- A paste of 31 lines in an interactive session, with a small test plugin that uses the same form: the hook and the command both got the whole text.

CI runs the tests on Ubuntu and Windows.

Not checked: macOS; Windows without Git Bash; a real background review; the case where the hook does not run and the permission checks are off (the README states this limit).

## Plan comparison

- **All three plans agree** (Claude, Codex, Copilot): the shell must not see the typed text as code, all six command files change, the companion gets one new input option, and a test runs the text end to end with the fake Copilot CLI. The rescue agent and its skill change too.
- **They differ on the transport.** Copilot: Claude writes the text to a file, and the companion reads it with `--args-file`. Codex: a new `UserPromptExpansion` hook writes that file. Claude: a heredoc with a quoted end word, read from stdin. Taken: the heredoc. It needs no file and no cleanup, `status`, `result` and `cancel` still run at once, and a test with Claude Code 2.1.358 showed the text arriving unchanged. From Codex's plan comes the hook, but only as a check: it refuses text that would end the heredoc or the command block early.
- **#111 stays its own ticket.** Codex and Copilot also change the companion's splitter here. The issue asks for one transport, which this is; what the splitter does to backslashes and quotes is #111. The rescue request no longer goes through the splitter.
- **Plan review:** 5 rounds. Codex and Copilot found that pasted text could end the heredoc early, so the hook was added. They also led to single quotes for typed option values, and to a size check that is skipped for an unsafe base name. Copilot approves. Rejected: moving rescue to #111 (Codex; it has the same defect), stopping every command when the hook does not run (Codex and Copilot; stated limit), code around what a model writes in its own command (Copilot; the plugin has no place for it), the new option name in a direct call (Codex; every option takes its name), an end word with spaces around it passes (Codex; refusing it is the safe side), open stdin at a rescue with only `--resume` (Codex; same as on `main`, and Claude's Bash tool gives an empty stdin).

  loop ended: no finding changed a requirement or a contract

Options dropped after planning: `exec` before the command, and `; exit` after the heredoc start, as a stop after the end word (Claude Code's permission check refuses both).

## Review rounds
Review round (`code-review`, Codex, Copilot): 2 rounds, last result Codex `needs-attention` with its one finding rejected, Copilot `approve`, `code-review` 2 findings fixed, ended because no finding changed a requirement or a contract. Rejected findings: Codex: setup loses the backslashes of a quoted `--cwd` path that the user types: setup documents no typed `--cwd`, and what the splitter does to backslashes is #111, the next ticket.
PR review: 1 round, Copilot: no open issues; CodeRabbit: one finding that it could not confirm itself. Rejected findings: CodeRabbit: the hook order against the command block is not established: it was tried in Claude Code 2.1.358, and the hook refused the text before the block ran.

## State
The work is complete. The companion's own splitter still uses up quotes and backslashes in the typed text of the six commands; that is #111, which comes next. When the hook does not run, only Claude Code's own permission check stops a text that ends the heredoc early; the README states this limit.

Closes #115

***

**Comment** by `coderabbitai[bot]`, 2026-12-25T09:01:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#issuecomment-8061703566

<!-- coderabbit-ai-generated:v1 -->

<!-- This is an auto-generated comment: summarize by coderabbit.ai -->
<strong>Merge Risk:</strong> <strong><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/risk-low-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Low</strong> · up to <code>c01b0</code> · assessed changes only

<!-- final_review_risk_start -->
<!-- final_review_risk_label
**Merge Risk:** **🔵 Low** · up to `c01b0`
-->
<!-- final_review_risk_coverage:{"sourceCommitId":"c01b0d31da1ef3fe56c624f8a81bd19a42ba159f","coveredCommitId":"c01b0d31da1ef3fe56c624f8a81bd19a42ba159f","kind":"reviewed","pathFiltersExcludedFiles":true} -->

Path filters excluded changed files. This rating applies only to the assessed changes.
<!-- final_review_risk_end -->
<!-- walkthrough_start -->

<details>
<summary><strong>Walkthrough</strong></summary>
<dl>
<dd>
<br>

The six Copilot command files and the rescue instructions now pass typed text through quoted heredocs. The companion reads command text from stdin, and a new hook checks selected inputs for heredoc or shell-block termination. Documentation and tests cover the transport, checks, and Windows Git Bash requirement.

**Changes: Typed command and rescue text**

|Layer / File(s)|Summary|
|:---|:---|
|**Specify transport and checks** <br> `.specify/specs/115-typed-text-stays-text/*`|The specification documents heredoc transport, the `--args-stdin` contract, hook refusal cases, platform requirements, and acceptance scenarios.|
|**Pass command and rescue text through stdin** <br> `plugins/copilot/commands/*`, `plugins/copilot/agents/copilot-rescue.md`, `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`, `plugins/copilot/scripts/copilot-companion.mjs`, `tests/commands.test.mjs`, `tests/runtime-setup.test.mjs`, `tests/runtime-typed-arguments.test.mjs`|The command and rescue instructions use quoted heredocs. The companion reads typed command text from stdin when `--args-stdin` is enabled. Tests check text forwarding, argument parsing, and rescue requests. README and changelog entries describe the transport and its stated limits; package and plugin versions change to `1.0.32`.|
|**Check typed text before command execution** <br> `plugins/copilot/hooks/hooks.json`, `plugins/copilot/scripts/typed-text-hook.mjs`, `tests/runtime-typed-arguments.test.mjs`, `docs/architecture.md`|A `UserPromptExpansion` hook checks for heredoc end words and, for status, result, and cancel, triple backticks. Hook tests and architecture documentation cover its behavior.|

<!-- change_assessment_start -->


**Estimated code review effort:** 3 (Moderate) | ~25 minutes

<!-- change_assessment_commit:"c01b0d31da1ef3fe56c624f8a81bd19a42ba159f" -->
<!-- change_assessment_priority:{"version":1,"urgency":"p2","manual":false} -->
**Change:** Bug fix · **Severity of issue fixed:** Medium
<!-- change_assessment_end -->

### Sequence Diagram(s)

```mermaid
sequenceDiagram
  ClaudeCode->>TypedTextHook: Send command name and typed text
  alt Text passes checks
    TypedTextHook-->>ClaudeCode: Allow command
    ClaudeCode->>CopilotCommand: Run with quoted-heredoc text
    CopilotCommand->>CopilotCompanion: Send text on stdin with --args-stdin
    CopilotCompanion->>CopilotCLI: Pass parsed command arguments
  else Text matches a refusal condition
    TypedTextHook-->>ClaudeCode: Refuse command with reason
  end
```

</dd>
</dl>
</details>

<!-- walkthrough_end -->
<!-- pre_merge_checks_walkthrough_start -->

<details>
<summary><strong>Pre-merge checks: <sup><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-counter-passed-14-v2.svg" width="14" height="14" align="middle" alt="Passed" title="Passed"></picture></sup> 4</strong></summary>
<dl>
<dd>
<br>

| Check | Explanation |
| :- | :- |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Title check | The title "[`#115`] Keep typed command text away from the shell" names the main change. The PR routes typed text from the six Copilot slash commands and the rescue agent through stdin with a quoted here… |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Linked Issues check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Out of Scope Changes check | Details from the previous assessment are unavailable. |
| ![Passed](https://storage.googleapis.com/coderabbit_public_assets/pre-merge-checks-passed.svg)&nbsp;Description Check | Check skipped - CodeRabbit’s high-level summary is enabled. |

<details>
<summary><strong>Full details: Title check</strong></summary>
<dl>
<dd>
<br>

**Explanation**

The title "[`#115`] Keep typed command text away from the shell" names the main change. The PR routes typed text from the six Copilot slash commands and the rescue agent through stdin with a quoted heredoc and the new --args-stdin option, instead of placing it on a shell command line. A UserPromptExpansion hook also refuses text that could end the heredoc early. The title is specific, short, and matches the linked issue `#115` and the raw summary. It includes an issue number prefix, which is a minor style point and does not affect relevance.

</dd>
</dl>
</details>

</dd>
</dl>
</details>

<!-- pre_merge_checks_walkthrough_end -->
<!-- tips_start -->



Thanks for using [CodeRabbit](https://coderabbit.ai?utm_source=oss&utm_medium=github&utm_campaign=tmathura/copilot-plugin-cc&utm_content=275)! It's free for OSS, and your support helps us grow. If you like it, consider giving us a shout-out.

<details>
<summary><strong>Share</strong></summary>
<dl>
<dd>
<br>

- [X](https://twitter.com/intent/tweet?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A&url=https%3A//coderabbit.ai)
- [Mastodon](https://mastodon.social/share?text=I%20just%20used%20%40coderabbitai%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20the%20proprietary%20code.%20Check%20it%20out%3A%20https%3A%2F%2Fcoderabbit.ai)
- [Reddit](https://www.reddit.com/submit?title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&text=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code.%20Check%20it%20out%3A%20https%3A//coderabbit.ai)
- [LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fcoderabbit.ai&mini=true&title=Great%20tool%20for%20code%20review%20-%20CodeRabbit&summary=I%20just%20used%20CodeRabbit%20for%20my%20code%20review%2C%20and%20it%27s%20fantastic%21%20It%27s%20free%20for%20OSS%20and%20offers%20a%20free%20trial%20for%20proprietary%20code)

</dd>
</dl>
</details>

<!-- tips_end -->



<!-- internal state start -->


<!-- [left out: 29084 characters of encoded text] -->

<!-- internal state end -->

***

**Comment** by `tmathura`, 2026-12-25T09:11:55Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#issuecomment-8061933573

@coderabbitai review

***

**Comment** by `tmathura`, 2026-12-25T09:22:12Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#issuecomment-8062152169

On the CodeRabbit finding on `plugins/copilot/commands/cancel.md` (the hook order is not established): rejected. The order was tried in Claude Code 2.1.358. `/copilot:status` with the lines `a`, `COPILOT_ARGUMENTS` and `touch marker` was answered with "UserPromptExpansion operation blocked by hook" and the reason, the command block did not run, and no file `marker` was made. The result is under "Testing" in the PR text, and research.md §5 of the spec folder has the first try. The README states what is left when the hook does not run.

***

**Comment** by `tmathura`, 2026-12-25T09:26:54Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#issuecomment-8062252898

Release run v1.0.32

On Windows, on the merge commit 6cab926, with Copilot CLI 1.0.129.

| Step | Result | Note |
| --- | --- | --- |
| 1 `/copilot:setup` | pass | Ready, login checked, review gate off |
| 2 `/copilot:review --wait` | pass | Gave a review; the repo is unchanged |
| 3 `/copilot:adversarial-review --wait` | pass | Verdict approve; the repo is unchanged |
| 4 Background `task --write`, `status`, `result` | pass | The job completed, `result` shows its output, and only the named file changed |
| 5 Background task, then `cancel` | pass | `cancel` ended with exit 0, the job is `cancelled`, and both processes are gone |
| 6 Stop hook with a planted bug | pass | Blocked; the reason names `add` returning `a - b` |
| 7 Stop hook after the fix | pass | A new review ran and did not block |
| 8 `setup --disable-review-gate` | pass | `setup --json` shows the gate off |
| 9 CI on the merge commit | pass | [Run 51762298591](https://github.com/tmathura/copilot-plugin-cc/actions/runs/51762298591) ended with success |

Steps 1 to 3 ran at the same time.

***

**Review (COMMENTED, on commit `c01b0d31da1ef3fe56c624f8a81bd19a42ba159f`)** by `copilot-pull-request-reviewer[bot]`, 2026-12-25T09:04:53Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#pullrequestreview-6506170445

<!-- ccr-overview-v2 -->

### 🔵 Needs a closer look

The security boundary depends on Claude Code hook ordering and shell-block parsing, requiring human validation across supported versions and platforms beyond the author-reported Windows coverage.

**No open issues** 🎉

<details>
<summary><strong>What changed in this PR</strong></summary>

Addresses #115 by keeping typed command text out of shell interpretation in the Copilot plugin. Companion text-splitting changes remain scoped to #111.

**Changes:**
- Passes command arguments and rescue requests through quoted heredocs and stdin.
- Adds a hook rejecting text that could terminate the transport early.
- Adds regression tests, documents limitations and Git Bash requirements, and updates versions to 1.0.32.

| File | Description |
| ---- | ----------- |
| `tests/​runtime-typed-arguments.test.mjs` | Tests transport safety, hook rejection, and rescue forwarding. |
| `tests/​runtime-setup.test.mjs` | Updates setup transport assertions. |
| `tests/​commands.test.mjs` | Checks heredocs and option quoting. |
| `README.md` | Documents security behavior and compatibility limits. |
| `plugins/​copilot/​skills/​copilot-cli-runtime/​SKILL.md` | Specifies safe rescue forwarding. |
| `plugins/​copilot/​scripts/​typed-text-hook.mjs` | Rejects transport-breaking input. |
| `plugins/​copilot/​scripts/​copilot-companion.mjs` | Adds `--args-stdin` support. |
| `plugins/​copilot/​hooks/​hooks.json` | Registers the input-validation hook. |
| `plugins/​copilot/​commands/​status.md` | Uses bash and stdin transport. |
| `plugins/​copilot/​commands/​setup.md` | Moves setup arguments to stdin. |
| `plugins/​copilot/​commands/​review.md` | Uses stdin and safer base quoting. |
| `plugins/​copilot/​commands/​result.md` | Uses bash and stdin transport. |
| `plugins/​copilot/​commands/​cancel.md` | Uses bash and stdin transport. |
| `plugins/​copilot/​commands/​adversarial-review.md` | Uses stdin and safer base quoting. |
| `plugins/​copilot/​CHANGELOG.md` | Records the security patch. |
| `plugins/​copilot/​agents/​copilot-rescue.md` | Defines safe request and option forwarding. |
| `plugins/​copilot/​.claude-plugin/​plugin.json` | Updates plugin version to 1.0.32. |
| `package.json` | Updates package version to 1.0.32. |
| `package-lock.json` | Synchronizes package versions. |
| `docs/​architecture.md` | Describes stdin transport and validation. |
| `.specify/​specs/​115-typed-text-stays-text/​tasks.md` | Records implementation and verification tasks. |
| `.specify/​specs/​115-typed-text-stays-text/​spec.md` | Defines requirements and accepted limits. |
| `.specify/​specs/​115-typed-text-stays-text/​review.html` | Provides a spec review companion. |
| `.specify/​specs/​115-typed-text-stays-text/​research.md` | Records transport decisions and observations. |
| `.specify/​specs/​115-typed-text-stays-text/​quickstart.md` | Documents manual verification scenarios. |
| `.specify/​specs/​115-typed-text-stays-text/​plan.md` | Describes the implementation approach. |
| `.specify/​specs/​115-typed-text-stays-text/​contracts/​typed-arguments.md` | Defines transport and hook contracts. |
| `.specify/​specs/​115-typed-text-stays-text/​checklists/​requirements.md` | Records specification quality checks. |
| `.claude-plugin/​marketplace.json` | Updates marketplace versions to 1.0.32. |
</details>

<sub>Review effort: Balanced</sub>

***

**Review (COMMENTED, on commit `c01b0d31da1ef3fe56c624f8a81bd19a42ba159f`)** by `coderabbitai[bot]`, 2026-12-25T09:21:32Z, https://github.com/tmathura/copilot-plugin-cc/pull/275#pullrequestreview-6506271253

<!-- coderabbit-ai-generated:v1 -->

<!-- actionable-findings-layout:v1 -->

## Review comments

#### Inline Comments

<dl><dd>

<details>
<summary>&nbsp;&nbsp;<sub><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /><img width="136" height="16" alt="Additional comments" src="https://storage.googleapis.com/coderabbit_public_assets/review-finding-badges-v1/compact-v1/additional-comments.svg" /></picture></sub> · 1</summary><blockquote>

<details>
<summary>plugins/copilot/commands/cancel.md: 1</summary><blockquote>
<dl>
<dd>
<br>

`9-12`: **<picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/major-16.svg" width="16" height="16" align="absmiddle" alt=""></picture> Major** · **Security & Privacy** · **<picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/shield-plus-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/shield-plus.svg" width="16" height="16" align="absmiddle" alt=""></picture> Detected with Advanced Tier**

⚠️ **Verification inconclusive**
Automated verification could not confirm or refute this security finding. Please review manually.

<!-- cr-reachability -->

**Injection**

**Reachability:** External  
**CWE:** [CWE-78](https://cwe.mitre.org/data/definitions/78.html) — Improper Neutralization of Special Elements used in an OS Command ('OS Command Injection')

**The guard against heredoc breakout depends on hook ordering that is not established.**

<!-- cr-comment:v1:28df3fa71600fb974ae765af -->

</dd>
</dl>
</blockquote></details>

</blockquote></details>

</dd></dl>

<h6>
<details>
<summary><picture><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/info.svg" width="12" height="12" align="absmiddle" alt=""></picture> Review info</summary>
<dl>
<dd>
<br>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/cog.svg" width="16" height="16" align="absmiddle" alt=""></picture> Run configuration</summary>
<dl>
<dd>
<br>

- **Source mode**: Auto
- **Repository**: Unavailable
- **Branch**: Unavailable
- **File**: No configuration file from this repository applied
- **Commit**: Unavailable
- **Layers**: Organization UI
- **Review profile**: CHILL
- **Plan**: Advanced
- **Run ID**: `4a211f7a-5672-4fe3-87ec-37f2e889ea10`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/git-commit-horizontal.svg" width="16" height="16" align="absmiddle" alt=""></picture> Commits</summary>
<dl>
<dd>
<br>

Reviewing files that changed from the base of the PR and between 8b992ba9d22f692394f278b093069e9fd1ecb16e and c01b0d31da1ef3fe56c624f8a81bd19a42ba159f.

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-minus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files ignored due to path filters: 1</summary>
<dl>
<dd>
<br>

* `package-lock.json` is excluded by `!**/package-lock.json`

</dd>
</dl>
</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner-dark.svg"><img src="https://storage.googleapis.com/coderabbit_public_assets/review-comment-icons-v1/file-plus-corner.svg" width="16" height="16" align="absmiddle" alt=""></picture> Files selected for processing: 28</summary>
<dl>
<dd>
<br>

* `.claude-plugin/marketplace.json`
* `.specify/specs/115-typed-text-stays-text/checklists/requirements.md`
* `.specify/specs/115-typed-text-stays-text/contracts/typed-arguments.md`
* `.specify/specs/115-typed-text-stays-text/plan.md`
* `.specify/specs/115-typed-text-stays-text/quickstart.md`
* `.specify/specs/115-typed-text-stays-text/research.md`
* `.specify/specs/115-typed-text-stays-text/review.html`
* `.specify/specs/115-typed-text-stays-text/spec.md`
* `.specify/specs/115-typed-text-stays-text/tasks.md`
* `README.md`
* `docs/architecture.md`
* `package.json`
* `plugins/copilot/.claude-plugin/plugin.json`
* `plugins/copilot/CHANGELOG.md`
* `plugins/copilot/agents/copilot-rescue.md`
* `plugins/copilot/commands/adversarial-review.md`
* `plugins/copilot/commands/cancel.md`
* `plugins/copilot/commands/result.md`
* `plugins/copilot/commands/review.md`
* `plugins/copilot/commands/setup.md`
* `plugins/copilot/commands/status.md`
* `plugins/copilot/hooks/hooks.json`
* `plugins/copilot/scripts/copilot-companion.mjs`
* `plugins/copilot/scripts/typed-text-hook.mjs`
* `plugins/copilot/skills/copilot-cli-runtime/SKILL.md`
* `tests/commands.test.mjs`
* `tests/runtime-setup.test.mjs`
* `tests/runtime-typed-arguments.test.mjs`

</dd>
</dl>
</details>

**Included review availability:** This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review.

</dd>
</dl>
</details>
</h6>

<!-- This is an auto-generated comment by CodeRabbit for review status -->

<!-- coderabbit-review-publication v1 publication=3bc5fa76-b6ef-4dfd-8c5e-e681676a1ab5 attempt=3ff454ff-29dc-4853-b571-76bcb61afaa6 batch=1/1 -->
