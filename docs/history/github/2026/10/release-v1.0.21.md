---
kind: "release"
id: 425227585
tag: "v1.0.21"
name: "v1.0.21"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-27T08:59:06Z"
published_at: "2026-10-27T09:07:10Z"
target: "802053ce720265ff3ee474ce00f5eef3950a7e52"
tag_commit: "802053ce720265ff3ee474ce00f5eef3950a7e52"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.21"
---

# Release v1.0.21

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-27T09:07:10Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.21

- A branch review now works in a clone whose `origin/HEAD` names a branch with no local copy, such
  as one made with `git clone -b <other branch>`. It compares against `origin/<name>`. Before, it failed with "merge-base HEAD main: ... Not a valid object name main".
  The review label then says "branch diff against origin/main".


## What's Changed
* [#112] Use the remote branch when the default branch has no local ref by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/146


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.20...v1.0.21
