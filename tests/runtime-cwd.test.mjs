// The --cwd option of every companion command, run against the fake copilot CLI.
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { readFakeVersionCalls } from "./fake-copilot-fixture.mjs";
import { run } from "./helpers.mjs";
import { SCRIPT, findJob, makeQueuedTask, makeRepo, setUpTasks, withCompanionEnv } from "./runtime-helpers.mjs";

const MISSING = "no-such-folder";
const FILE = path.join("src", "app.js");

// The companion prints the real path of its folder on macOS, where the temp folder is a link.
function makeRealRepo() {
  return fs.realpathSync.native(makeRepo());
}

function assertRefused(repo, args, folder) {
  const tasks = setUpTasks("ok", { cwd: repo });

  const result = tasks.companion(args);

  assert.equal(result.stderr, `The --cwd folder does not exist or is not a folder: ${path.join(repo, folder)}\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.deepEqual(tasks.runs(), []);
  assert.deepEqual(readFakeVersionCalls(tasks.binDir), []);
  assert.deepEqual(fs.readdirSync(tasks.dataDir), []);
}

test("each command refuses a --cwd that is missing or is a file, and starts and saves nothing", async (t) => {
  const repo = makeRealRepo();
  const cases = [
    ["review"],
    ["adversarial-review"],
    ["setup", "--enable-review-gate"],
    ["status"],
    ["result"],
    ["cancel"],
    ["task-resume-candidate"],
    ["task", "--write", "fix the bug"],
    ["task", "--background", "fix the bug"]
  ].flatMap(([command, ...rest]) => [MISSING, FILE].map((folder) => [[command, "--cwd", folder, ...rest], folder]));
  cases.push([["status", "-C", MISSING], MISSING]);
  cases.push([["status", "--cwd", path.join(FILE, "below")], path.join(FILE, "below")]);

  for (const [args, folder] of cases) {
    await t.test(args.join(" "), () => assertRefused(repo, args, folder));
  }
});

test("a missing --cwd folder is named before a missing prompt file", () => {
  assertRefused(makeRealRepo(), ["task", "--cwd", MISSING, "--prompt-file", "no-such-file.md"], MISSING);
});

test("a relative --cwd is resolved from the current folder, and an empty one means the current folder", () => {
  const repo = makeRealRepo();
  for (const [cwd, cwdArg] of [
    [path.dirname(repo), `--cwd=${path.basename(repo)}`],
    [repo, "--cwd="]
  ]) {
    const result = setUpTasks("ok", { cwd }).companion(["status", "--json", cwdArg]);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.realpathSync.native(JSON.parse(result.stdout).workspaceRoot), repo, cwdArg);
  }
});

test("a worker whose --cwd subfolder is gone still runs its job, in the root of the repo", async () => {
  const repo = makeRealRepo();
  const folder = path.join(repo, "gone");
  fs.mkdirSync(folder);
  const tasks = setUpTasks("ok", { cwd: repo });
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(repo);

    await enqueueBackgroundTask(folder, job, { ...request, cwd: folder }, {
      spawnWorkerImpl: (cwd, jobId) => {
        fs.rmdirSync(folder);
        const worker = run(process.execPath, [SCRIPT, "task-worker", "--cwd", cwd, "--job-id", jobId], { cwd: repo, env: tasks.env });
        assert.equal(worker.status, 0, worker.stderr);
        return { pid: 424242 };
      }
    });

    assert.equal(findJob(tasks.dataDir, job.id).status, "completed");
    assert.deepEqual(tasks.runs().map((copilotRun) => fs.realpathSync.native(copilotRun.cwd)), [repo]);
  });
});
