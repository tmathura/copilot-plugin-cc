---
kind: "release"
id: 498774946
tag: "v1.0.51"
name: "v1.0.51"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T19:19:30Z"
published_at: "2026-12-26T19:25:03Z"
target: "f253cebc7b5abec23e287579188977ad4dce8997"
tag_commit: "f253cebc7b5abec23e287579188977ad4dce8997"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.51"
---

# Release v1.0.51

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T19:25:03Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.51

- Security: a review no longer starts a diff program that the git config of a changed submodule names, and it no
  longer fetches an object that the repo lacks, which could start a program such as `core.sshCommand`. Before,
  a prepared repo could run its own program with your rights in these two ways when you started a review. A
  review now shows the commits of a changed submodule, not the file changes in it; to review those, start the
  review in the submodule's folder (with `--base <old commit>` for its new commits). In a partial clone, a
  review or the review gate that needs a missing object now stops with an error. The README says what to do then.

## What's Changed
* [#335] Export the history of #335 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/338
* [#337] Start no program from git config in a review by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/339


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.50...v1.0.51
