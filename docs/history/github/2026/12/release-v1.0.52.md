---
kind: "release"
id: 498890122
tag: "v1.0.52"
name: "v1.0.52"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T21:37:42Z"
published_at: "2026-12-26T21:43:35Z"
target: "9b87246b7303dd669dec1bf1df67cfeae728a1f1"
tag_commit: "9b87246b7303dd669dec1bf1df67cfeae728a1f1"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.52"
---

# Release v1.0.52

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T21:43:35Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.52

- A review or task now ends also when Copilot has exited but a process that it started still runs and holds
  its output open. Before, the job stayed `running` until that process ended.
- The plugin waits about 6 seconds for more output first. Output that comes later is not read.

## What's Changed
* [#337] Export the history of #337 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/341
* [#340] Accept a kept job in the SessionEnd tests by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/342
* [#340] Export the history of #340 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/343
* [#305] End a run when Copilot is gone but its output is open by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/344


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.51...v1.0.52
