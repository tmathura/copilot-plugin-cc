// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; run() never
// uses a shell; test repositories run no background git maintenance.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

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

export function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    encoding: "utf8",
    input: options.input,
    shell: false,
    timeout: options.timeout,
    windowsHide: true
  });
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
  // A commit with nothing to commit gives its reason only on the normal output.
  assert.equal(result.status, 0, result.stderr || result.stdout || result.error);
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
  assert.equal(result.status, 0, String(result.stderr));
  return result.stdout;
}
