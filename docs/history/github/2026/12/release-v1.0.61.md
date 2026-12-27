---
kind: "release"
id: 499276126
tag: "v1.0.61"
name: "v1.0.61"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-27T07:02:13Z"
published_at: "2026-12-27T07:08:13Z"
target: "423eb5aa8df3a8fbd09a84c1aaee0e02e5371b08"
tag_commit: "423eb5aa8df3a8fbd09a84c1aaee0e02e5371b08"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.61"
---

# Release v1.0.61

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-27T07:08:13Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.61

- `/copilot:status <job id> --wait --timeout-ms 0` now looks at the job once and does not wait. Before, it waited up
  to 4 minutes.
- A review, a background task and `/copilot:status --wait` now start fewer `git` and `copilot` processes, because the
  plugin no longer asks for the same fact again. This saves time, most of all on Windows. A background task that
  you start with `--cwd` for another folder still checks the Copilot version twice.
- Code that nothing used is gone.

## What's Changed
* [#127] Export the history of #127 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/368
* [#124] Remove code that has no caller or runs twice by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/369


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.60...v1.0.61
