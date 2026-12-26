---
kind: "release"
id: 497881653
tag: "v1.0.39"
name: "v1.0.39"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-26T00:38:41Z"
published_at: "2026-12-26T00:43:26Z"
target: "ea0600218eab78168f9a8d9540add5ec7637dfa7"
tag_commit: "ea0600218eab78168f9a8d9540add5ec7637dfa7"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.39"
---

# Release v1.0.39

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-26T00:43:26Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.39

- On Windows, another program, such as a virus scanner, can hold the lock file of the job state for a moment.
  The plugin now tries again to delete that file. Before, the lock could stay, and every later update of the
  jobs failed with `Timed out after 5000 ms waiting for the state lock`.
- When the lock file stays busy for longer, the next update of the same process deletes it.
- An update that was saved no longer gives an error because its lock file could not be deleted.

## What's Changed
* [#116] Export the history of #116 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/302
* [#224] Free a state lock that another program holds for a moment by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/303


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.38...v1.0.39
