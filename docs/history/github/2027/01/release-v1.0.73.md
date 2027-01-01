---
kind: "release"
id: 506576287
tag: "v1.0.73"
name: "v1.0.73"
draft: false
prerelease: false
author: "tmathura"
created_at: "2027-01-01T14:43:52Z"
published_at: "2027-01-01T14:52:24Z"
target: "dbe1445a8949f419532806260c0e82a1eea3a109"
tag_commit: "dbe1445a8949f419532806260c0e82a1eea3a109"
url: "https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.73"
---

# Release v1.0.73

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Notes** by `tmathura`, 2027-01-01T14:52:24Z, https://github.com/tmathura/copilot-plugin-cc/releases/tag/v1.0.73

- When there is nothing to review, `/copilot:review` and `/copilot:adversarial-review` now stop at once and say so, for
  example `Nothing to review: the working tree diff is empty.` Before, they started Copilot for a review of nothing.
- Such a review no longer shows up in `/copilot:status`.
- A script that runs `review` with no changes now gets exit code 1, the message on stderr and no JSON. Before, the exit
  code was 0.
- With the git setting `diff.relative` on, a review from a subfolder now also sees changed files elsewhere in the repo
  when it looks for changes.
- The review gate did not change. It also checks Claude's last message, so it still runs when there are no changes.

## What's Changed
* [#524] Export the history of #524 by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/532
* [#508] Stop a review with no changes before Copilot starts by @tmathura in https://github.com/tmathura/copilot-plugin-cc/pull/533


**Full Changelog**: https://github.com/tmathura/copilot-plugin-cc/compare/v1.0.72...v1.0.73
