---
kind: "issue"
number: 204
title: "Colour the changed diagram boxes and add alert boxes to the spec review page"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:51Z"
updated_at: "2026-12-31T01:11:11Z"
closed_at: "2026-12-31T01:10:45Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/204"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,55]
---

# Issue #204: Colour the changed diagram boxes and add alert boxes to the spec review page

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:51Z, https://github.com/tmathura/copilot-plugin-cc/issues/204

## Problem

Once the page is Markdown (#203), its diagrams show every box the same way, and the main point of the page looks like the rest of the text. The reader must read each caption to see what is new, removed or changed.

Another repo with a similar workflow added fixed box colours and GitHub alert boxes to its Markdown page (2026-12-07).

## Expected behaviour

- In a `flowchart`, a box that the change removes, adds or changes gets a fixed colour:
  - removed: `fill:#ffebe9,stroke:#cf222e,color:#1f2328`
  - new: `fill:#dafbe1,stroke:#1a7f37,color:#1f2328`
  - changed: `fill:#fff8c5,stroke:#9a6700,color:#1f2328`
- The words still say what changed. The colour never replaces them.
- A `sequenceDiagram` gets no colours, because GitHub shows a syntax error for them.
- At most two GitHub alert boxes on a page, each only where it fits: `WARNING` or `CAUTION` above "What breaks"; `IMPORTANT` for the one decision; `NOTE` for a promise that nothing changes; `TIP` for where to start reading.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `.claude/skills/spec-review-page/SKILL.md`, "Markdown to use".
- Depends on #203.
- **How to write an alert box so GitHub draws it.** Put the marker (`> [!NOTE]`) alone on the first line, and start every next line with `>`. Use a line that holds only `>` between paragraphs, because a blank line ends the box. Put a box only at the top level of a section: inside a list item, a `<details>` part or a table cell, GitHub shows it as plain text. No heading and no second box inside a box. Keep each citation whole on one `>` line.
- **Colour lines.** Write `classDef`, `class` and `style` with `,` between the parts, never `;`.
- **IMPORTANT placement.** The `IMPORTANT` box can also sit above "What to check": it names the deciding item by its number, and the item stays in the list. A `NOTE` keeps its table row.
- **What the build cannot check.** GitHub's renderer API (`gh api markdown`) shows an alert box as a plain quote and does not draw diagrams. So the build cannot check boxes or colours. Step 4 of the skill says the owner checks them in GitHub's preview of the file.
- Optional: ✅ ⚠️ ❌ before the word in table cells. A fake-`gh` test for a citation inside a box.
- Change "note boxes" in the skill's "No review controls" rule to "note fields for the reviewer", so it does not clash with alert boxes.

## Acceptance criteria

- [x] The skill lists the three colours and when to use each alert box.
- [x] A page built with them shows correctly on GitHub in light and dark themes.
- [x] The skill states the alert-box writing rules and the `,` rule for colour lines.
- [x] The skill says the build cannot check boxes or colours, and who checks them.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.

Scope, 2026-12-30: the build can check alert boxes after all. GitHub's renderer API gives a box that it draws its own element, and leaves the marker of a wrong box as text. So the build refuses a page with such a marker, and the skill says that. Colours and the drawing of a diagram are still checked by eye. This replaces the part on boxes in "What the build cannot check" and in the fourth criterion.

## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: rule text in `SKILL.md` only, after #203, with the colours, the boxes and the look in GitHub's preview as the issue says.
- Difference: Copilot would skip the test of a citation in a box. The plan keeps it, because the issue names it and it is small.
- Taken from the plan review: `class` and `style` lines get no `;` either (both); each changed box gets its class (Codex); the page that is looked at has all three colours and two named boxes (Codex).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
