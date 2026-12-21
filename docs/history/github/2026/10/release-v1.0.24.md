---
kind: "release"
id: 426096607
tag: "v1.0.24"
name: "v1.0.24"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-27T23:21:12Z"
published_at: "2026-10-27T23:25:36Z"
target: "a4be2470d73733cad5d39a5d30dd2bfc601e031a"
tag_commit: "a4be2470d73733cad5d39a5d30dd2bfc601e031a"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.24"
---

# Release v1.0.24

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-27T23:25:36Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.24

- A Copilot task whose prompt holds a double quote now runs. Before, it failed at once with
  "Session name must not contain double quotes.",
  because the plugin names Copilot's session after the start of the prompt. In the name, each
  double quote and ASCII control character now becomes a space, and a run of spaces becomes one;
  the prompt is unchanged.
- 1.0.23 was not published, so this release also brings its change: on macOS and Linux, each
  workspace's state folder, its `jobs` folder, and new job and log files are readable only by you,
  also when Claude Code gives the plugin a data folder (`CLAUDE_PLUGIN_DATA`). The plugin also
  tightens those folders when an older version made them.


## What's Changed
* [#126] Make the state folders and job files owner-only by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/150
* [#151] Keep the session name free of characters Copilot CLI refuses by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/152


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.22...v1.0.24
