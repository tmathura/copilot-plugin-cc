# Review rounds

## Rounds from the squash commit

### * [#110] Address review round 1

```text
* [#110] Address review round 1

Codex: approve. Copilot: approve, 1 note fixed. code-review: 7
findings, 3 fixed, 4 rejected. Docs check: no deviations found.

Fixed:
- code-review: a junction to the repo's own .git folder still sent
  .git/config, which can hold a token, to Copilot; the check now also
  skips a real path in <root>/.git (isOutsideWorkTree, by the first
  path part, which also replaces the ".." prefix test). A test with a
  junction to .git; the README bullet, the header and the CHANGELOG
  name .git. Dated deviation in fix.md; test.md run again.
- Copilot: the mocked tests matched the temp folder, which on macOS
  differs from git's root (/var is /private/var), so the mock would
  never fire there; they now match paths built from git's root.

rejected: code-review: the names of files behind an outside junction still reach the status and file lists, git walks the outside tree, and Copilot's own file tools can open them in self-collect mode: the issue is about file text in the prompt and untracked.md; a real problem that gets its own ticket after the merge

rejected: code-review: the root realpath runs once per untracked file: one small call next to reading the file; fix.md now says so

rejected: code-review: realpathSync.native can fail on some RAM disks and virtual drives, so every untracked file would be skipped: the issue names realpathSync.native, the failure is not shown, and a failure skips the file, so nothing leaks

rejected: code-review: the CHANGELOG describes a Windows change while the rule is general: users see a change only on Windows (git lists a folder link itself elsewhere); the README states the general rule
```

### * [#110] Address review round 2

```text
* [#110] Address review round 2

Codex: 1 finding, fixed. Copilot: approve. code-review: 7 findings,
6 fixed, 1 rejected. Docs check: no deviations found.

Fixed:
- Codex: the .git test was case-sensitive, so a case-insensitive file
  system that finds the folder as .GIT let its config through; the
  check now ignores case.
- code-review: only the first path part was tested, so a junction to
  a nested clone's .git (vendor/lib/.git) still leaked; every part is
  now tested. A mocked test covers .git, .GIT and the nested folder
  on every platform; with the .git line taken out it fails.
- code-review: the POSIX branch of the real-link test now checks the
  siblink and gitlink notes too.
- code-review: the fix.md and test.md summaries, the changes rows and
  the before-fix record now name the .git case; a dated deviation.
- code-review: the git.mjs header comment is wrapped again (one line
  was 128 characters).

rejected: code-review: a junction to a git-ignored folder inside the repo lets ignored files reach the prompt: main's behaviour, and the issue is about files outside the repo; it joins the names and Copilot-file-tools point in one new ticket after the merge (read no untracked file reached through a link)
```

### * [#110] Show the current check in the fix.md diff highlight

```text
* [#110] Show the current check in the fix.md diff highlight

The highlight still showed the first-part .git test of round 1; round 2
tests every path part without case.
```

### * [#110] Address review round 3

```text
* [#110] Address review round 3

Codex: approve. Copilot: approve. code-review: 6 findings, 5 fixed,
1 rejected. Docs check: no deviations found.

Fixed:
- code-review: the README said the repo's own .git folder while the
  code skips any .git folder; it now says "a .git folder" (fix.md
  too).
- code-review: fix.md's Local Verification had stale counts; updated.
- code-review: test.md said all tests fail on main, from before the
  round 2 test; all 7 ran on main again and fail.
- code-review: no test showed that names which only start with .git
  are still read; the real-link test reads .github/ci.yml and
  .gitattributes.
- code-review: the header comment gave a wrong reason for the
  case-free check; it now says a case-insensitive file system uses a
  folder stored as .GIT, and realpath keeps that case.

rejected: code-review: on Linux a plain folder named .Git or .GIT is skipped with a symlink note: rare, and skipping fails closed; Windows and macOS need the case-free check for a .git folder stored as .GIT
```

### * [#110] Address review round 4

```text
* [#110] Address review round 4

Codex: approve. Copilot: approve. code-review: 2 findings, both fixed.
Docs check: no deviations found.

Fixed:
- code-review: fix.md's test list missed the mocked .git test and the
  .github and .gitattributes files of the real-link test; added.
- code-review: test.md's targeted run and suite rows still said
  "after review round 2"; both ran after round 3 and now say so.
```

### * [#110] Address review round 5

```text
* [#110] Address review round 5

Codex: approve. Copilot: approve. code-review: 1 finding, rejected.
Docs check: no deviations found.

rejected: code-review: the test command in test.md has "\|" in its pattern, so a copy from the raw file runs no test: a Markdown table needs the pipe escaped, and the rendered page shows the command right
```

### * [#110] Show the .git skip on the review page and test the inner link

```text
* [#110] Show the .git skip on the review page and test the inner link

PR review round 1. Copilot: no open issues. CodeRabbit: 1 finding,
fixed. Codex and Copilot on the fix: approve. code-review on the fix
(several passes): findings about the page's facts and citations,
fixed; one rejected.

Fixed:
- CodeRabbit: the review page's diagrams sent every inside path to
  "read" and did not show the .git skip; both diagrams, the summary,
  the cards and the "What breaks" rows now show it, with the
  realpath-failure outcome and corrected citations.
- code-review: the POSIX branch of the real-link test now also checks
  the innerlink note; fix.md and test.md record it.

Rejected:
- code-review: diagram 2 leaves out the relative === "" branch: a
  file's real path cannot be the repo root, which is a folder.
```
