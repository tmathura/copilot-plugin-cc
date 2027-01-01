---
kind: "release"
id: 505993747
tag: "v1.0.65"
name: "v1.0.65"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T00:52:16Z"
published_at: "2027-01-01T00:59:55Z"
target: "a1720bfcfb04e7b19eac657cace3ef5b067cead0"
tag_commit: "a1720bfcfb04e7b19eac657cace3ef5b067cead0"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.65"
---

# Release v1.0.65

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T00:59:55Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.65

- When a Claude session ends, its jobs are now also stopped when that takes some seconds. Before, Claude Code could
  end the hook too early, most of all on Windows. The job was then marked cancelled, but its Copilot could still run
  and change files.
- The clean-up now goes on for up to 12 seconds after the session has ended. In this time, Windows cannot delete the
  folder of the plugin.
- When you resume a session at once, a job that you start in it is not stopped by this clean-up.
- An error of this clean-up is no longer shown. The jobs then stay in the list of the session, and
  `/copilot:cancel <job id>` stops them.

## What's Changed
* [#490] Export the history of #490 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/494
* [#492] Check types against the oldest supported Node version by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/495
* [#492] Export the history of #492 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/496
* [#163] Record what the first PC still knows by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/497
* [#163] Export the history of #163 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/498
* [#503] Clean up a session's jobs in a detached process by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/510


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.64...v1.0.65
