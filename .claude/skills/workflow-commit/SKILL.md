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

`$ARGUMENTS`: an optional one-line description. It can be followed by `--` and a commit body. The caller
can also name the files that the commit holds (the file list of step 3), and the ones that it leaves out,
each with the reason.

`--allow-empty` as the first word, before the description, marks a review round commit with no
change (`REVIEW-LOOP.md` "Code review round"). Then `git status --porcelain --untracked-files=all` must
print nothing but untracked files that the caller names as left out: if any other file is staged, changed or
new, stop and report it. Skip steps 3, 4 and 5, and commit with `--allow-empty` in step 8.

## Steps

1. **Check the branch.** If `git branch --show-current` is `main` or empty, stop. Take `<n>` from the
   branch name `<type>/<n>-<slug>`, or from an export branch `export/<n>-history` (`EXPORT.md`).
   If the name does not match, stop and report.
2. **Look at the changes** with
   `git -c core.quotePath=false status --porcelain --no-renames --untracked-files=all` (a rename shows as a
   new file and a deletion) and `git diff --staged`.
3. **Stage.** Each `git add` of this skill that names a file is `git --literal-pathspecs add -- <files>`, so
   that a `[` or `*` in a name matches only that name. When any `git add` fails, stop and report it:
   commit nothing.

   Stop and report the path when a file with a staged change has another version on the disk, because a
   part may be left out on purpose. This skill changes neither version. There are two cases:
   - The file also has unstaged changes. When each change in it is the caller's own work for this commit,
     the caller stages the file and starts this skill again. If not, the user makes both versions the same
     first.
   - Its deletion is staged and `git --literal-pathspecs ls-files --others -- <file>` prints it (this also
     finds an ignored file). When the new file is the caller's own work for this commit, the caller stages
     it and starts this skill again. When the ticket takes the file out of git and it stays on the disk, the
     caller says so, and this is no stop. If neither is so, the user decides.

   Then:
   - **The caller passed a file list:** the commit holds that list and nothing else. A folder on it
     (`docs/history` of an export) stands for each file in it. When a file is on it and also named as left
     out, stop and report that file. When a staged file is not on it, stop and report that file: the
     caller puts it on the list or unstages it. When another file is changed or untracked and the caller
     did not name it as left out, with the reason, stop and report it too: the caller puts it on the list
     or names it. Then stage the list by name, but not a file whose deletion is staged already (`git add`
     fails on it). Then `git -c core.quotePath=false diff --staged --name-only --no-renames` must print no
     file that is not on the list: git also stages the deletion of a file when a folder takes its place. If
     it does, stop and report that file.
   - **No list, and nothing is staged:** ask **Stage tracked changes with `git add -u`
     (Recommended)** / **Stop**.
   - **No list, something is staged, and other tracked files have changes:** ask **Stage them too with
     `git add -u` (Recommended)** / **Commit only what is staged** / **Stop**.
   - **No list, and a file is untracked:** ask whether it belongs to this ticket. Stage each one that does
     by name, and leave the others alone. Do not ask after the answer **Commit only what is staged**.
   - If there is nothing to commit at all, say so and stop.
4. **Bug notes.** When a staged file is under `.specify/bugs/`, read
   `.claude/skills/workflow-common/BUG-TRIAGE.md`. Its "Input" rule holds for the checks of step 5.
5. **Check what is staged for sensitive text,** for every commit, also when step 3 staged nothing. Do
   the two checks of "Sensitive text" in `EXPORT.md` now, after the staging:
   - List the staged files with
     `git -c core.quotePath=false diff --staged --name-only --diff-filter=d` in a scratchpad file.
     These are the files to check. Check the list itself too, because a path name is public as well.
   - `git -c core.quotePath=false diff --name-only` names each file with a change that is not staged.
     When both commands name a file, stop as in step 3. Leave other changed files alone, as above.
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
   - Body: the text after `--`, wrapped at 72 characters. It is optional. The lines of a
     round record ("The record of a round" in `REVIEW-LOOP.md`) are not wrapped.
   - Trailer: from "Naming" in REFERENCE.md.
7. **Ask only if you wrote the description yourself.** Show the message and ask: **Commit
   (Recommended)** / **Edit the subject** / **Stop**. A description that was passed in needs no
   question.
8. **Commit.** Write the message to `<scratchpad>/commit-msg.txt` with the file tool, not with a
   shell heredoc. Before you show it (step 7) or commit, run both checks on that file, with
   `scan --merge-message`. A find is replaced in the file, and the file is checked again. A find in a round record
   stops the commit: the caller changes the record and its entry ("The record file" in `REVIEW-LOOP.md`). The message:

   ```text
   [#<n>] <Imperative description>

   <optional body>

   <trailer from "Naming" in REFERENCE.md, if there is one>
   ```

   Then run `git commit -F "<scratchpad>/commit-msg.txt"`, or with `--allow-empty`, run
   `git commit --allow-empty -F "<scratchpad>/commit-msg.txt"`.

9. **Check** with `git status --porcelain --untracked-files=all` and `git log -1 --oneline`. Report the
   hash, the subject, and each changed or untracked file that is not in the commit.

Do not push. `workflow-pr` pushes.
