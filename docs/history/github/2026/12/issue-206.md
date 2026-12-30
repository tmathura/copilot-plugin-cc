---
kind: "issue"
number: 206
title: "Give the spec and assessment reviews their own focus text, and have reviewers read large spec files directly"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-19T01:13:26Z"
updated_at: "2026-12-30T22:41:38Z"
closed_at: "2026-12-28T07:52:54Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/206"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,56]
---

# Issue #206: Give the spec and assessment reviews their own focus text, and have reviewers read large spec files directly

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-19T01:13:26Z, https://github.com/tmathura/copilot-plugin-cc/issues/206

## Problem

The Codex and Copilot review loop has one generic focus text: "The focus text names the agreed plan. It asks the reviewer to check that the work does what the plan says and nothing more, and to look for failure paths that have no test" (`.claude/skills/workflow-common/REVIEW-LOOP.md:40-41`). The same text is used for a spec, a bug assessment and code. Two problems follow:

- **Large spec files are not seen.** A spec or bug folder is reviewed before it is committed, in working-tree scope, so its files are untracked. The review context drops any untracked file over 24 KB and sends only a "skipped" line (`plugins/copilot/scripts/lib/git.mjs:16`, `:366-367`). Spec files here are larger than that: `.specify/specs/005-copilot-plugin-port/` has `spec.md` at 34 KB, `tasks.md` at 42 KB and `research.md` at 69 KB. A reviewer of such a spec can approve it without having read it.
- **No checklist for the kind of review.** A spec review and an assessment review need different checks from a code review, and nothing tells the reviewer what they are.

Another repo with a similar workflow has a focus text for each kind of review. The spec text tells the reviewer to open and read each file in the folder directly, because the review context can cut it.

## Expected behaviour

- **Spec review** (spec flow, after `speckit-analyze`): the reviewer reads every file of the spec folder directly. It checks for:
  - a requirement with no task, or a task with no requirement;
  - a contradiction between `spec.md`, `plan.md` and `tasks.md`;
  - an acceptance criterion that no test can prove;
  - a change to a published contract (a command, flag, output shape or file format) that the spec does not call out;
  - scope that the spec accepts only because the code already works that way.
- **Assessment review** (bug triage): the reviewer reads `assessment.md` directly, and checks that:
  - the cause is the real one, shown in the code, not the reporter's guess;
  - the fix is the smallest one that removes the cause;
  - the listed tests would have failed before the fix;
  - the Constitution Check is honest.
- **Code review:** the current focus text, unchanged.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Add the two focus texts to `REVIEW-LOOP.md`, and point to the assessment one from `BUG-TRIAGE.md`.
- Each focus text names the folder and its files by path, so the reviewer can read them.
- Do not change the 24 KB limit in the plugin. That limit is the plugin's behaviour, and this ticket only changes what the workflow asks.
- Coordinate with #188: once it lands, the reviewer files hold the calls, and the loop file holds these focus texts.

## Acceptance criteria

- [x] `REVIEW-LOOP.md` has a spec focus text and an assessment focus text with the checks above.
- [x] The spec focus text tells the reviewer to read each folder file directly.
- [x] `BUG-TRIAGE.md` points to the assessment focus text.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.


## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: three focus texts, one for each kind of review. The text for a spec names each file and asks for a direct read, because the plugin leaves out new files of more than 24 KB. The code text and the plugin stay as they are.
- Taken from the plan review (Codex): the spec text is used in both places where a spec is reviewed; the list holds the files of subfolders; a read that is cut off goes on by line ranges; the trial uses new files and asks for their last lines.
- Plan review: 1 round, Codex `needs-attention`, Copilot `approve`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
