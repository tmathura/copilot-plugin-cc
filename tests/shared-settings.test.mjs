import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
    "Bash(gh pr view --json number,state,url,isDraft)",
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

test("the after-compaction hook names the files to read again and the rule for checks", () => {
  const text = compactHook().command;
  for (const part of [
    ".claude/skills/workflow-common/REFERENCE.md",
    ".claude/skills/workflow-auto/SKILL.md",
    ".claude/skills/workflow-manual/SKILL.md",
    "<scratchpad>/workflow-auto-report.md",
    "If this session does not run workflow-auto, workflow-manual or a step skill that one of them calls, do nothing.",
    "only when you ran it after this compaction, or when the summary quotes its output",
    "Do this before you go on with the current step",
    "1. Read again .claude/skills/workflow-common/REFERENCE.md, the files next to it that the step you are on names (REVIEW-LOOP.md, PR-REVIEW-LOOP.md, RELEASE.md, RELEASE-RECORD.md, BUG-TRIAGE.md, EXPORT.md), the SKILL.md of the skill whose step you are on,",
    "Under workflow-auto, it always includes .claude/skills/workflow-auto/SKILL.md, .claude/skills/workflow-manual/SKILL.md, .claude/skills/workflow-common/RELEASE-RECORD.md and .claude/skills/workflow-common/EXPORT.md. In a checkout with no RELEASE-RECORD.md, its parts are in RELEASE.md.",
    "Before you run a check again, read the file that holds its rules: BUG-TRIAGE.md for a Spec Kit bug check, REVIEW-LOOP.md or PR-REVIEW-LOOP.md for a reviewer, EXPORT.md for a history command.",
    "When the step checks, calls, waits for or reads a reviewer, read again also the file of each such reviewer in .claude/skills/workflow-common/reviewers/ (\"Reviewers\" in REFERENCE.md has the list). In a checkout with no reviewers folder, its parts are in REVIEW-LOOP.md and PR-REVIEW-LOOP.md.",
    "A local reviewer's call that was running can still run: recover it as \"Wait and recover\" in its file says (with no such file: with the status and result commands of its companion), before you start it again.",
    "(also npm run history -- check and scan, and export --export-base)",
    "run it again only in the export worktree of an open export PR, and only as the whole of EXPORT.md step 10",
    "the SKILL.md of each workflow skill that called it",
    "For a step skill that workflow-manual called, that includes .claude/skills/workflow-manual/SKILL.md.",
    ".claude/skills/workflow-manual/resume.md for Resume,",
    ".claude/skills/workflow-manual/plan.md for planning with Spec Kit or bug triage,",
    ".claude/skills/workflow-manual/pr-and-merge.md for Steps 8, 8b and 9 and for EXPORT.md step 11.",
    "or that a step which sent you there needs (Step 9 sends you to Step 5 on a merge of main)",
    "2. Read again the scratchpad files",
    "Read also each <scratchpad>/export-*.md that has no line closed: (an export that is not finished).",
    "is not its output: run the check again.",
    "A check that a subagent ran counts only by the exit code and output that its report quotes.",
    "A subagent that was running can still run: recover it as \"A lost or late report\" in \"Subagents\" in REFERENCE.md says, before you start it again.",
    "When /speckit-bug-test then asks to overwrite test.md, confirm it.",
    "For a release run step, the release run record is the proof, not the summary: do not run a step again because of the summary, and go on from the record as \"Record\" in RELEASE-RECORD.md says."
  ]) {
    assert.ok(text.includes(part), `missing: ${part}`);
  }
  const planning =
    'On a branch feature/<n>-* or bugfix/<n>-*, first read the planning folder of the ticket, as "Session start" in CLAUDE.md says (spec.md and tasks.md, or assessment.md and fix.md), and say in one line what you read. This also holds for a session that runs no workflow.';
  assert.ok(text.includes(planning), `missing: ${planning}`);
  // A session that does not run the workflow stops at the next sentence.
  assert.ok(text.indexOf(planning) < text.indexOf("If this session does not run workflow-auto"));
  const claude = readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8");
  assert.match(claude, /^## Session start\r?$/m);
  assert.ok(flat(claude).includes("The code is the source of truth for how it works today."));
});

test("each skill file that the after-compaction hook names by path exists", () => {
  const text = compactHook().command;
  // A worktree from before the split has no moved files.
  assert.ok(text.includes("A checkout from before the split has none of the three: its workflow-manual SKILL.md holds these parts."));
  const paths = text.match(/\.claude\/skills\/[\w-]+\/[\w-]+\.md/g);
  assert.ok(paths.includes(".claude/skills/workflow-manual/pr-and-merge.md"));
  for (const file of new Set(paths)) {
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `missing file: ${file}`);
  }
});

// The hook makes a session read these files whole; a pasted second copy would split their steps.
test("each workflow skill file holds one frontmatter and each of its headings once", () => {
  const root = new URL("../.claude/skills/", import.meta.url);
  for (const dir of readdirSync(root).filter((name) => name.startsWith("workflow-"))) {
    for (const file of readdirSync(new URL(`${dir}/`, root), { recursive: true }).filter((name) => name.endsWith(".md"))) {
      const text = readFileSync(new URL(`${dir}/${file}`, root), "utf8");
      assert.ok((text.match(/^---\r?\nname: /gm) ?? []).length <= 1, `${dir}/${file}: two frontmatter blocks`);
      // Headings outside fenced code only: a shell comment in a fence is no heading.
      const headings = text.replace(/^(`{3,}|~{3,}).*\r?\n[\s\S]*?^\1[ \t]*$/gm, "").match(/^#{1,2} .+$/gm) ?? [];
      assert.deepEqual(headings.filter((heading, index) => headings.indexOf(heading) !== index), [], `${dir}/${file}: a heading twice`);
    }
  }
});

const SKILLS = new URL("../.claude/skills/", import.meta.url);
const COMMON = new URL("workflow-common/", SKILLS);
const skillFiles = [
  ...readdirSync(SKILLS)
    .filter((dir) => dir.startsWith("workflow-"))
    .flatMap((dir) => readdirSync(new URL(`${dir}/`, SKILLS), { recursive: true }).map((name) => `${dir}/${name.replaceAll("\\", "/")}`)),
  "spec-review-page/SKILL.md"
].filter((name) => name.endsWith(".md"));

function flat(text) {
  return text.replace(/\s+/g, " ");
}

function namesSection(text, section) {
  const headings = (text.match(/^#{1,6} .+$/gm) ?? []).map((line) => line.replace(/^#+ /, "").trim());
  const labels = [...flat(text).matchAll(/\*\*(.+?)\*\*/g)].map(([, label]) => label.replace(/[.,:]$/, ""));
  return [...headings, ...labels].includes(section);
}

test("each workflow skill says once to stop and ask in a case it does not cover", () => {
  const skills = skillFiles.filter((name) => name.endsWith("/SKILL.md"));
  assert.equal(skills.length, 7);
  for (const file of skills) {
    const text = flat(readFileSync(new URL(file, SKILLS), "utf8"));
    assert.equal(text.split("A case not covered here: stop and ask.").length - 1, 1, file);
  }
});

test("each file next to REFERENCE.md has a row in its table of files", () => {
  const table = readFileSync(new URL("REFERENCE.md", COMMON), "utf8").split("## Reading these files")[1].split("\n## ")[0];
  for (const file of readdirSync(COMMON).filter((name) => name.endsWith(".md") && name !== "REFERENCE.md")) {
    assert.ok(table.includes(`\n| \`${file}\` |`), `no row: ${file}`);
  }
});

test("each pointer to a section of a file names a heading or a bold label there", () => {
  const texts = new Map(skillFiles.map((file) => [file, readFileSync(new URL(file, SKILLS), "utf8")]));
  texts.set("docs/development.md", readFileSync(new URL("../docs/development.md", import.meta.url), "utf8"));
  texts.set("./CLAUDE.md", readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8"));
  const sources = [...texts].filter(([file]) => !file.startsWith("docs/"));
  sources.push(["settings.json", compactHook().command]);
  let count = 0;
  for (const [source, text] of sources) {
    for (const [, section, path] of flat(text).matchAll(/"([^"]+)" in `?([\w$./-]+\.md)\b/g)) {
      // The template's sections of a bug folder's own files.
      if (/^(assessment|fix|test)\.md$/.test(path)) {
        continue;
      }
      const sameFolder = `${source.split("/")[0]}/${path}`;
      const target = texts.has(sameFolder) ? sameFolder : [...texts.keys()].find((file) => file.endsWith(`/${path.split("/").at(-1)}`));
      assert.ok(target, `${source}: no file ${path}`);
      assert.ok(namesSection(texts.get(target), section), `${source}: no section "${section}" in ${target}`);
      count += 1;
    }
  }
  assert.ok(count > 50, `only ${count} pointers found`);
});
