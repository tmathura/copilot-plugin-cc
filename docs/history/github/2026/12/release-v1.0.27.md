---
kind: "release"
id: 495230516
tag: "v1.0.27"
name: "v1.0.27"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-23T21:00:52Z"
published_at: "2026-12-23T21:04:38Z"
target: "52f2a7a25f7c546b600d859d43d9e1c439722f67"
tag_commit: "52f2a7a25f7c546b600d859d43d9e1c439722f67"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.27"
---

# Release v1.0.27

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-23T21:04:38Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.27

- Security, Windows only: the plugin no longer runs a `git.exe` or `taskkill.exe` from the working
  folder. Before, a repo that held such a file could run its own program with your rights when you
  started a review, unless the variable `NoDefaultCurrentDirectoryInExePath` was already set. The
  plugin now sets that variable itself, so only the PATH is searched.
- The programs that the plugin starts, such as Copilot, get the variable too. In a task, a
  `cmd.exe` command that runs a program in the current folder must name it with a path, such as
  `.\build.bat`.

## What's Changed
* [#160] Accept the release run table on the PR as proof by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/161
* [#158] Move the spec folders to .specify/specs by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/164
* [#166] Add the after-compaction hook and the 400k compaction window by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/170
* [#167] Split the workflow reference into files read at their step by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/171
* [#168] Build the spec review page in a Sonnet subagent by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/174
* [#162] Keep the history of each change in the repo, and backfill it by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/212
* [#162] Export the history of #162 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/213
* [#183] End a review loop when no finding changes a contract by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/214
* [#183] Export the history of #183 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/216
* [#200] Print short test output in the ticket workflow by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/228
* [#184] Keep the spec review page out of the local reviews by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/230
* [#184] Export the history of #184 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/231
* [#205] Split workflow-manual into step files by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/232
* [#205] Export the history of #205 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/233
* [#172] Load only the release run parts that an auto start needs by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/234
* [#172] Export the history of #172 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/235
* [#188] Keep the reviewers in one list with one file per reviewer by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/236
* [#188] Export the history of #188 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/237
* [#198] Run implementation, tests and finding checks in subagents by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/238
* [#198] Export the history of #198 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/239
* [#199] Remove rules for rare cases from the workflow skills by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/240
* [#199] Export the history of #199 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/241
* [#201] State each spec fact in one file, with no operating steps by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/242
* [#201] Export the history of #201 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/243
* [#244] Pause the macOS job in CI by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/245
* [#244] Export the history of #244 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/246
* [#227] Run git and taskkill only from the PATH on Windows by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/256


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.26...v1.0.27
