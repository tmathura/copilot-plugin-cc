---
kind: "release"
id: 425598507
tag: "v1.0.22"
name: "v1.0.22"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-27T14:45:28Z"
published_at: "2026-10-27T14:53:43Z"
target: "3f8360249cfe285b442faf052f6790fbe7aa6bbe"
tag_commit: "3f8360249cfe285b442faf052f6790fbe7aa6bbe"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.22"
---

# Release v1.0.22

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-27T14:53:43Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.22

- A review no longer reads an untracked file behind a directory junction on Windows. Git for Windows
  lists the files behind a junction, so a junction in the repo that pointed outside it, for example
  at a folder with a key file, or at the repo's own `.git` folder, put those files' text in the
  prompt and in `untracked.md`. Such a file is now shown as `(skipped: symlink)`, as an untracked
  file link already was.


## What's Changed
* [#122] Skip reviews with no user and count CodeRabbit's check run by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/147
* [#110] Skip untracked files whose real path is outside the repo by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/148


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.21...v1.0.22
