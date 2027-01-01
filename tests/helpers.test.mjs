import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { describeCommand, git, gitBytes, initGitRepo, makeTempDir, run } from "./helpers.mjs";

test("run passes spaces and shell characters to the child unchanged", () => {
  const args = ["a b", "x&y", "c^d", "p|q", "s;t", "$HOME", "%PATH%", "say \"hi\""];

  const result = run("node", ["-e", "process.stdout.write(JSON.stringify(process.argv.slice(1)))", ...args]);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), args);
});

test("git and gitBytes name the command, its exit code and its output when it fails", () => {
  const cwd = makeTempDir();
  initGitRepo(cwd);

  for (const runGit of [git, gitBytes]) {
    assert.throws(
      () => runGit(cwd, "add", "missing.txt"),
      /^AssertionError \[ERR_ASSERTION\]: git add missing\.txt\nexit code 128\nstdout: \(empty\)\nstderr: .*missing\.txt/
    );
  }
});

test("the text of a command names a signal and a start error, and cuts long arguments and output", () => {
  const result = { status: null, signal: "SIGTERM", error: new Error("no start"), stdout: null, stderr: `a${"b".repeat(2000)}` };

  assert.equal(
    describeCommand("tool", ["x".repeat(301)], result),
    `tool ${"x".repeat(300)} [1 more characters]\nsignal SIGTERM\nerror: no start\nstdout: (empty)\nstderr: [1 earlier characters] ${"b".repeat(2000)}`
  );
});

test("a failed test shows how its own commands ended, and no environment or input", () => {
  const file = path.join(makeTempDir(), "sample.test.mjs");
  // Each command builds its text from parts, so its shown arguments cannot pass for its output.
  fs.writeFileSync(file, `
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import { noteChild, run } from ${JSON.stringify(new URL("./helpers.mjs", import.meta.url).href)};
const node = (source, options) => run(process.execPath, ["-e", source], options);
node('console.log("other-" + "start")');
test("passes", () => { node('console.log("other-" + "test")'); });
test("json", () => {
  JSON.parse(node('console.error("json-" + "stderr"); process.exitCode = 3', { input: "secret-input", env: { ...process.env, COMMAND_VALUE: "secret-option" } }).stdout);
});
test("status", () => {
  assert.equal(node('console.log("status-" + "stdout"); console.error("status-" + "stderr"); process.exitCode = 4').status, 0);
});
test("start", () => { assert.equal(run("no-such-program", []).status, 0); });
test("spawn", async () => {
  const child = spawn("no-such-program", []);
  noteChild(child, "no-such-program", []);
  assert.equal(await new Promise((resolve) => child.on("close", resolve)), 0);
});
test("outer", async (t) => {
  node('console.log("outer-" + "stdout")');
  await t.test("inner", () => { node('console.log("other-" + "inner")'); });
  assert.fail();
});
test("parent", async (t) => {
  node('console.log("other-" + "parent")');
  await t.test("child", async () => {
    const args = ["-e", 'console.log("child-" + "stdout"); process.exitCode = 5'];
    const child = spawn(process.execPath, args);
    noteChild(child, process.execPath, args);
    const ended = await once(child, "close");
    child.emit("error", new Error("late"));
    assert.deepEqual(ended, [0, null]);
  });
});
`);
  // With this variable of the outer run, the inner run would skip the file.
  const { NODE_TEST_CONTEXT, ...env } = process.env;

  const { status, stdout } = run(process.execPath, ["--test", "--test-reporter=tap", file], {
    env: { ...env, SAMPLE_VALUE: "secret-env" }
  });

  assert.equal(status, 1, stdout);
  // The report of a parent comes after the ones of its subtests, so each result line starts a part too.
  const reports = Object.fromEntries(stdout.split(/^ *(?:# Subtest: |(?:not )?ok \d+ - )/m).map((part) => [part.split(/\r?\n/, 1)[0], part]));
  assert.match(reports.json, /# exit code 3\n# stdout: \(empty\)\n# stderr: json-stderr\n/);
  assert.match(reports.status, /# exit code 4\n# stdout: status-stdout\n(# *\n)*# stderr: status-stderr\n/);
  assert.match(reports.start, /# no-such-program *\n# exit code null\n# error: .*ENOENT\n/);
  assert.match(reports.spawn, /# no-such-program *\n# exit code null\n# error: .*ENOENT\n/);
  assert.equal(reports.outer.split("# stdout: outer-stdout").length, 2, reports.outer);
  assert.match(reports.child, /# exit code 5\n *# error: late\n *# stdout: child-stdout\n/);
  assert.doesNotMatch(reports.child, /other-parent/);
  assert.doesNotMatch(reports.passes, /exit code/);
  assert.doesNotMatch(stdout, /other-(start|test|inner)|secret-/);
});
