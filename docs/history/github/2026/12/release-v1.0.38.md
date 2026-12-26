---
kind: "release"
id: 497846756
tag: "v1.0.38"
name: "v1.0.38"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T23:51:35Z"
published_at: "2026-12-25T23:56:25Z"
target: "3aafca36fe2e475c6f148b9bab77d898dc28c42b"
tag_commit: "3aafca36fe2e475c6f148b9bab77d898dc28c42b"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.38"
---

# Release v1.0.38

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T23:56:25Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.38

- When a Claude session ends while git does not answer, for example on a slow network drive, the plugin now
  still closes the session and stops its jobs. Before, it waited for git until Claude Code ended the hook, and
  the jobs went on. In a repository that uses `core.worktree` or `GIT_DIR`, it can still miss both then.

## What's Changed
* [#223] Export the history of #223 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/300
* [#116] Give git a time limit when a session ends by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/301


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.37...v1.0.38
