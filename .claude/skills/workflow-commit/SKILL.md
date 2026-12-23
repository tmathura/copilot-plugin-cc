---
name: workflow-commit
description: Commit staged changes on a copilot-plugin-cc ticket branch with the "[#n] Imperative description" subject and the session's Co-Authored-By trailer, if it gives one. Never commits on main.
argument-hint: "[imperative description] [-- commit body]"
---

# workflow: commit

First read the repo's `.claude/skills/workflow-common/REFERENCE.md`, as its "Reading these files"
says. Follow its "Commit and push rules". Read `EXPORT.md` next to it too, for "Sensitive text".

A case not covered here: stop and ask.

## Input

`$ARGUMENTS`: an optional one-line description. It can be followed by `--` and a commit body.

`--allow-empty` as the first word, before the description, marks a review round commit with no
change (`REVIEW-LOOP.md` "Code review round"). Then `git status --porcelain` must print nothing: if
any file is staged, changed or new, stop and report it. Skip steps 3, 4 and 5, and commit with
`--allow-empty` in step 8.

## Steps

1. **Check the branch.** If `git branch --show-current` is `main` or empty, stop. Take `<n>` from the
   branch name `<type>/<n>-<slug>`, or from an export branch `export/<n>-history` (`EXPORT.md`).
   If the name does not match, stop and report.
2. **Look at the changes** with `git status` and `git diff --staged`.
3. **Check bug notes.** When a file under `.specify/bugs/` (also a new one) is staged, or before you
   stage one in step 4, read `.claude/skills/workflow-common/BUG-TRIAGE.md` and check the bug folder as
   its "Input" rule says.
4. **If nothing is staged:**
   - When `workflow-manual` or `EXPORT.md` passed a file list, stage those files by name
     (`git add -- <files>`). Leave any other changed or untracked files alone, and ask whether they
     belong to this ticket.
   - Otherwise ask: **Stage tracked changes with `git add -u` (Recommended)** / **Pick files** /
     **Stop**.
   - If there is nothing to commit at all, say so and stop.
5. **Check what is staged for sensitive text,** for every commit, also when step 4 staged nothing. Do
   the two checks of "Sensitive text" in `EXPORT.md` now, after the staging:
   - List the staged files with
     `git -c core.quotePath=false diff --staged --name-only --diff-filter=d` in a scratchpad file.
     These are the files to check. Check the list itself too, because a path name is public as well.
   - `git -c core.quotePath=false diff --name-only` names each file with a change that is not staged.
     For a file that both commands name, ask: **Stage the whole file (Recommended)** / **Stop**. After
     `git add -- <file>`, list again. Leave other changed files alone, as above.
   - Check each staged text file twice (text by its content, not by `.gitattributes`): the file on
     disk (an LFS file's real text is only there), and its staged copy, which can differ. Write
     `git cat-file -p :<path>` to `<scratchpad>/staged/<path>`, the same path under a fresh folder. A
     staged symlink (mode `120000` in `git ls-files -s -- <path>`) is checked by its copy only. Write
     the copies after the last `git add` of this step, and again after each later `git add`. A read
     that fails stops the commit.

   Go on only when the pattern check ends with exit 0. Exit 1 is a find, and exit 2 means that the
   check did not run to its end: both stop the commit. A file that is not UTF-8 or UTF-16 text also
   gives exit 2: "History" in `docs/development.md` says what to do. Handle a find in a staged file as
   "Sensitive text" says, stage the file again, and do both checks again. For a find in test data that
   is no real value, build the text from parts in the test, as `tests/history.test.mjs` does.
6. **Write the message.**
   - Subject: `[#<n>] <Imperative description>` (see "Naming" in REFERENCE.md). If no description was
     passed, write one from the staged diff.
   - Body: the text after `--`, wrapped at 72 characters. It is optional.
   - Trailer: from "Naming" in REFERENCE.md.
7. **Ask only if you wrote the description yourself.** Show the message and ask: **Commit
   (Recommended)** / **Edit the subject** / **Stop**. A description that was passed in needs no
   question.
8. **Commit.** Write the message to `<scratchpad>/commit-msg.txt` with the file tool, not with a
   shell heredoc. Before you show it (step 7) or commit, run both checks on that file, with
   `scan --merge-message`. A find is replaced in the file, and the file is checked again. The message:

   ```text
   [#<n>] <Imperative description>

   <optional body>

   <trailer from "Naming" in REFERENCE.md, if there is one>
   ```

   Then run `git commit -F "<scratchpad>/commit-msg.txt"`, or with `--allow-empty`, run
   `git commit --allow-empty -F "<scratchpad>/commit-msg.txt"`.

9. **Check** with `git status` and `git log -1 --oneline`. Report the hash and the subject.

Do not push. `workflow-pr` pushes.
