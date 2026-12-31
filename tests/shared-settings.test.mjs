import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const settings = JSON.parse(readFileSync(new URL("../.claude/settings.json", import.meta.url), "utf8"));
const START = "cat <<'EOF'\n";
const END = "\nEOF";

function compactHook() {
  const entries = settings.hooks.SessionStart.filter((entry) => entry.matcher === "compact");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].hooks.length, 1);
  return entries[0].hooks[0];
}

test("the shared settings set the 400k compaction window", () => {
  assert.equal(settings.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW, "400000");
});

// Fixed lists: a new entry needs a change here too, so nobody widens them by accident.
// An allowed call has no wildcard: free text after `gh` can hold `--jq env`, which prints the environment.
test("the shared settings allow and deny exactly these calls", () => {
  assert.deepEqual(Object.keys(settings.permissions).sort(), ["allow", "deny"]);
  assert.deepEqual(settings.permissions.allow, [
    "Bash(gh api user --jq .login)",
    "Bash(gh issue list --author @me --state open --limit 1000)",
    "Bash(gh repo view --json owner --jq .owner.login)"
  ]);
  const pushEnds = [
    " * main",
    " * main *",
    " *:main",
    " *:main *",
    " *refs/heads/main",
    " *refs/heads/main *",
    " *--force",
    " *--force *",
    " *--force-with-lease",
    " *--force-with-lease *",
    " -f",
    " -f *",
    " * -f",
    " * -f *",
    " * +*"
  ];
  // A Bash rule does not hold for the PowerShell tool, so each push rule is there for both.
  const pushRules = ["Bash", "PowerShell"].flatMap((tool) =>
    ["git push", "git -C * push"].flatMap((start) => pushEnds.map((end) => `${tool}(${start}${end})`))
  );
  assert.deepEqual(settings.permissions.deny, [
    ...pushRules,
    "Bash(rm *.specify)",
    "Bash(rm *.specify *)",
    "Bash(rm *.specify/)",
    "Bash(rm *.specify/ *)",
    "Bash(rm *.specify/templates*)",
    "Bash(rm *.specify/scripts*)",
    "Bash(rm *.specify/extensions*)",
    "Bash(rm *.claude)",
    "Bash(rm *.claude *)",
    "Bash(rm *.claude/)",
    "Bash(rm *.claude/ *)",
    "Bash(rm *.claude/skills)",
    "Bash(rm *.claude/skills *)",
    "Bash(rm *.claude/skills/)",
    "Bash(rm *.claude/skills/ *)",
    "Bash(rm *skills/speckit-*)",
    "Edit(**/.specify/templates/**)",
    "Edit(**/.specify/scripts/**)",
    "Edit(**/.specify/extensions/**)",
    "Edit(**/.claude/skills/speckit-*/**)"
  ]);
});

test("the after-compaction hook is one quoted heredoc that nothing cuts short", () => {
  const hook = compactHook();
  assert.equal(hook.type, "command");
  assert.ok(hook.timeout > 0);
  assert.ok(hook.command.startsWith(START));
  assert.ok(hook.command.endsWith(END));
  const lines = hook.command.slice(START.length, -END.length).split("\n");
  // A body line equal to the end word would end the heredoc early, and the shell would run the rest.
  assert.ok(!lines.includes("EOF"));
  assert.ok(!hook.command.includes("\r"));
});

test("the after-compaction hook names the rules to read again, and they exist", () => {
  const text = compactHook().command;
  for (const file of ["CLAUDE.md", "docs/development.md"]) {
    assert.ok(text.includes(file), file);
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
  for (const skill of ["workflow-manual", "workflow-auto"]) {
    assert.ok(text.includes(skill), skill);
    assert.ok(existsSync(new URL(`../.claude/skills/${skill}/SKILL.md`, import.meta.url)), skill);
  }
});
