---
name: workflow-commit
description: Commit staged changes on a copilot-plugin-cc ticket branch with the "[#n] Imperative description" subject and the session's Co-Authored-By trailer, if it gives one. Never commits on main.
argument-hint: "[imperative description] [-- commit body]"
---

# workflow: commit

First read the repo's `.claude/skills/workflow-common/REFERENCE.md`, as its "Reading these files" says: once, and again after each summary of the conversation or change of checkout. Follow its "Commit and push rules". Read `.claude/skills/workflow-common/EXPORT.md` too, by the same rule, for "Sensitive text".

## Input

`$ARGUMENTS`: an optional one-line description. It can be followed by `--` and a commit body. A review
round, for example, passes its findings and their outcomes as the body.

`--allow-empty` as the first word, before the description, marks a review round commit with no
change (`REVIEW-LOOP.md` "Code review round"). Then `git status --porcelain` must print nothing: if
any file is staged, changed or new, stop and report it. Skip steps 3, 4 and 5, and commit with
`--allow-empty` in step 8.

## Steps

1. **Check the branch.** If `git branch --show-current` is `main` or empty, stop. Take `<n>` from the
   branch name `<type>/<n>-<slug>`, or from an export branch `export/<n>-history` (`EXPORT.md`).
   If the name does not match, stop and report.
2. **Look at the changes** with `git status` and `git diff --staged`.
3. **Check bug notes.** When a file under `.specify/bugs/` is staged, read
   `.claude/skills/workflow-common/BUG-TRIAGE.md` and check the bug folder as its "Input" rule
   says for a commit of the bug folder.
4. **If nothing is staged:**
   - Before you stage a file under `.specify/bugs/` in this step (also a new file), read
     `BUG-TRIAGE.md` and check the bug folder in the same way as step 3.
   - When `workflow-manual` or `EXPORT.md` passed a file list, stage those files by name
     (`git add -- <files>`). Leave any other changed or untracked files alone, and ask whether they
     belong to this ticket.
   - Otherwise ask: **Stage tracked changes with `git add -u` (Recommended)** / **Pick files** /
     **Stop**.
   - If there is nothing to commit at all, say so and stop.
5. **Check what is staged for sensitive text,** for every commit: also when the files were staged
   before this skill ran, so step 4 staged nothing. No secret and no private detail may reach a
   commit in any file, so do the two checks of "Sensitive text" in `EXPORT.md` now, after the
   staging, on each staged text file. A file is text by its content, not by `.gitattributes`,
   so `review.html` is checked too. Check each staged file twice: the file on disk (an LFS
   file's real text is only there), and its staged copy, which the commit takes and which a
   clean filter or an index flag can make differ from the disk: write
   `git cat-file -p :<path>` to `<scratchpad>/staged/<path>` (the same path under a fresh
   folder, so no two copies share a name and a find points back to its file). A staged symlink
   (mode `120000` in `git ls-files -s -- <path>`) is checked by its copy only, which holds the
   path it points to. Write the copies from the final list, after the last `git add` of
   this step, and again after each later `git add`. A read that fails stops the commit. List the staged
   files with `git -c core.quotePath=false diff --staged --name-only --diff-filter=d` (a file
   that the commit deletes has no text to check; the option keeps a name with special letters
   as it is), and write that list to a scratchpad file: these are the files to check, and the
   list itself is checked too, because a path name is public as well. Then
   `git -c core.quotePath=false diff --name-only` names each file with a change that is not
   staged. A file that both commands name is staged in part, maybe on purpose. For such a file
   ask: **Stage the whole file (Recommended)** / **Stop**. After the file is staged as a whole
   (`git add -- <file>`), list again. Leave other changed files alone, as above.

   Go on only when the pattern check ends with exit 0. Exit 1 is a find, and exit 2 means that
   the check did not run to its end (a file or the word list could not be read): both stop the
   commit. A file that is not UTF-8 or UTF-16 text also gives exit 2: "History" in
   `docs/development.md` says what to do. A find is replaced with `[removed: <kind>]` in the file, listed, and the file is
   staged again; then run the Commands again (and `npm run history -- build` when a record file
   changed), and both checks again. A find in `review.html` is fixed in the files it is built
   from, and the page is built again. For a find in test data that is no real value, build the
   text from parts in the test, as `tests/history.test.mjs` does, then check again.
6. **Write the message.**
   - Subject: `[#<n>] <Imperative description>` (see "Naming" in REFERENCE.md). If no description was
     passed, write one from the staged diff.
   - Body: the text after `--`, wrapped at 72 characters. It is optional.
   - Trailer: from "Naming" in REFERENCE.md.
7. **Ask only if you wrote the description yourself.** Show the message and ask: **Commit
   (Recommended)** / **Edit the subject** / **Stop**. A description that was passed in needs no
   question.
8. **Commit.** Write the message to `<scratchpad>/commit-msg.txt` with the file tool, not with a
   shell heredoc (a body line that is exactly the heredoc's end word would cut the message).
   Before you show it (step 7) or commit, run both checks on that file, with
   `scan --merge-message` (GitHub also reads skip words in a PR's head commit). A find is
   replaced in the file, and the file is checked again. Commit from that same file:

   ```text
   [#<n>] <Imperative description>

   <optional body>

   <trailer from "Naming" in REFERENCE.md, if there is one>
   ```

   Then run `git commit -F "<scratchpad>/commit-msg.txt"`, or with `--allow-empty`, run
   `git commit --allow-empty -F "<scratchpad>/commit-msg.txt"`.

9. **Check** with `git status` and `git log -1 --oneline`. Report the hash and the subject.

Do not push. `workflow-pr` pushes.
