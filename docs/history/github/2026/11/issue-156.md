---
kind: "issue"
number: 156
title: "Copy the logged-in accounts into the plugin's Copilot folder so setup finds a keyring login"
state: "closed"
state_reason: "completed"
labels: ["bug"]
author: "tmathura"
created_at: "2026-11-02T20:02:28Z"
updated_at: "2026-12-30T22:40:03Z"
closed_at: "2026-11-09T19:28:42Z"
url: "https://github.com/tmathura/copilot-plugin-cc/issues/156"
headings: ["Problem","Expected behaviour","Solution requirements","Acceptance criteria","Plan comparison"]
body_text: true
body_lines: [10,174]
---

# Issue #156: Copy the logged-in accounts into the plugin's Copilot folder so setup finds a keyring login

Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.

***

**Body** by `tmathura`, 2026-11-02T20:02:28Z, https://github.com/tmathura/copilot-plugin-cc/issues/156

## Problem

`/copilot:setup` reports "not logged in" after a successful `copilot login`, and every review and
read-only task fails the same way. Copilot itself is logged in.

Seen on Ubuntu 26.10 (GNOME on Wayland, GNOME Keyring running and serving
`org.freedesktop.secrets`), Copilot CLI 1.0.105, plugin 1.0.25:

1. Install the plugin: `claude plugin marketplace add tmathura/copilot-plugin-cc`, then
   `claude plugin install copilot@tmathura-copilot`.
2. Run `/copilot:setup`. It reports `loggedIn: false`, as expected before a login.
3. Run `copilot login --device-code` and approve in the browser. It prints
   `Signed in successfully as tmathura.`
4. Run `copilot -p "Reply with the single word OK."` directly. It answers and exits with 0.
5. Run `/copilot:setup` again. It reports `ready: false` and `auth.detail: "not logged in"`.

```text
$ node scripts/copilot-companion.mjs setup --json
{
  "ready": false,
  "copilot": { "available": true, "detail": "GitHub Copilot CLI 1.0.105", "version": "1.0.105", "missing": false },
  "auth": {
    "available": true,
    "loggedIn": false,
    "detail": "not logged in",
    "source": "login-check",
    "authMethod": null,
    "verified": null,
    "requiresGithubAuth": true,
    "provider": null
  },
  "nextSteps": [
    "Run `!copilot login`.",
    "If browser login is blocked, retry with `!copilot login --device-code`.",
    "On a system without a credential store, `copilot login` saves the token in a file that the plugin cannot read. Set `COPILOT_GITHUB_TOKEN` to a fine-grained token with the \"Copilot Requests\" permission instead.",
    "Optional: run `/copilot:setup --enable-review-gate` to require a fresh review before stop."
  ]
}
```

**Cause.** For read-only runs, `buildCopilotEnv` (`plugins/copilot/scripts/lib/copilot.mjs:172-182`)
sets `COPILOT_HOME` to the plugin's own folder, `<plugin data>/copilot-home`
(`resolveCopilotHome`, line 168). `runCopilotTurn` creates that folder empty (line 440). The login
check (`getCopilotAuthStatus`, lines 603-626) runs through the same path. Copilot keeps the token in
the OS keyring, but it records which accounts are logged in (`lastLoggedInUser`, `loggedInUsers`)
in `config.json` under its home. The plugin's `copilot-home/config.json` holds only
`firstLaunchAt`, so Copilot never looks the account up in the keyring and fails with
`No authentication information found.`, which the check reads as "not logged in"
(`NOT_LOGGED_IN_PATTERN`, line 64).

Reproduced outside the plugin, from an empty folder:

- `COPILOT_HOME=<empty folder> copilot -p "Reply with the single word OK."` gives
  `Error: No authentication information found.`
- With a `COPILOT_HOME` whose `config.json` holds only `lastLoggedInUser` and `loggedInUsers`
  (each entry `{host, login}`, no token), the same command prints `OK`.

**Workaround.** Merge `lastLoggedInUser` and `loggedInUsers` (only `host` and `login`) from
`~/.copilot/config.json` into `~/.claude/plugins/data/copilot-tmathura-copilot/copilot-home/config.json`
and `~/.copilot-companion/copilot-home/config.json`. Setup then reports `ready: true`, "logged in".

**Not seen on Windows.** On Windows 11 with Copilot CLI 1.0.101 (checked 2026-11-02), neither
`~/.copilot/config.json` nor the plugin's `copilot-home/config.json` has these keys, and setup
reports "logged in" (the release runs pass). So the need for the keys depends on the platform or
on the Copilot CLI version. Write tasks are not affected: they run with the user's own
`COPILOT_HOME` (line 175).

**The next steps mislead.** The setup report (`plugins/copilot/scripts/copilot-companion.mjs:227-232`)
adds the "system without a credential store" step to every "not logged in" result. Here the
system has a credential store and the token is in it, so the step sends the user to make a
fine-grained token they do not need.

**The docs are now wrong for this case.** `docs/configuration.md` "Log in" says a `copilot login`
is kept in the credential store and found there. `docs/operations.md:64-65` says the plugin's
`copilot-home` "holds no login: Copilot reads the login from the credential store".

## Expected behaviour

- After `copilot login` with the token in the OS keyring, `/copilot:setup` reports `ready: true`
  and `auth.loggedIn: true`, and reviews and read-only tasks run.
- A later login, logout or account switch in the user's own Copilot folder is picked up on the
  next run, with no step by hand.
- The plugin's Copilot folder never holds a token.
- The "no credential store" next step shows only when it applies.
- Windows, macOS and systems with no such keys keep working as today.

## Solution requirements

- Plan with Spec Kit bug triage (it changes the plugin).
- Before each read-only run, also the login check, copy `lastLoggedInUser` and `loggedInUsers`
  from the user's Copilot `config.json` (`$COPILOT_HOME` from the caller's environment, otherwise
  `~/.copilot`) into the plugin's `copilot-home/config.json`:
  - copy only `host` and `login` from each entry; never a token or any other field;
  - keep every other key that Copilot wrote in the plugin's file (for example `firstLaunchAt`);
  - when the user's file has no such keys, or is missing or not valid JSON, remove them from the
    plugin's file, so a logout is picked up and today's behaviour stays;
  - write the file with mode 0600 on non-Windows and through a temp file and rename, as the state
    files are written.
- Show the "no credential store" next step only when the user's own Copilot folder shows the
  file-stored login that `docs/configuration.md` "Systems without a credential store" describes.
  Find out how `copilot login` records it without reading any token value. If that cannot be told,
  word the step as a condition the user can check, not as the cause.
- Update `docs/configuration.md` ("Log in", "Permission profiles") and `docs/operations.md`
  ("Clean up") to say what the plugin copies into its Copilot folder and why, and that it copies no
  token.
- Record the change in the README section "Differences from the Codex plugin" if it is not covered
  by the existing `COPILOT_HOME` item.
- Tests in `tests/copilot.test.mjs`, with the fake copilot CLI:
  - a user `config.json` with `loggedInUsers` (with extra fields and a token-like field) gives a
    plugin `config.json` with `lastLoggedInUser` and `loggedInUsers` holding only `host` and
    `login`, and no token field;
  - other keys in the plugin's file are kept;
  - a user file with no such keys, a missing file and a broken file each leave the plugin's file
    without them;
  - `$COPILOT_HOME` in the caller's environment is read instead of `~/.copilot`;
  - a write run does not touch the plugin's file.
- A change under `plugins/copilot/` is a patch release with its `CHANGELOG.md` entry.

## Acceptance criteria

- [ ] On Linux with the token in the OS keyring and Copilot CLI 1.0.105, `/copilot:setup` reports
      `ready: true` after `copilot login`, with no step by hand.
- [ ] A review and a read-only task run on that system.
- [x] The plugin's `copilot-home/config.json` never holds a token, and keeps the keys Copilot
      wrote there.
- [x] A logout or account switch in the user's Copilot folder is picked up on the next run.
- [ ] The "no credential store" next step does not show on a system that has a credential store.
- [ ] Setup on Windows with Copilot CLI 1.0.101 still reports "logged in".
- [x] `docs/configuration.md` and `docs/operations.md` describe what the plugin's Copilot folder
      holds.
- [x] `npm test`, `npm run build`, `npm run check-version` and `claude plugin validate .` pass,
      and CI passes on ubuntu, macOS and Windows.



## Plan comparison

Claude planned with Spec Kit bug triage. Codex and Copilot each wrote a blind plan from the issue
text.

- **Agree:** all three copy the two keys in `runCopilotTurn`, in the read-only branch only, so the
  login check is covered too. All take only `host` and `login` from each entry, keep the plugin's
  other keys, remove the keys when the user's file has none or cannot be read, and write through a
  temp file and a rename with mode 0600. All reject copying the whole `config.json`. Codex adds:
  keep `buildCopilotEnv` free of file writes (taken).
- **Differ, the file format:** neither blind plan saw that Copilot's `config.json` starts with two
  `//` comment lines, so `JSON.parse` fails on every real file. Their plans would always remove
  the keys and fix nothing. Claude's plan drops whole-line `//` comments before parsing, and keeps
  the plugin file's comment lines when it rewrites the file.
- **Differ, the next step:** Copilot proposed to look for a token key (it guessed
  `copilot_tokens`). Codex proposed to word the step as a condition. The Copilot CLI docs name no
  such key, so Claude words the step as a condition the user can check (the "System keychain
  unavailable. Store token in plaintext config file?" prompt), as Codex proposed.
- **Differ, errors:** Copilot proposed that the copy never throws. Claude treats a missing or broken
  user file as "no accounts", but lets a failed write of the plugin's file fail the run with its
  error, because Copilot could not use that folder either.
- **Taken from Copilot:** write only when the account keys change, and check the file mode in a
  test.
- **Taken from Codex:** test the next step in `tests/runtime-setup.test.mjs`, and test a logout and
  an account switch over two runs.
- **Claude adds:** with nothing to copy and no plugin file, write nothing, so Windows and macOS stay
  as today; test the `~/.copilot` default through a setup run with `HOME` and `USERPROFILE` set to a
  temp folder.

Bug notes: .specify/bugs/156-copy-logged-in-accounts/

***

**Comment** by `tmathura`, 2026-12-30T22:40:03Z, https://github.com/tmathura/copilot-plugin-cc/issues/156#issuecomment-8236896385

Acceptance criteria that are not met

- On Linux with the token in the OS keyring and Copilot CLI 1.0.105, `/copilot:setup` reports `ready: true` after `copilot login`, with no step by hand.
  Reason: The PR says that the Linux keyring reproduction was not run, so no run shows that setup reports ready there after a login.
- A review and a read-only task run on that system.
  Reason: The PR says that the Linux keyring system was not used, so no review and no read-only task ran on it.
- The "no credential store" next step does not show on a system that has a credential store.
  Reason: Setup still shows the step with every "not logged in" result, also on a system that has a credential store; the PR only changed its wording to a condition that the user can check.
- Setup on Windows with Copilot CLI 1.0.101 still reports "logged in".
  Reason: The PR shows a real setup run on Windows that reports "logged in", but neither the PR nor the bug notes say that this run used Copilot CLI 1.0.101.
