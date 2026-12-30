---
kind: "issue"
number: 59
title: "Add Spec Kit bug notes for the bugs fixed before the bug extension"
state: "closed"
state_reason: "completed"
labels: ["documentation"]
author: "tmathura"
created_at: "2026-10-13T17:25:16Z"
updated_at: "2026-10-13T19:50:27Z"
closed_at: "2026-10-13T19:50:27Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/59"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Constitution Check"]
body_text: true
body_lines: [10,73]
---

# Issue #59: Add Spec Kit bug notes for the bugs fixed before the bug extension

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-13T17:25:16Z, https://github.com/tmathura/copilot-plugin-cc/issues/59

## Problem

The Spec Kit `bug` extension came in with #53 (PR #54). Since then, each plugin defect is planned with `/speckit-bug-assess`, and its notes (`.specify/bugs/<slug>/assessment.md`, `fix.md`, `test.md`) are committed with the fix. Twelve bugs were fixed before that, so their reasoning lives only in issues and PR bodies, not in the repo:

| Bug | PR |
| --- | --- |
| #16 | #27 |
| #17 | #38 |
| #18 | #41 |
| #22 | #46 |
| #25 | #43 |
| #28 | #39 |
| #30 | #48 |
| #33 | #37 |
| #34 | #42 |
| #40 | #49 |
| #44 | #50 |
| #45 | #47 |

Two closed issues also have labels that do not fit the label rule in `docs/development.md` (step 2): #51 is `documentation`, but it changed Spec Kit managed files (skills, manifests), so it is `enhancement`. #29 is `question`; it was a decision, closed by PR #39 with a README note, so it is `documentation`.

## Expected behaviour

Each of the twelve bugs has a `.specify/bugs/<slug>/` folder in the format of the bug skills, so its cause, fix and proof are in the repo. The labels of #51 and #29 fit the rule.

## Solution requirements

- Planned in Claude plan mode: no file under `plugins/copilot/` or `.claude-plugin/` changes, so this is not a release.
- Slug: the issue number padded to 3 digits, then the fix branch's slug, for example `016-quoted-untracked-file-names` for `bugfix/16-quoted-untracked-file-names`.
- Added on 2026-10-13 at the owner's request: spec folders and bug folders always start with the issue number padded to 3 digits (`specs/NNN-<name>/`, `.specify/bugs/NNN-<slug>/`), as Spec Kit pads its own numbers. Document this in `docs/development.md` ("Folder names"), `REFERENCE.md` and the `cpcc-workflow-start`, `cpcc-workflow-ticket` and `cpcc-workflow-branch` skills. When the plan comes before the issue, `cpcc-workflow-ticket` adds the number to the folder right after it creates the issue. The issue body ends with a `Spec:` or `Bug notes:` line. The port spec follows the rule too (owner decision, later on 2026-10-13): `specs/001-copilot-plugin-port/` becomes `specs/005-copilot-plugin-port/`, because #5 created it; only its path changes.
- After the merge, add `Bug notes: .specify/bugs/NNN-<slug>/` to the end of each of the twelve bug issues, and `Spec: specs/005-copilot-plugin-port/` to #5.
- The files are written by hand, in the exact structure of the `speckit-bug-assess`, `speckit-bug-fix` and `speckit-bug-test` templates. The skills are not run: assess reads the current code, where each bug is already fixed, and fix and test run only for a ticket that used bug triage. Each file says it was written after the fix, from the issue and the PR.
- `assessment.md`: the bug as it was at the commit before the fix (the parent of the squash-merge commit). The Report quotes the issue (as text, no URL). The Proposed Remediation is what the issue asked for. Parts that come from later knowledge are marked as reconstructed. It ends with a Constitution Check against the current constitution (v1.2.0).
- `fix.md`: the merged PR (Fixed = merge date, Status `applied`). "Deviations from Assessment" gives where the fix departed from the issue, with the reason recorded in the PR or the issue. Follow-ups name the tickets that came from it.
- `test.md`: checks run now, on this machine, with the OS, Node version and SHAs recorded:
  - reproduction: the fix's test files from the squash-merge commit, run against the plugin code from its parent (all other files from the squash-merge commit), must fail on the bug's own assertions;
  - the same files on the squash-merge commit must pass;
  - `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` on this branch.
  - Result `verified` when the reproduction failed as the bug describes and everything passes; `failed` if a post-fix check fails; `partial` if a check could not show the bug.
- Before each commit, search the folders for tokens, passwords and signed URLs (`ghp_`, `github_pat_`, `gho_`, `Bearer `, `token=`, `sig=`, `password`).
- One sentence in `docs/development.md` "Bug fixes": the bugs fixed before the extension got their notes later, in this ticket, so their notes were not committed with the fix.
- Relabel #51 to `enhancement` and #29 to `documentation`. Say so in the PR.
- Anything new found while writing the notes gets its own issue (`bug` for a defect), not a fix here.

## Acceptance criteria

- [ ] The folder-name rule is in `docs/development.md`, `REFERENCE.md` and the workflow skills.
- [ ] Each of the twelve bug issues ends with its `Bug notes:` line, and #5 with its `Spec:` line.
- [ ] Twelve folders `.specify/bugs/NNN-<slug>/`, each with `assessment.md` (with a Constitution Check), `fix.md` and `test.md` in the bug skills' format.
- [ ] Each `test.md` records the reproduction on the pre-fix code and the result on the fix commit.
- [ ] No secrets in the folders.
- [ ] `docs/development.md` names the exception.
- [ ] #51 is `enhancement`, #29 is `documentation`.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

## Constitution Check

- I. Upstream parity: not relevant. No plugin file changes.
- II. Only reviewed code: not relevant. No code is added.
- III. Copilot CLI through documented interfaces: not relevant. No Copilot call changes.
- IV. Safe by default: met. The secrets search above runs before each commit; the notes hold no credentials.
- V. Cross-platform: met. The reproduction uses bash, git and node only; the notes record the OS they ran on.
- VI. Tested: met. No behaviour changes; the existing suite and the reproduction runs are the proof.
- Development workflow: met. One issue, one branch, one PR, both review loops.
