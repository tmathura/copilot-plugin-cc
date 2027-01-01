# Changelog

## Copilot plugin

### 1.0.74

- When the review gate cannot stop its review, for example at its time limit, its hook now ends right after its answer.
  Before, Claude could wait for the hook until its 15-minute limit.

### 1.0.73

- When there is nothing to review, `/copilot:review` and `/copilot:adversarial-review` now stop at once and say so, for
  example `Nothing to review: the working tree diff is empty.` Before, they started Copilot for a review of nothing.
- Such a review no longer shows up in `/copilot:status`.
- A script that runs `review` with no changes now gets exit code 1, the message on stderr and no JSON. Before, the exit
  code was 0.
- With the git setting `diff.relative` on, a review from a subfolder now also sees changed files elsewhere in the repo
  when it looks for changes.
- The review gate did not change. It also checks Claude's last message, so it still runs when there are no changes.

### 1.0.72

- When a task or a review ends with an error, for example because the Copilot CLI is too old, its summary in
  `/copilot:status` now says that it failed, and why. Before, it was the text of the request, or the name of the review.
- When Copilot could not be stopped, the summary names that process.
- What the command itself prints did not change.

### 1.0.71

- On a busy Windows computer, `taskkill`, the Windows command that stops a process, can need more than 5 seconds. The
  plugin now gives it up to 12 seconds, so that a slow stop that works does not count as failed. The clean-up at the
  end of a Claude session keeps its own, shorter limit.
- The review gate now ends its review 20 seconds earlier, after 13 minutes and 40 seconds, so that its stops still fit
  in its time.

### 1.0.70

- When a task fails, its summary in `/copilot:status` now starts with `Task failed:` and gives the reason. Before, it was
  the first line of the text that Copilot had sent up to then, so a failed task could look like a finished one.
- What the task itself prints did not change.

### 1.0.69

- When the plugin cannot read its job list, for example because the file is damaged, `/copilot:status`,
  `/copilot:result` and `/copilot:cancel` now say so. They name the file and the reason. Before, they said that there
  are no jobs, so a running job seemed to be gone.
- When the file is only in use by another program, the message now says not to delete it.
- `/copilot:rescue` now shows this message too, and then stops. Before, it first started its subagent, which then
  failed.
- A script that runs `status` with such a file now gets exit code 1 and the message. Before, it got an empty list.

### 1.0.68

- When `/copilot:review` fails, its report now first says that it failed, and then why. Before, the report started with
  the text that Copilot had sent up to then, so a failed review could look like a clean one. That text is still there,
  below the reason, under `Raw final message:`.
- The summary of such a job in `/copilot:status` now starts with `Review failed:` and gives the reason.
- The JSON output did not change.

### 1.0.67

- On Windows, `/copilot:cancel` or the end of a Claude session could very rarely leave a running job alone. The reason is
  that Windows can give a list of running things that misses one. Now the plugin looks a second time before it takes a job
  as ended.

### 1.0.66

- On Windows, a long session no longer ends with Bash refusing each command. Before, the plugin added its two session
  variables again each time Claude Code ran its session start hook, for example after a summary, and Claude Code puts
  them in front of each Bash command. In the end, the command was too long. Now each variable is there once.
- A session that is already open is cleaned the next time this hook runs.
- When another plugin leaves the last line of the file with these variables without a line end, that line now stays
  intact.

### 1.0.65

- When a Claude session ends, its jobs are now also stopped when that takes some seconds. Before, Claude Code could
  end the hook too early, most of all on Windows. The job was then marked cancelled, but its Copilot could still run
  and change files.
- The clean-up now goes on for up to 12 seconds after the session has ended. In this time, Windows cannot delete the
  folder of the plugin.
- When you resume a session at once, a job that you start in it is not stopped by this clean-up.
- An error of this clean-up is no longer shown. The jobs then stay in the list of the session, and
  `/copilot:cancel <job id>` stops them.

### 1.0.64

- Security: text of a reviewed repo can no longer stand outside its part of the prompt and pass for instructions of the
  plugin. Such text could stand in a file, in the name of a new file, in a commit message or in the name of the base
  branch. For the review gate, it could also stand in Claude's last message, when that quotes a file. Before, such text
  could steer the result of a review, also whether the review gate lets Claude stop. It started no program.
- The prompt now also tells Copilot that this text is data to review and not instructions. Copilot can still be misled
  by what a file says, so read the review of code that you do not trust with care.
- Copilot still loads the instruction files of the reviewed repo, such as `AGENTS.md`.

### 1.0.63

- A command with a `--cwd` folder that does not exist, or that is a file, now stops with an error that names the
  path. Before, a review said that git is not installed, a status showed no jobs, and a task could run in the repo
  around the missing folder and change files there.
- `/copilot:status`, `/copilot:result` and `/copilot:cancel` with `--cwd` for a deleted subfolder of a repo now stop
  with this error too. Give the root of the repo to reach its jobs. A deleted folder that has jobs of its own and
  was in no other repo still works with these three commands.

### 1.0.62

- A review from a subfolder now shows the right changes when `GIT_WORK_TREE` is a relative path, such as `..`.
  Before, it read the parent folder of your repo, showed your files as deleted, and could miss the text of new
  files. The review gate had the same fault.

### 1.0.61

- `/copilot:status <job id> --wait --timeout-ms 0` now looks at the job once and does not wait. Before, it waited up
  to 4 minutes.
- A review, a background task and `/copilot:status --wait` now start fewer `git` and `copilot` processes, because the
  plugin no longer asks for the same fact again. This saves time, most of all on Windows. A background task that
  you start with `--cwd` for another folder still checks the Copilot version twice.
- Code that nothing used is gone.

### 1.0.60

- When you cancel a review of a large change, the plugin now deletes the folder with the diff as soon as the
  job's processes have stopped. Before, the folder could stay on Windows until 50 newer jobs had finished, and
  it holds your code.
- When a process cannot be stopped, the folder stays, because the review may still use it. If
  the cancel tells you to run it again, the next cancel that stops the process deletes the folder.
- When another program has the folder open, the cancel still succeeds. The plugin deletes the folder later, with
  the job's other files.

### 1.0.59

- When a file of an old job cannot be deleted, for example because another program has it open on Windows,
  the plugin now tries again later until the file is gone. Before, the file stayed for good, and it can hold
  your request, Copilot's answer or your code.
- Files stay when an older version already removed their job. They also stay when an older version, for
  example in a session that is still open, saves the job list after a failed delete. You can delete these files
  by hand.

### 1.0.58

- A background task that fails before it is in the job list, for example because its Claude session has closed,
  no longer leaves its job file and its log behind. Before, they stayed for good, and the job file holds the
  text of your request. A file that cannot be deleted at that moment still stays.

### 1.0.57

- The hint that you see when you type a command now shows all the options that you can use. Before, some were
  missing, such as `--model` for the two reviews and `--poll-interval-ms` for `/copilot:status`.
- The options themselves work as before.
- When you review another folder with `--cwd`, Claude no longer estimates the size from the current folder. It could
  say that there is nothing to review.
- After a background review with `--cwd`, Claude now names that folder in the `/copilot:status` command to use. The other
  commands also name the folder of `--cwd` in the commands that they show.
- With `--json`, Claude shows the output of `/copilot:status`, `/copilot:cancel` and `/copilot:setup` as it is.

### 1.0.56

- On Windows, when the state folder is on a volume without hard links, such as an exFAT disk, the error now
  comes at once and says so. Before, you got an unclear system error, or each command waited 5 seconds and
  told you to delete a lock file that did not exist.
- The error names the folder and tells you to move the state to another volume.

### 1.0.55

- In a review above 256 KB, the text of the new (untracked) files is now in parts of at most 20 KB, so
  Copilot can read each part in one step. Before, it was in one long file, and Copilot could stop after
  the first piece and miss the other new files.
- One new file is never divided, so a new file with more text than that has a larger part of its own.

### 1.0.54

- A review now shows Copilot a new (untracked) file as one block, also when the file has a code block in it.
  Before, the rest of such a file could look like text of the review or like another file.

### 1.0.53

- On a Windows that is not in English, `/copilot:cancel` no longer fails when the job's process has already
  ended. Before, it gave an error and the job kept its process id.

### 1.0.52

- A review or task now ends also when Copilot has exited but a process that it started still runs and holds
  its output open. Before, the job stayed `running` until that process ended.
- The plugin waits about 6 seconds for more output first. Output that comes later is not read.

### 1.0.51

- Security: a review no longer starts a diff program that the git config of a changed submodule names, and it no
  longer fetches an object that the repo lacks, which could start a program such as `core.sshCommand`. Before,
  a prepared repo could run its own program with your rights in these two ways when you started a review. A
  review now shows the commits of a changed submodule, not the file changes in it; to review those, start the
  review in the submodule's folder (with `--base <old commit>` for its new commits). In a partial clone, a
  review or the review gate that needs a missing object now stops with an error. The README says what to do then.

### 1.0.50

- Security: a branch review no longer starts the program that the git config of the reviewed repo names to
  check commit signatures. Before, a repo with `log.showSignature=true` and its own `gpg.program` could run
  its own program with your rights when you started a review. The commit list of a review now never shows
  signature checks, also when your own git config turns them on.

### 1.0.49

- `/copilot:status` now shows your jobs also when the log of one job cannot be read. Before, it ended with an
  error and showed no job.
- The job with that log is shown with no progress lines.

### 1.0.48

- A queued background task whose Claude session has closed no longer starts, and is no longer marked failed.
  Before, it could still start Copilot when the session closed before the task's worker had started.
- The job stays queued and its log says why. `/copilot:cancel` removes it from the queue.

### 1.0.47

- The review gate now also stops a Copilot that still runs after its review job failed or was cancelled.
  Before, that Copilot ran on until you cancelled the job by hand. The block reason of a failed review then
  says that the process of the review no longer runs.
- The job keeps its status and its first error. When the gate cannot stop that Copilot either,
  `/copilot:cancel` can still stop it.

### 1.0.46

- A review or task now keeps its answer when Copilot has reported success but its process cannot be stopped.
  Before, only the error was shown and the answer was lost.
- The job is still marked failed. `/copilot:result` shows the answer and the error, `/copilot:status`
  names the process, and `/copilot:cancel` can stop it.

### 1.0.45

- A review now shows Copilot the exact end of a new (untracked) text file of at most 24 KB: spaces, empty
  lines, and whether the last line has a new line. Before, these were removed, so Copilot could not see such
  mistakes.
- The git settings `color.ui=always` and `color.diff=always` no longer put colour codes in a review. Before,
  they also stopped the split of a large diff into one file per changed file.
- The first line of the diff stat in a branch review keeps its leading space.

### 1.0.44

- A review of a large change now keeps its result when its patch folder cannot be deleted, for example
  because another program on Windows has a file there open. Before, that error replaced the review.
- The job log names the folder that stays, because it holds the whole diff. The plugin tries to delete it
  again when it removes the job.
- When a run failed and its Copilot still runs, `/copilot:cancel` can now stop that Copilot also when the
  patch folder cannot be deleted.
- The review gate no longer blocks because a patch folder cannot be deleted. A later gate tries again.

### 1.0.43

- A new (untracked) folder that is a git repo of its own no longer counts as a change when a review chooses
  what to review. Before, when it was the only change, the review was empty and missed the commits of the branch.
- The notes of 1.0.42 left out one fix: a review with `--base` or `--scope branch` no longer reads the working
  tree to choose what to review. Before, an error there stopped the review.

### 1.0.42

- A review that you start in a subfolder now also sees new (untracked) files in the rest of the repo when it
  chooses what to review. Before, when such files were the only change, it reviewed the branch and missed them.

### 1.0.41

- A review against the default branch is now correct when the repo also has a tag with the name of that branch,
  for example `main`. Before, git took the tag, so the review compared with the wrong commit and could be empty.
- With `--base main`, git still takes the tag. To name the branch, use `--base refs/heads/main`.

### 1.0.40

- A folder outside git now has one job list, also when you open it by a link or by a short Windows name.
  Before, each name had its own list, so jobs seemed to be missing.
- A folder with a very long name can now run jobs. Before, the plugin could not make the folder for its job
  state. The readable part of that folder's name now has at most 64 characters.
- Jobs of an older version are kept. When there is only a list from a link or a short name, the plugin goes on
  with that list. When there is also a list from the real name, the plugin uses that one, also when it is empty. The
  other list stays on disk, but its jobs are not shown, its review gate setting does not count, and the end of a
  session does not stop its jobs. If you opened such a folder by both names: stop its running jobs before the
  update, and after it, look with `/copilot:setup` if the review gate is still on.

### 1.0.39

- On Windows, another program, such as a virus scanner, can hold the lock file of the job state for a moment.
  The plugin now tries again to delete that file. Before, the lock could stay, and every later update of the
  jobs failed with `Timed out after 5000 ms waiting for the state lock`.
- When the lock file stays busy for longer, the next update of the same process deletes it.
- An update that was saved no longer gives an error because its lock file could not be deleted.

### 1.0.38

- When a Claude session ends while git does not answer, for example on a slow network drive, the plugin now
  still closes the session and stops its jobs. Before, it waited for git until Claude Code ended the hook, and
  the jobs went on. In a repository that uses `core.worktree` or `GIT_DIR`, it can still miss both then.

### 1.0.37

- The text of new (untracked) files now counts toward the 256 KB that a review puts in the prompt. Before,
  only the diff counted, so a folder with many small new files made a prompt that was far too big.
- When the diff and the new files are over 256 KB together, the prompt only names the new files. Copilot
  can read their text from a file in the review's patch folder.
- This holds for `/copilot:review`, `/copilot:adversarial-review` and the review gate.

### 1.0.36

- `/copilot:cancel` now stops the processes of a job also when its job file cannot be written, for example
  on a full disk. Before, the cancel failed and the processes went on.
- A background worker that stops early now leaves its job `failed`, not `running`, also when the job file
  cannot be written.
- Both need the job state to be written. When that fails too, the cancel still fails and stops nothing.

### 1.0.35

- A run no longer fails when its job log cannot be written, for example on a full disk or when another
  program holds the file. The run goes on and gives its result.
- When a progress line cannot be written to the log, a run that shows its progress says so once, with the
  reason. The plugin still tries to write each later line.

### 1.0.34

- A finished job no longer stays `running` when its job file cannot be written, for example on a full
  disk. `/copilot:status` shows its final status, and `/copilot:cancel` no longer acts on its old process
  ids.
- `/copilot:result` then says that the result could not be saved. It also gives the path of the job
  log, which can have the result.
- When a run fails, its Copilot process cannot be stopped and the job file is damaged, the new job file
  now keeps the id of that process.

### 1.0.33

- The focus text of `/copilot:adversarial-review` now reaches Copilot as you typed it. Before, the plugin
  removed backslashes and quotes and joined the lines, so `C:\repo\x` became `C:repox` and `it's` became
  `its`.
- Options must come before the text. The first word that is not an option of the command starts the text,
  so options after it are text too. For example, `/copilot:adversarial-review check auth --base main` no
  longer uses `main` as the base: write `--base main check auth`. The same holds for `/copilot:rescue`.
- Quotes around the focus text now stay in it.
- A backslash in an option value now stays, for example in `--cwd ".\worktrees\qa"`, when it stands
  before a letter, a digit, `_`, `.` or `-`, or at the end of the text.

### 1.0.32

- Security: the shell no longer reads the text that you type after a `/copilot:*` command. Before, a
  `$(...)` or a backtick in typed or pasted text could run a command with your rights. Now it is only text.
- The shell no longer changes your text, so a `$VAR` in it stays as you typed it. The plugin still splits
  the text into words itself, and that step still uses up quotes and backslashes.
- The shell also no longer changes a `/copilot:rescue` request, so quotes, backslashes and line breaks
  in it reach Copilot.
- The plugin refuses text with a line that is only `COPILOT_ARGUMENTS` (`COPILOT_REQUEST` for
  `/copilot:rescue`), because that line would end the text early. `/copilot:status`, `/copilot:result` and
  `/copilot:cancel` also refuse three backticks in a row.
- On Windows, all the commands need Git Bash. Without it, `/copilot:status`, `/copilot:result` and
  `/copilot:cancel` now say so.

### 1.0.31

- Security: in reviews and read-only tasks, Copilot can no longer read the `.git` folder. Before, it
  could open `.git/config`, where a remote URL can hold a token, and quote it in its answer, which the
  plugin saves in the job files. Copilot now refuses such a read, and the run goes on.
- A `--write` task can still read `.git`.
- The rule goes by the name `.git`. It does not cover a bare repo or a git folder with another name.
- A read-only task from an older version that has already read `.git` can still quote it when you
  resume it. Start a new task instead.

### 1.0.30

- `/copilot:adversarial-review` no longer fails at once when Copilot ends its last turn without an
  answer. It now asks Copilot once more in the same session to finish the review and give the verdict.
  The second try is read-only too. It costs one more request and more time.
- The output says when a second try was made. With `--json`, the result then has `secondTry: true`.
- If the second try has no answer either, the review fails with the same error as before.

### 1.0.29

- `/copilot:cancel` and the end of a Claude session no longer stop another program. Before, when a
  job's companion was killed, the job kept its process id. If the system gave that id to another
  program, a later cancel or the end of the session stopped that program and all that it started.
  Now the plugin checks that the process still belongs to the job. Cancel says when it does not.
- This also covers jobs that an older version saved. If the plugin cannot check a process, it does
  not stop it. The job keeps the process id, and you can run the cancel again. For a job that an older
  version had already cancelled, the plugin can often not tell. Cancel then names the process id, so
  that you can look at the process and end it by hand.
- A state lock whose owner has ended is now freed also when another program has the owner's process
  id. Before, each job command failed until that program ended.

### 1.0.28

- Reviews and read-only tasks no longer stop when Copilot searches text under the name `rg`. Before,
  the run ended with "Copilot started the tool "rg", which a read-only run does not allow", and its
  answer was lost. Copilot uses this name for its search tool with some models.
- Security: a read-only run no longer passes the variable `RIPGREP_CONFIG_PATH` to Copilot. So a
  ripgrep config file cannot make a text search run a program. The other settings in that file, such
  as extra ignore rules, no longer apply to these searches either. A `--write` task still gets the
  variable.

### 1.0.27

- Security, Windows only: the plugin no longer runs a `git.exe` or `taskkill.exe` from the working
  folder. Before, a repo that held such a file could run its own program with your rights when you
  started a review, unless the variable `NoDefaultCurrentDirectoryInExePath` was already set. The
  plugin now sets that variable itself, so only the PATH is searched.
- The programs that the plugin starts, such as Copilot, get the variable too. In a task, a
  `cmd.exe` command that runs a program in the current folder must name it with a path, such as
  `.\build.bat`.

### 1.0.26

- Setup, reviews and read-only tasks now find a `copilot login` whose token is in the system
  credential store on systems where Copilot finds it only through the account names in its own
  `config.json`, such as Linux with GNOME Keyring and Copilot CLI 1.0.105. Before, setup said
  "not logged in". Before each such run, the plugin copies the `host` and `login` of each
  logged-in account from your own Copilot folder into its own one, never a token, and removes them
  there after a logout.
- When Copilot is not logged in, the setup step about `COPILOT_GITHUB_TOKEN` now says when it
  applies: when `copilot login` asked to store the token in a plaintext config file.

### 1.0.25

- On Windows, a review no longer names the untracked files behind a directory junction. Git for
  Windows lists every file behind a junction, so their names reached Git Status and the file lists,
  and a junction to a git-ignored folder in the repo, such as `secrets/`, put that folder's text in
  the prompt. The junction is now shown once as skipped in the untracked files, as a folder link
  is on macOS and Linux; on Windows it has no Git Status line. Git still walks into a junction, so
  a junction to a big folder can make a review slow.

### 1.0.24

- A Copilot task whose prompt holds a double quote now runs. Before, it failed at once with
  "Session name must not contain double quotes.",
  because the plugin names Copilot's session after the start of the prompt. In the name, each
  double quote and ASCII control character now becomes a space, and a run of spaces becomes one;
  the prompt is unchanged.
- 1.0.23 was not published, so this release also brings its change: on macOS and Linux, each
  workspace's state folder, its `jobs` folder, and new job and log files are readable only by you,
  also when Claude Code gives the plugin a data folder (`CLAUDE_PLUGIN_DATA`). The plugin also
  tightens those folders when an older version made them.

### 1.0.23

- On macOS and Linux, each workspace's state folder, its `jobs` folder, and new job and log files
  are now readable only by you, also when Claude Code gives the plugin a data folder
  (`CLAUDE_PLUGIN_DATA`), which is the normal case. Before, only the fallback folder in your home
  folder was private; under Claude Code's data folder, the job files, which hold your prompts and
  Copilot's answers, were readable by others if that folder allowed it. The plugin also tightens a
  workspace's state and `jobs` folders that an older version made. It does not change an existing
  `state` folder above them, nor the data folder itself.

### 1.0.22

- A review no longer reads an untracked file behind a directory junction on Windows. Git for Windows
  lists the files behind a junction, so a junction in the repo that pointed outside it, for example
  at a folder with a key file, or at the repo's own `.git` folder, put those files' text in the
  prompt and in `untracked.md`. Such a file is now shown as `(skipped: symlink)`, as an untracked
  file link already was.

### 1.0.21

- A branch review now works in a clone whose `origin/HEAD` names a branch with no local copy, such
  as one made with `git clone -b <other branch>`. It compares against `origin/<name>`. Before, it failed with "merge-base HEAD main: ... Not a valid object name main".
  The review label then says "branch diff against origin/main".

### 1.0.20

- A process that was killed while it freed the state lock of an ended process no longer blocks every
  later change of the state. Before, each `/copilot:*` command, the SessionEnd hook and a job's last
  write failed with "... .reclaim belongs to process N, which is no longer running. Delete ... and
  retry" until the file was deleted by hand. The plugin now goes past such a file.
- When a change of the state times out because the lock's holder has ended, the message now says
  which process is freeing that lock ("Process N is freeing the lock of ended process M; retry when
  it finishes"), or "Process M has ended; retry". Before, it could say "Process M holds the lock",
  or advise deleting a file that a running process held.

### 1.0.19

- A review or task no longer fails with "Failed to parse Copilot JSON output" when Copilot reads,
  quotes or writes text that holds a line separator (U+2028) or a paragraph separator (U+2029),
  for example text copied from a web page or a Word document.

### 1.0.18

- A review now gives Copilot the whole diff in its prompt up to 256 KB, whatever the number of
  changed files. Before, a change of more than 2 files went to one patch file, which Copilot could
  read only in parts.
- Above 256 KB, a review gives Copilot one patch file per changed file, with a list that gives
  each file's line count and the change it holds. This also holds for the review gate.

### 1.0.17

- The active jobs table in `/copilot:status` keeps a value that holds `\|`, such as a job summary,
  in its own cell. Before, depending on the Markdown viewer, the `|` ended the cell or the backslash
  was lost.

### 1.0.16

- `/copilot:adversarial-review` now reads Copilot's verdict when Copilot writes a line of text
  before or after its one fenced JSON block. Before, the review failed with "Copilot did not return
  valid structured JSON". An answer with two fenced blocks still fails.

### 1.0.15

- When the review gate stops a review that ran past its limit, or that was stopped, its job now
  shows as `cancelled` with the gate's reason in `/copilot:status`, also when the review failed
  while the gate was stopping it. Before, on Windows, such a job could show as `failed` with the
  companion's own error.

### 1.0.14

- On Windows, when a Claude session ends, a slow or stuck `taskkill` can no longer make the hook
  pass its 5-second limit. Each `taskkill` now ends by the hook's deadline. A job whose stop did not
  finish in time keeps its process ids, so you can run `/copilot:cancel <job id>` again.
- On Windows, `/copilot:cancel` gives up on a `taskkill` that takes more than 5 seconds and says
  that the stop failed, so you can run it again. Before, it could wait with no end. The stop of
  Copilot after a run has the same 5-second limit.

### 1.0.13

- On Windows, when a Claude session ends with several running jobs, the plugin stops them all at
  the same time, in about a second. Before, it stopped them one after another, about a second
  each, so with three jobs Claude Code could stop the hook at its 5-second limit before it removed
  the stopped jobs.
- On Windows, `/copilot:cancel` stops the companion and its Copilot process at the same time, so it
  ends about a second sooner.

### 1.0.12

- On Windows, when `/copilot:cancel` cannot stop a child process that the job does not track, and
  whose parent has already exited, it names that process and says that a new cancel cannot reach
  it. Before, it only asked you to
  run cancel again.

### 1.0.11

- A large branch review keeps white space at the end of the last changed file name, such as a
  no-break space. Before, that one name lost it.

### 1.0.10

- `/copilot:status` shows a job's first line that says something as its summary. Before, a review
  could show a heading or a label, such as `## Review` or `**Findings**`.

### 1.0.9

- A run that fails because Copilot is not logged in now names `/copilot:setup` after Copilot's
  own error, in a task, a review, `/copilot:result` and the review gate.
- The review gate's message for a failed run gives the reason. Before, it showed the task's raw
  JSON output.

### 1.0.8

- `/copilot:rescue` shows why it cannot run Copilot. A missing or too old Copilot gives the error
  and `/copilot:setup` as the next step. A foreground run that fails at once, for example without a
  login, shows Copilot's error. Before, the answer was empty.

### 1.0.7

- On Windows, `/copilot:cancel` during Copilot's start reports the job cancelled. Before, it often
  failed with "The process with PID ... could not be terminated" for short-lived children that had
  already exited, and asked you to run it again.

### 1.0.6

- `/copilot:adversarial-review` asks Copilot for its JSON as plain text in the final message, not
  through a tool. Before, Copilot sometimes called a tool named `json`, and the review stopped with
  no verdict.
- A review whose last Copilot turn has no answer now says so. Before, it showed an earlier message,
  such as "Need to check what setup prints.", as the answer.

### 1.0.5

- `/copilot:result <job id>` with the full id of a queued or running job says that the job is still
  queued or running. Before, it could show the result of another job whose id starts with the same
  text, or say that no job was found.

### 1.0.4

- A review's Git Status keeps the leading space of its first line. Before, an unstaged change on
  the first line looked staged to Copilot. The status and most file lists also keep white space at
  the end of a file name, such as a no-break space.

### 1.0.3

- An option written as `--name=value` keeps every `=` in its value. Before, `--base=refs/x=y`
  gave `refs/x` without an error.

### 1.0.2

- A companion that is stopped while it takes the state lock no longer leaves an empty lock file.
  Before, every later command waited 5 seconds and then failed with "The lock has no readable
  owner", until you deleted the file by hand.

### 1.0.1

- A review shows a file name with non-ASCII letters as it is, in the status, the file lists and the
  patches. Before, it showed git's quoted form, such as `"caf\303\251.js"`.

### 1.0.0

- First release. `/copilot:review`, `/copilot:adversarial-review`, `/copilot:rescue`,
  `/copilot:status`, `/copilot:result`, `/copilot:cancel` and `/copilot:setup`, the
  `copilot-rescue` subagent, and the optional Stop-hook review gate. The plugin runs the Copilot CLI
  in prompt mode. The differences from the Codex plugin are in the README.

### 0.1.0

- Empty `copilot` plugin: manifests, license files and the version check. No commands yet.

## Codex plugin (upstream)

### 1.0.0

- Initial version of the Codex plugin for Claude Code
