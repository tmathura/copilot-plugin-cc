# Contributing

- [docs/development.md](docs/development.md) says how a change goes from a ticket to `main`.
- [docs/conventions.md](docs/conventions.md) says how to write code, tests, docs and commands.
- [.specify/memory/constitution.md](.specify/memory/constitution.md) holds the project rules. It wins
  over every other doc.

For a bug or an idea, open an issue first. Report a security problem as [SECURITY.md](SECURITY.md) says, not
in an issue.

You need Node.js 22 or later, and git. The tests use a fake Copilot, so you need no Copilot plan. Before you
open a PR, run these commands from the root of the repo:

```bash
npm ci --include=dev
npm run build
npm test
npm run check-version
claude plugin validate .
```

The last one needs Claude Code. [Tests](docs/conventions.md#tests) says how to run one test file.
