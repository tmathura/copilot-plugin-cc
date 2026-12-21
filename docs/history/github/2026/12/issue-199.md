---
kind: "issue"
number: 199
title: "Remove rules for rare cases from the workflow skills"
state: "open"
state_reason: null
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:35Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/199"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,42]
---

# Issue #199: Remove rules for rare cases from the workflow skills

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:35Z, https://github.com/tmathura/copilot-plugin-cc/issues/199

## Problem

The workflow skill Markdown is 138,679 bytes (2026-12-19): `REFERENCE.md` 25,784, `RELEASE.md` 23,316, `workflow-manual/SKILL.md` 19,734, `workflow-auto/SKILL.md` 17,770, `spec-review-page/SKILL.md` 13,933, and the rest in other files. The main session reads much of this again after each summary of the conversation. Many rules cover rare cases or tell a story. Examples:

- `.claude/skills/spec-review-page/SKILL.md:23-26` tells why the skill was made.
- `.claude/skills/workflow-common/RELEASE.md:9` points to an old PR.
- `.claude/skills/workflow-manual/SKILL.md:80-86` handles branches made before the workflow skills existed.
- `REFERENCE.md:259-278` gives the full retry steps of a failed page build in the main file.

Another repo with a similar workflow cut its skill Markdown by about a fifth in this way (2026-12-11).

## Expected behaviour

- A rule for a rare case is deleted. One sentence per skill covers what is left: "A case not covered here: stop and ask".
- A recovery path that needs exact steps moves to a file that is read only when the case comes up.
- These stay: the normal path; rules for actions that cannot be undone (merge, push, publish a release, delete a branch or worktree); every string that a script reads.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Files: `.claude/skills/workflow-*/` and `.claude/skills/spec-review-page/SKILL.md`. Leave `RELEASE.md` to #172.
- Add the new files to the table in `REFERENCE.md` "Reading these files".
- Update the hook text in `.claude/settings.json` and `tests/shared-settings.test.mjs` if the list of files to read again changes.
- The PR body lists each removed or moved passage, and gives the total size before and after.
- Run after #198 (same files). #183 removes the "from round 3 on" rule in `REVIEW-LOOP.md`.

## Acceptance criteria

- [ ] The total size of the files in scope is at least 10% lower. The PR body gives both numbers.
- [ ] Each workflow skill has the "stop and ask" sentence.
- [ ] No rule about a merge, a push, a release or a cleanup was removed.
- [ ] No skill text tells the story of an old ticket.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

***

**Comment** by `tmathura`, 2026-12-19T01:03:31Z, https://github.com/tmathura/copilot-plugin-cc/issues/199#issuecomment-7857986212

Run after #205, so the size cut is measured on the split `workflow-manual` files.
