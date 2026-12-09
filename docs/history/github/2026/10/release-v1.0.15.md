---
kind: "release"
id: 417886078
tag: "v1.0.15"
name: "v1.0.15"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-20T00:30:00Z"
published_at: "2026-10-20T00:37:33Z"
target: "223b6350bb88b08417a35fdcbd8ff8ae6053893c"
tag_commit: "223b6350bb88b08417a35fdcbd8ff8ae6053893c"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.15"
---

# Release v1.0.15

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-20T00:37:33Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.15

- When the review gate stops a review that ran past its limit, or that was stopped, its job now
  shows as `cancelled` with the gate's reason in `/copilot:status`, also when the review failed
  while the gate was stopping it. Before, on Windows, such a job could show as `failed` with the
  companion's own error.


## What's Changed
* [#63] Run CI on main after merge and require it before merge by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/79
* [#81] Split the runtime tests into smaller files by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/83
* [#82] Add blind plans and run the code reviews in one round by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/85
* [#86] Judge review findings against the old behaviour by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/87
* [#80] Set up the repo settings, Dependabot and community files by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/88
* [#60] Install dev dependencies in each ticket worktree by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/96
* [#84] Keep a stopped gate job cancelled when it was saved as failed by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/97


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.14...v1.0.15
