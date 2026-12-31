---
kind: "issue"
number: 203
title: "Build the spec review page as Markdown that GitHub shows"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-12-18T23:41:48Z"
updated_at: "2026-12-30T23:46:38Z"
closed_at: "2026-12-30T23:46:12Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/203"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,70]
---

# Issue #203: Build the spec review page as Markdown that GitHub shows

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-18T23:41:48Z, https://github.com/tmathura/copilot-plugin-cc/issues/203

## Problem

- `.claude/skills/spec-review-page/build.py` and `template.html` write `review.html` into each planning folder (`.claude/skills/spec-review-page/SKILL.md:16-19`).
- GitHub shows an `.html` file as source text, so a reviewer must download the file or check out the branch to read the page.
- The page also needs network access for the mermaid script and the fonts.

Another repo with a similar workflow changed its page to `review.md`, which GitHub shows as a formatted page with diagrams and collapsed parts (2026-12-04).

## Expected behaviour

- The skill writes `review.md`. The sections, the word budget and the writing rules stay the same.
- Diagrams are `mermaid` code blocks, and collapsed parts use `<details>`.
- The author writes each citation as a token, `[[cite file:line]]` or `[[cite file:line label]]`. The build checks the file and the line, and writes a link that opens that line on GitHub (`?plain=1#L<n>`).
- Before it writes the page, the build sends it to GitHub's renderer (`gh api markdown`). It fails when a citation does not show as a link, or when the Sources list is missing or inside a `<details>` part. Without `gh` signed in, the build writes nothing.
- These guards stay: the build refuses a folder that is a link or holds one, and never overwrites a file it did not write.
- A marked old `review.html` gives the baseline for the first "What moved" section.

## Solution requirements

- Planning: Claude plan mode. No file under `plugins/copilot/` changes, so this is not a release.
- Change `.claude/skills/spec-review-page/` (`SKILL.md` and `build.py`) and delete `template.html`.
- Update the page step in `.claude/skills/workflow-common/REFERENCE.md:224-285`, `workflow-manual` Step 6, and every other place that names `review.html`.
- Convert the pages in `.specify/specs/*/` and `.specify/bugs/*/`.
- Tests do not use the network (`docs/conventions.md:57`). In `tests/spec-review-page.test.mjs`, use a fake `gh` for the renderer, or add a separate CI step that has a token.
- Decide what happens to #135 to #139 (points on the HTML builder) before the rewrite.
- **The page is itself Markdown.** Leave `review.md` out of every rule that reads or reacts to the Markdown files of a folder. Otherwise each page commit starts a new refresh, without end. The places:
  - the page step trigger "a commit changed a Markdown file in it" (`REFERENCE.md:226`);
  - the bug-folder files that go into the code commit (`workflow-manual/SKILL.md:185`): name the bug notes (`assessment.md`, `fix.md`, `test.md`) one by one;
  - the skill's `-wip` status check and its "read every Markdown file" step (`spec-review-page/SKILL.md:63`, `:81`, `:91`);
  - the build's Sources list.
- **Page step check.** The page step checks for exit code 0 and a last line `wrote …review.md`, not `missing anchors: 0`, and uses a scratch file `content.md`. A build that refuses the content can still print a zero count, so the count alone proves nothing.
- **One output place.** Drop `--out`: the page is always `<dir>/review.md`, because its relative links work only there. The build refuses a content file inside the planning folder. Replace the preview tests that use `--out`.
- **Find `gh` safely.** The build looks for `gh` (`gh.exe` on Windows) only in absolute `PATH` folders, so a `gh` file inside the repo can never run instead.
- **Missing snapshot.** When the previous page's snapshot commit no longer exists in git (squash merges removed 6 of the 9 current snapshots), or the folder did not exist at it, leave out "What moved" and say why in the first section.
- **Quoting.** The usage line at `build.py:4` shows `--title "..."` in double quotes, which breaks the shell rule at `REFERENCE.md:64-68` and can be copied as a template. Show it in single quotes, and do the same for `'<spec dir>'` in the skill's command examples.

## Acceptance criteria

- [x] A page built for an existing spec folder shows on GitHub with its headings, tables, diagrams and collapsed parts.
- [x] Each citation link opens the cited line on GitHub.
- [x] The build fails on a citation whose file or line does not exist.
- [x] No workflow skill tells a step to build or commit `review.html` for a new page.
- [x] A page commit does not start another page refresh, and `review.md` is not counted as a source or as a bug note.
- [x] The page step checks the exit code and the `wrote …review.md` line.
- [x] The build has no `--out`, refuses a content file inside the folder, and finds `gh` only in absolute `PATH` folders. Tests cover each.
- [x] A page whose old snapshot is gone builds with "What moved" left out and the reason given.
- [x] The `build.py` usage line and the skill's command examples put the title and the folder in single quotes.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.




## Plan comparison

- Codex, Copilot (blind plans) and Claude agree: Markdown for GitHub, checked citation tokens, a Sources list, a check through `gh api markdown`, the guards of the old builder, and `review.md` left out of each rule on Markdown files.
- Decision on #135 to #139: they are done first on the HTML builder, because they are small. Their rules move to the new builder. Codex and Copilot would fold them into this ticket.
- Difference: Copilot builds each old page new from its notes. The plan changes the old text with a script, looks at each result, and builds a page new only when it does not come out well.
- Taken from the plan review: the builder itself checks the whole page for sensitive text before the first request (both); `review.html_url` in `scripts/history.mjs` stays (both); each citation is followed one by one (Codex); a page written by hand is never removed (Codex); the snapshot and the changes since leave the page out (Codex); no `gh` from the checkout (Codex); a citation in a code block stops the build (Copilot); a link that leads into the folder is refused as the content file (Copilot).
- Plan review: 1 round, Codex and Copilot `needs-attention`. Each finding is applied.

loop ended: no finding changed a requirement or a contract
