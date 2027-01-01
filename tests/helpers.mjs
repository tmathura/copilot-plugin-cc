// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; run() never
// uses a shell; test repositories run no background git maintenance; a failed test shows its commands.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, beforeEach } from "node:test";

// A Claude session with this plugin exports the companion's data folder. Tests use their own folders.
delete process.env.COPILOT_COMPANION_PLUGIN_DATA;

export function makeTempDir(prefix = "copilot-plugin-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// The pid of an exited child can go to a new process at once on Windows. Linux and macOS never hand
// out this pid, and Windows pids stay far below it.
export function deadPid() {
  const pid = 2147483644;
  assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  return pid;
}

export function writeExecutable(filePath, source) {
  fs.writeFileSync(filePath, source, { encoding: "utf8", mode: 0o755 });
}

// One list for each level of running tests, so a parent and its subtests do not show each other's commands.
const levels = [[]];
beforeEach(() => {
  levels.push([]);
});
afterEach((t) => {
  const last = levels.pop().slice(-5);
  if (t.passed === false) {
    for (const line of last.flatMap((entry) => describeCommand(...entry).split(/\r?\n/))) {
      t.diagnostic(line);
    }
  }
});

// Leaves out the environment and the input, which can hold secrets.
export function describeCommand(command, args, result) {
  const argText = args.join(" ");
  const shownArgs = argText.length > 300 ? `${argText.slice(0, 300)} [${argText.length - 300} more characters]` : argText;
  const show = (output) => {
    const text = String(output ?? "");
    return text.length > 2000 ? `[${text.length - 2000} earlier characters] ${text.slice(-2000)}` : text || "(empty)";
  };
  return [
    `${command} ${shownArgs}`.trim(),
    result.signal ? `signal ${result.signal}` : `exit code ${result.status}`,
    ...(result.error ? [`error: ${result.error.message}`] : []),
    `stdout: ${show(result.stdout)}`,
    `stderr: ${show(result.stderr)}`
  ].join("\n");
}

// For a child of spawn() with pipes. Wait for its "close" event, as output can come after "exit".
export function noteChild(child, command, args) {
  const result = { status: "(still running)", stdout: "", stderr: "" };
  levels.at(-1).push([command, args, result]);
  for (const name of ["stdout", "stderr"]) {
    child[name].setEncoding("utf8").on("data", (text) => {
      result[name] += text;
    });
  }
  // An error can also come after "exit", so only a child that could not start gets no exit code.
  child.on("error", (error) => Object.assign(result, child.pid ? { error } : { status: null, error }));
  child.on("exit", (status, signal) => Object.assign(result, { status, signal }));
}

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    encoding: "utf8",
    input: options.input,
    shell: false,
    timeout: options.timeout,
    windowsHide: true
  });
  levels.at(-1).push([command, args, result]);
  return result;
}

// A `bash` on the Windows PATH can be the one of WSL, which has no access to this Node.
export function findBash() {
  if (process.platform !== "win32") {
    return "bash";
  }
  const execPath = run("git", ["--exec-path"]).stdout.trim();
  return path.join(execPath, "..", "..", "..", "bin", "bash.exe");
}

export function initGitRepo(cwd) {
  git(cwd, "init", "-b", "main");
  git(cwd, "config", "user.name", "Copilot Plugin Tests");
  git(cwd, "config", "user.email", "tests@example.com");
  git(cwd, "config", "commit.gpgsign", "false");
  git(cwd, "config", "tag.gpgsign", "false");
  // A commit can start background maintenance, which writes in .git while a test reads it.
  git(cwd, "config", "maintenance.auto", "false");
  git(cwd, "config", "gc.auto", "0");
}

export function git(repo, ...args) {
  const result = run("git", args, { cwd: repo });
  if (result.status !== 0) {
    assert.fail(describeCommand("git", args, result));
  }
  return result.stdout;
}

// Lines end at a new line; a last line with no new line still counts.
export function countLines(text) {
  return text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

export const DIFF_ARGS = ["--binary", "--no-ext-diff", "--submodule=log"];
// Raw bytes with no buffer limit, to compare with the patch files.
export function gitBytes(repo, ...args) {
  const result = spawnSync("git", args, { cwd: repo, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  if (result.status !== 0) {
    assert.fail(describeCommand("git", args, result));
  }
  return result.stdout;
}
