---
kind: "issue"
number: 8
title: "Add the Copilot adapter and /copilot:setup"
state: "closed"
state_reason: "completed"
labels: ["enhancement"]
author: "tmathura"
created_at: "2026-10-08T01:11:49Z"
updated_at: "2026-10-13T20:02:45Z"
closed_at: "2026-10-08T22:24:00Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/8"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria"]
body_text: true
body_lines: [10,39]
---

# Issue #8: Add the Copilot adapter and /copilot:setup

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-10-08T01:11:49Z, https://github.com/tmathura/copilot-plugin-cc/issues/8

## Problem
The plugin cannot call Copilot yet. It needs the adapter, the prompt-mode transport helper, a launcher that needs no shell, and `/copilot:setup`, which checks that Copilot is ready.

Spec: `specs/005-copilot-plugin-port/` (from #5): `spec.md`, `plan.md`, `research.md`, `call-site-map.md`, `data-model.md`, `contracts/`, `tasks.md`.

Upstream is openai/codex-plugin-cc at commit `db52e28f4d9ded852ab3942cea316258ae4ef346` (v1.0.6). The transport is prompt mode (`copilot --output-format json`, prompt on stdin); see `research.md` §6 and §7.

Follow the "Rules for every porting task" at the top of `tasks.md`: read each upstream file line by line, apply its rows in `call-site-map.md`, mark changed files, and list the ported files and the upstream commit in the PR. Add this ticket's differences to the README section "Differences from the Codex plugin".

## Expected behaviour
`/copilot:setup` reports a ready Copilot, or says what is wrong and what to do: Copilot missing, a version below 1.0.93, or not logged in. It turns the review gate on and off. Only `scripts/lib/copilot.mjs` builds Copilot arguments and decides permissions.

## Solution requirements
- Do `tasks.md` Phase 4, tasks T036 to T048.
- `scripts/lib/prompt-mode.mjs` (port of `app-server.mjs`): spawn without a shell, send the prompt on stdin, read JSON events from stdout, and kill the process tree 5 s after `result` if the process has not exited. On macOS and Linux, start Copilot as its own process group (`detached: true`), and have the companion stop that group on `SIGTERM` and `SIGINT` (`research.md` §7, process groups).
- `scripts/lib/copilot.mjs` (port of `codex.mjs`): `resolveLauncher("copilot")` from `process.mjs`; the read-only and write profiles (`research.md` §3: `--available-tools`, `--deny-tool`, `--secret-env-vars`, a plugin-owned `COPILOT_HOME` and a scrubbed environment for read-only runs, `--sandbox` for write runs); the version floor 1.0.93, checked with `--no-auto-update --version` (`research.md` §5); the login check (one tiny read-only prompt); `runPromptModeTurn` with the forbidden-tool stop.
- Ask the owner to log out once, record Copilot's real "not logged in" output, and copy it into the fake.
- When the login check fails, setup names both `!copilot login` and `COPILOT_GITHUB_TOKEN`: without an OS credential store the login lives in a file under the user's `COPILOT_HOME`, which the plugin home cannot see (`research.md` §3).
- Hand-written `prompt-mode-protocol.d.ts`, `tsconfig.prompt-mode.json`, the `build` script, and devDependencies `typescript` and `@types/node`. Add `npm run build` to CI.
- The companion's `setup` subcommand, `commands/setup.md`, `skills/copilot-cli-runtime/SKILL.md` and `docs/configuration.md`.
- Never pass `--allow-all-tools`, `--allow-all`, `--yolo` or `--allow-all-paths`.

## Acceptance criteria
- [ ] Tests cover a missing CLI, an old version, no login, a line that is not JSON, output cut off before `result`, a non-zero exit, a hang after `result` (still a success), and a 300 KB prompt on stdin.
- [ ] Tests prove the exact arguments and environment of both profiles, with no allow-all flag.
- [ ] Tests prove the adapter starts Copilot through `resolveLauncher`, never with a shell, and that setup reports npm as available on Windows when Copilot is missing.
- [ ] `/copilot:setup` works against the real Copilot CLI.
- [ ] `claude plugin validate .`, `npm run build` and `node --test tests/*.test.mjs` pass.

Spec: specs/005-copilot-plugin-port/
