---
kind: "issue"
number: 9
title: "Add /copilot:review and /copilot:adversarial-review"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:51Z"
updated_at: "2026-10-13T20:02:47Z"
closed_at: "2026-10-09T05:00:47Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/9"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,37]
---

# Issue #9: Add /copilot:review and /copilot:adversarial-review

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/9

## Problem
`/copilot:review` and `/copilot:adversarial-review` do not exist. Reviews must never change the target repository or any remote, and Copilot's own controls must enforce this, not words in the prompt (constitution Principle IV).

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
Both review commands work like upstream: working-tree and branch targets, `--base`, `--wait` and `--background`, and focus text for the adversarial review. They use the read-only profile. The repository is byte for byte the same afterwards.

## Solution requirements
- Do `tasks.md` Phase 5, tasks T049 to T059, including T053b.
- `/copilot:review` sends Copilot's `/review` slash command with the inline context (new `prompts/review.md`).
- `prompts/adversarial-review.md` gets an `{{OUTPUT_SCHEMA}}` block. `parseStructuredOutput` accepts one code fence. `validateReviewOutput` checks the result against the schema and fails the job when it does not match.
- Above the inline limit, write the exact patches to a folder for the run, pass it with `--add-dir`, and delete it after the run.
- A review refuses or stops in the two cases of `research.md` §3.
- Port the review commands, the schema and `skills/copilot-result-handling`. The size-estimate git commands in the two command files get `--no-optional-locks -c core.fsmonitor=false`, and the diffs also `--no-textconv` (`research.md` §4b); `tests/commands.test.mjs` checks it.

## Acceptance criteria
- [ ] Tests: a write attempt is blocked and no file changes; the read-only arguments and environment are used, even with `--write`; both refusal cases.
- [ ] Tests: broken JSON, and valid JSON with the wrong shape, both fail the job.
- [ ] Tests: the patch folder holds the exact patches for a deleted file, for different staged and unstaged versions, and for a branch with unrelated local edits.
- [ ] Manual: a repository hook in `.github/hooks/` does not run during a review.
- [ ] `claude plugin validate .`, `npm run build` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/
