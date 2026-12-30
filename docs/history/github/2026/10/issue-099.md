---
kind: "issue"
number: 99
title: "Leave no timer process running after a background call ends"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-20T00:38:56Z"
updated_at: "2026-12-30T22:38:22Z"
closed_at: "2026-10-20T04:53:36Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/99"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,39]
---

# Issue #99: Leave no timer process running after a background call ends

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-20T00:38:56Z, https://github.com/tmathura/copilot-plugin-cc/issues/99

## Problem

REFERENCE.md "Background calls" starts a background `sleep 1800` with each Codex or Copilot call and stops it with `TaskStop` when the call ends. On Windows, `TaskStop` ends the Git Bash shell but not its `sleep.exe` child, so each timer keeps running for its full 30 minutes.

Seen on 2026-10-20 in a `workflow-auto` run (#60 and #84): 15 `sleep.exe 1800` processes were still running after their timers had been stopped. In the v1.0.15 release run, Windows had given one of them the pid of step 4's Copilot process (10832) after that Copilot ended. So cleanup found the pid "still answering". By the rule, that would have made the run `unsure` and held the release. The run could go on only because the process's name and start time showed it was the session's own step 6 timer.

## Expected behaviour

A stopped timer leaves no process. Release-run cleanup does not find leftover timers under pids that it recorded.

## Solution requirements

- Change only the workflow skills (`.claude/skills/workflow-*`) and REFERENCE.md.
- Keep the 30-minute limit on each background call, and keep the rules for a call that is still running when its limit ends.
- Keep it in bash, with the tools that REFERENCE.md "Shell and paths" lists, on macOS, Linux and Windows. For example, put the limit on the call itself, so that there is no separate timer to stop. Or use a timer that `TaskStop` ends completely. (`timeout` from coreutils is in Git Bash and on Linux, but macOS does not ship it.)
- Cover the release run's background `claude -p` calls and the Stop hook, which follow the same rule.

## Acceptance criteria

- [x] REFERENCE.md "Background calls" and the release run's "Commands" use a limit that leaves no process once the call ends or is stopped.
- [x] On Windows, after a round with both reviewers, no `sleep.exe` started by the round is still running.
- [x] The release-run rules do not depend on a timer process that can reuse a recorded pid.



## Plan comparison

- **Agree:** Claude, Codex and Copilot find the same root cause: a separate timer that `TaskStop` does not end on Windows. All three keep the 30-minute limit and the rules for a call that is still running at its limit. None uses `timeout`, because stock macOS does not have it. All three cover the release run's calls.
- **Differ:** Codex and Copilot both add a Node wrapper script that runs each call with its own deadline and stops its process tree, plus tests for it. Claude uses `exec` on the existing commands instead. Tests on Windows showed that `TaskStop` leaves a `sleep.exe` (or an `env.exe`) that the shell started, unless the shell has become that command with `exec`. A subshell around the `exec` brings the leak back. This needs no new file, no new exit-code rule and no new tests. A wrapper would also stop a reviewer's children at the limit, which the issue does not ask for; the existing "possible leftover" rules cover them.
- **Plan review (6 rounds):** each release background call and step 9's `gh run watch` get their own timer. The rule names the one allowed form: the `MAIN=` and `WT_ROOT=` lines, an optional `cd "<dir>" &&`, then one `exec <program>` with at most a `< <file>` redirect, and nothing after it. Step 9's `sleep 30` waits and `workflow-auto`'s CodeRabbit wait use `exec` too. A running `exec env … claude -p` stopped with `TaskStop` left no process.
