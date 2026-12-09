# #45 Name /copilot:setup when a Copilot run fails because there is no login

<!-- header: `npm run history` rewrites the lines down to the next marker -->
- Issue: [#45](../../github/2026/10/issue-045.md), label `bug`
- PR: [#47](../../github/2026/10/pull-047.md), merged 2026-10-12
- Commit on `main`: `9bf0ce4c9b6c6b200bd1a8fedccae2e3593784c7`
- State: released as v1.0.9 ([release](../../github/2026/10/release-v1.0.9.md), no release run table on the PR)
- Planning notes: [`.specify/bugs/045-setup-hint-missing-login/`](../../../../.specify/bugs/045-setup-hint-missing-login)
<!-- fields: `npm run history` fills a field only while it holds generated text -->
- Backfilled: 2026-12-09, from the sources that git and GitHub hold. Sources: the raw copies of issue #45 and PR #47, the bug folder `.specify/bugs/045-setup-hint-missing-login/`. The session transcripts were not read.

## What changed

See `## Change` in [PR #47](../../github/2026/10/pull-047.md).

## Why

See `## Problem` and `## Change` in [PR #47](../../github/2026/10/pull-047.md).

## Options dropped

An extra login check before each run was not added, because it costs a premium request. (Source: `## Change` in [PR #47](../../github/2026/10/pull-047.md).) Matching other login error texts was rejected, because there was no evidence of them. (Source: `## Review rounds` in [PR #47](../../github/2026/10/pull-047.md).)

## What was checked

See `## Testing` in [PR #47](../../github/2026/10/pull-047.md).

## Review result

See `## Review rounds` in [PR #47](../../github/2026/10/pull-047.md).

## Left open

The hint depends on `NOT_LOGGED_IN_PATTERN`; another wording of Copilot's login error gets no hint. (Source: "Residual Risks" in [test.md](../../../../.specify/bugs/045-setup-hint-missing-login/test.md).) The fix notes list no follow-up. (Source: "Follow-ups" in [fix.md](../../../../.specify/bugs/045-setup-hint-missing-login/fix.md).)
