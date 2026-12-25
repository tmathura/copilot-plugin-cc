---
kind: "release"
id: 497783093
tag: "v1.0.37"
name: "v1.0.37"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-25T22:20:15Z"
published_at: "2026-12-25T22:24:55Z"
target: "445607eec704a80f1dec1bd07627130d1b5f1def"
tag_commit: "445607eec704a80f1dec1bd07627130d1b5f1def"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.37"
---

# Release v1.0.37

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-25T22:24:55Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.37

- The text of new (untracked) files now counts toward the 256 KB that a review puts in the prompt. Before,
  only the diff counted, so a folder with many small new files made a prompt that was far too big.
- When the diff and the new files are over 256 KB together, the prompt only names the new files. Copilot
  can read their text from a file in the review's patch folder.
- This holds for `/copilot:review`, `/copilot:adversarial-review` and the review gate.

## What's Changed
* [#283] Export the history of #283 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/296
* [#223] Count the text of new files toward the review limit by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/299


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.36...v1.0.37
