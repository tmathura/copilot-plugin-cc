---
kind: "release"
id: 409841678
tag: "v1.0.0"
name: "Initial Release"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-10-11T18:17:09Z"
published_at: "2026-10-11T18:23:22Z"
target: "c7271ad61dc97d4231b8d5a6eaf571dc168b5331"
tag_commit: "c7271ad61dc97d4231b8d5a6eaf571dc168b5331"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.0"
---

# Release v1.0.0: Initial Release

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-10-11T18:23:22Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.0

- First release. `/copilot:review`, `/copilot:adversarial-review`, `/copilot:rescue`,
  `/copilot:status`, `/copilot:result`, `/copilot:cancel` and `/copilot:setup`, the
  `copilot-rescue` subagent, and the optional Stop-hook review gate. The plugin runs the Copilot CLI
  in prompt mode. The differences from the Codex plugin are in the README.

## What's Changed
* [#1] Initialise Spec Kit with the Claude Code integration by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/2
* [#3] Ratify the constitution and add lean project docs by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/4
* [#5] Choose the Copilot transport and map the Codex calls by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/13
* [#6] Add the base layout, version check, CI and test setup by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/14
* [#7] Port the shared runtime modules by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/15
* [#8] Add the Copilot adapter, prompt-mode transport and /copilot:setup by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/19
* [#9] Add /copilot:review and /copilot:adversarial-review by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/20
* [#10] Add /copilot:rescue and the background job commands by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/21
* [#11] Add the Stop-hook review gate and session hooks by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/23
* [#12] Release 1.0.0 with full docs and a separate plugin data folder by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/24

## New Contributors
* @tmathura made their first contribution in https://github.com/tmathura/copilot-plugin-cc/pull/2

**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/commits/v1.0.0
