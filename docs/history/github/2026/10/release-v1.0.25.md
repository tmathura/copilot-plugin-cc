---
kind: "release"
id: 426146314
tag: "v1.0.25"
name: "v1.0.25"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-28T00:44:14Z"
published_at: "2026-10-28T00:50:06Z"
target: "18421a3dc7a75a2dfbe3a7eb3dc6966bd56c3c61"
tag_commit: "18421a3dc7a75a2dfbe3a7eb3dc6966bd56c3c61"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.25"
---

# Release v1.0.25

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-28T00:50:06Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.25

- On Windows, a review no longer names the untracked files behind a directory junction. Git for
  Windows lists every file behind a junction, so their names reached Git Status and the file lists,
  and a junction to a git-ignored folder in the repo, such as `secrets/`, put that folder's text in
  the prompt. The junction is now shown once as skipped in the untracked files, as a folder link
  is on macOS and Linux; on Windows it has no Git Status line. Git still walks into a junction, so
  a junction to a big folder can make a review slow.


## What's Changed
* [#149] Show an untracked folder link once, with nothing behind it by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/154


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.24...v1.0.25
