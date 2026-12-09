---
kind: "release"
id: 412948167
tag: "v1.0.13"
name: "v1.0.13"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-14T16:33:33Z"
published_at: "2026-10-14T16:38:59Z"
target: "28a38d694a3b7d80bcdee694d4c8a6cca4fc61a4"
tag_commit: "28a38d694a3b7d80bcdee694d4c8a6cca4fc61a4"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.13"
---

# Release v1.0.13

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-14T16:38:59Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.13

- On Windows, when a Claude session ends with several running jobs, the plugin stops them all at
  the same time, in about a second. Before, it stopped them one after another, about a second
  each, so with three jobs Claude Code could stop the hook at its 5-second limit before it removed
  the stopped jobs.
- On Windows, `/copilot:cancel` stops the companion and its Copilot process at the same time, so it
  ends about a second sooner.


## What's Changed
* [#51] Upgrade Spec Kit to the v1.1.3 release by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/52
* [#53] Add the Spec Kit bug extension for bug tickets by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/54
* [#55] Choose the planning mode by whether the change touches the plugin by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/56
* [#57] Move the cpcc-workflow skills into the repo by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/58
* [#59] Add bug notes for old bugs and number spec and bug folders by issue by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/62
* [#64] Write down the ticket standard and make every issue follow it by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/65
* [#66] Rename the cpcc-workflow skills to workflow-* by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/67
* [#68] Move the manual release run to after the merge by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/70
* [#69] Add the workflow-auto skill and the release run by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/71
* [#73] Rename the workflow-start skill to workflow-manual by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/74
* [#72] Run Windows stops at the same time and fix three timing tests by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/75


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.12...v1.0.13
