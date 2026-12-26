---
kind: "release"
id: 498110239
tag: "v1.0.41"
name: "v1.0.41"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T06:14:53Z"
published_at: "2026-12-26T06:19:43Z"
target: "f11459d1ce6e57ef42e14964025e980cdcf48020"
tag_commit: "f11459d1ce6e57ef42e14964025e980cdcf48020"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.41"
---

# Release v1.0.41

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T06:19:43Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.41

- A review against the default branch is now correct when the repo also has a tag with the name of that branch,
  for example `main`. Before, git took the tag, so the review compared with the wrong commit and could be empty.
- With `--base main`, git still takes the tag. To name the branch, use `--base refs/heads/main`.

## What's Changed
* [#225] Export the history of #225 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/313
* [#222] Review against the default branch, not a tag of its name by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/315


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.40...v1.0.41
