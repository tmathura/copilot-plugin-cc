---
kind: "issue"
number: 298
title: "Split the text of new files into parts that Copilot can read whole"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-25T22:09:49Z"
updated_at: "2026-12-27T01:08:24Z"
closed_at: "2026-12-27T01:08:24Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/298"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,47]
---

# Issue #298: Split the text of new files into parts that Copilot can read whole

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-25T22:09:49Z, https://github.com/tmathura/copilot-plugin-cc/issues/298

## Problem

Above 256 KB, a review writes its text to a patch folder. The changes of tracked files go to one patch per file, because Copilot's `view` cuts a read at about 40 KB (`.specify/specs/108-copilot-reviews-whole-diff/research.md`). The text of all new (untracked) files goes to one file, `untracked.md` (`writeReviewPatches` in `plugins/copilot/scripts/lib/git.mjs`).

#108 kept one file because the prompt had the text of the new files too. #223 takes that text out of the prompt above the limit. From then on, Copilot sees the new files only when it reads all of `untracked.md` in many steps. For 300 new files of 2 KB, that is about 16 reads. When it stops after the first one, it has seen about 20 of the 300 files, and the review can still approve.

Found by `code-review` in review round 2 of #223, by reading the code. Nobody has seen it in a run.

## Expected behaviour

Copilot can read each file of the patch folder that holds new files in one step, as far as the size of one new file allows it.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Split the text of the new files between two files, never inside one, into parts of 20 KB at most (changed on 2026-12-25 from about 40 KB: Copilot CLI refuses a larger file in one read). The prompt lists each part, with its line count, as it does for a patch.
- The parts together hold the same text as `untracked.md` does now.
- Update the texts that name `untracked.md`: the prompt, the README and `docs/architecture.md`.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that many small new files, over 256 KB together, go into parts of 20 KB at most, that the prompt lists each part, and that no text is lost.
- [ ] A test proves that new files with less text than one part still go into one file.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex and Copilot (blind plans) and Claude agree: whole new files go into parts by size, a new file is never divided, each part is listed with its line count, and the joined parts are the text of now.
- They differ on the size: Codex and Copilot take 40 KB, which is where a read was cut. The plan took 32 KB, to stay below it. Changed on 2026-12-25, before the code: 20 KB. A check with Copilot CLI 1.0.129 showed that it refuses to open a file above 20 KB with no line range.
- They differ on the names: Codex and Copilot start with `untracked-001.md`. The plan keeps `untracked.md` for the first part, so the folder does not change for a review with few new files.
- Taken from the plan review: the exact rule for the limit, with the line feeds between two files, and no empty first part (Codex, Copilot); each part is written whole, so no open file is left after an error (from their findings on open files); a check with the real Copilot CLI (Codex); the guidance text and the notice in the code (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. All findings are applied. The version and the base are set when the ticket is worked on.

loop ended: no finding changed a requirement or a contract

Bug notes: .specify/bugs/298-split-new-file-text/
