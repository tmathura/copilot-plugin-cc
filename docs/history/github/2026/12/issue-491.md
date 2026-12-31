---
kind: "issue"
number: 491
title: "Decide in April 2027 whether to raise the minimum Node version"
state: "open"
state_reason: null
labels: ["enhancement","question"]
author: "tmathura"
created_at: "2026-12-31T07:52:22Z"
updated_at: "2026-12-31T07:52:23Z"
closed_at: null
url: "https://github.com/tmathura/copilot-plugin-cc/issues/491"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,39]
---

# Issue #491: Decide in April 2027 whether to raise the minimum Node version

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-12-31T07:52:22Z, https://github.com/tmathura/copilot-plugin-cc/issues/491

**Do not start before April 2027.** This issue stays open until then. The `question` label keeps `workflow-auto` from taking it. Only the owner removes that label.

The owner made this decision for the sister repos on 2026-12-26 (tmathura/antigravity-plugin-cc#124, tmathura/claude-runway#207), and for this repo on 2026-12-31.

## Problem

The plugin supports Node 22 and later (`engines` in `package.json`), and CI runs on Node 22. Node 22 gets no more fixes after 2027-04-30 ([release schedule](https://github.com/nodejs/Release#release-schedule)). After that date, the minimum version of the plugin is one that Node no longer supports.

A higher minimum has no gain that we know of now, and it would drop users on Node 22 and 24. So the minimum stays for now, and `@types/node` belongs at 22 with it. With newer types, the type check accepts an API that Node 22 does not have.

`.github/dependabot.yml` already leaves out new major versions of `@types/node`. If such a PR comes anyway before this issue is decided, close it with a comment that links here. Updates to a newer 22.x version are fine.

## Expected behaviour

In April 2027, the owner decides whether to raise the minimum Node version, and to which version. The minimum, the types, CI and the docs then name the same version.

## Solution requirements

- Read the release schedule again. On 2026-12-26 it gave these end dates: Node 24 on 2028-04-30, and Node 26 on 2029-04-30.
- Check what users would lose, and whether the plugin gains from a newer version. Node 24 is the first candidate, because it drops fewer users than Node 26.
- Check which Node version the Copilot CLI needs then. Today it needs Node 22, and the constitution and the docs give that as the reason for the minimum.
- If the minimum goes up, change these together: `engines` in `package.json`, `@types/node`, `node-version` in `.github/workflows/pull-request-ci.yml`, and each text that names Node 22: the constitution (by its own amendment steps), `README.md`, `CONTRIBUTING.md`, `docs/configuration.md` and `docs/conventions.md`. Search the repo for other places.
- Decide the planning mode and the release level then. A higher minimum breaks use for people on the old version.
- If the minimum stays, write the reason in a comment and close this issue as not planned.

## Acceptance criteria

- [ ] The owner's decision, with its reason, is in a comment on this issue.
- [ ] If the minimum goes up: `engines`, `@types/node`, CI and the docs name the same Node version.
- [ ] If the minimum goes up: the tests pass in CI on the new minimum version.
