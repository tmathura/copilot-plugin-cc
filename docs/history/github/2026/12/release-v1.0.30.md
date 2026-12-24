---
kind: "release"
id: 496632351
tag: "v1.0.30"
name: "v1.0.30"
draft: false
prerelease: false
author: "tmathura"
created_at: "2026-12-24T21:31:07Z"
published_at: "2026-12-24T21:34:52Z"
target: "6196d9950b48345e1f10140b601c6029fd662d27"
tag_commit: "6196d9950b48345e1f10140b601c6029fd662d27"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.30"
---

# Release v1.0.30

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2026-12-24T21:34:52Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.30

- `/copilot:adversarial-review` no longer fails at once when Copilot ends its last turn without an
  answer. It now asks Copilot once more in the same session to finish the review and give the verdict.
  The second try is read-only too. It costs one more request and more time.
- The output says when a second try was made. With `--json`, the result then has `secondTry: true`.
- If the second try has no answer either, the review fails with the same error as before.

## What's Changed
* [#114] Export the history of #114 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/266
* [#159] Ask once more when a review ends with an empty last turn by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/267


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.29...v1.0.30
