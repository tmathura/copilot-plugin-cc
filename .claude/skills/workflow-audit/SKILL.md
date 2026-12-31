---
name: workflow-audit
description: Audit the whole copilot-plugin-cc repo at one commit of main, to find defects that a review of one diff misses. Shows the owner the findings, and makes an issue for each approved one. Changes no code.
argument-hint: "(no arguments)"
disable-model-invocation: true
---

# workflow: audit

A review of one diff does not see a defect between two modules, or one that was there before. Work on one commit of a
clean `main`, and change nothing.

1. **Read** with five subagents at the same time:
   - three for the code of `plugins/copilot/`: git and review context; jobs, processes and the Copilot adapter; commands,
     agents, skills and hooks. Each one reads all its files and the code that they call;
   - one for the docs, the help texts and the rules against the code. It also names rules that have no use;
   - one for the process: open issues, `UPSTREAM.md`, CI and open PRs.

   Each finding has a file, a line, a case that fails, and the proof.
2. **Check** each finding in the code yourself, and look for it in the open and closed issues.
3. **Show the owner** the findings. A defect that can be used to attack users goes in no public issue
   (`SECURITY.md`).
4. **Make an issue** for each finding that the owner approves ("Tickets" in `docs/development.md`).
5. **Record it** in a closed issue `Audit the whole repo at vX.Y.Z`, with the commit and the issue numbers.
