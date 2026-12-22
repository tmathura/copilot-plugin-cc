---
kind: "issue"
number: 225
title: "Use one job list for a workspace that is opened by another name"
state: "open"
state_reason: null
labels: ["bug"]
author: "tmathura"
created_at: "2026-12-22T15:29:53Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/225"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,36]
---

# Issue #225: Use one job list for a workspace that is opened by another name

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-22T15:29:53Z, https://github.com/tmathura/copilot-plugin-cc/issues/225

## Problem

`resolveStateDir` (`plugins/copilot/scripts/lib/state.mjs:64`) takes the hash from the real path, but the readable part of the folder name from the path as given. For a folder outside git, a link or a short Windows name then gives a second state folder, so jobs seem to be missing.

Reproduced on 2026-12-22: the folder `real` and a junction `alias` to it give `real-40ee6fc957a839e1` and `alias-40ee6fc957a839e1`.

The readable part also has no length limit. With a workspace folder name of about 239 characters or more, the system refuses the state folder.

Found while the same code was ported in tmathura/antigravity-plugin-cc (PR #14), where it is fixed. The code here is unchanged since `5fef77a` (version 1.0.26).

## Expected behaviour

One workspace has one state folder, whatever name it is opened by. A very long folder name works.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Take the readable part from the real path too, and limit its length.
- Existing installs can have a state folder with the old name. Decide what happens to those jobs, and say so in the changelog.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] A test proves that a link and its target use the same state folder.
- [ ] A test proves that a folder name of 250 characters works.
- [ ] Jobs of an older version are kept, or the changelog says why not.
- [ ] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass.
