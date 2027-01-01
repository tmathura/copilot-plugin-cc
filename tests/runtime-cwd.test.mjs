// The --cwd option of every companion command, run against the fake copilot CLI.
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { readFakeVersionCalls } from "./fake-copilot-fixture.mjs";
import { deadPid, git, makeTempDir, run } from "./helpers.mjs";
import {
  SCRIPT,
  damageJobState,
  findJob,
  makeQueuedTask,
  makeRepo,
  readJobs,
  setUpTasks,
  withCompanionEnv
} from "./runtime-helpers.mjs";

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

for (const [name, makeFolder] of [
  ["folder outside git", () => fs.realpathSync.native(makeTempDir())],
  [
    "linked worktree next to its repo",
    () => {
      const folder = path.join(fs.realpathSync.native(makeTempDir()), "linked");
      git(makeRepo(), "worktree", "add", "-b", "feature/test", folder);
      return folder;
    }
  ]
]) {
  test(`status, result and cancel still reach the jobs of a deleted ${name}, and a task refuses it`, async () => {
    const folder = makeFolder();
    const tasks = setUpTasks();
    const finished = tasks.companion(["task", "--cwd", folder, "fix the bug"]);
    assert.equal(finished.status, 0, finished.stderr);
    const [{ id: finishedId }] = readJobs(tasks.dataDir);
    const { job, request } = makeQueuedTask(folder);
    await withCompanionEnv(tasks.env, ({ enqueueBackgroundTask }) =>
      enqueueBackgroundTask(folder, job, request, { spawnWorkerImpl: () => ({ pid: deadPid() }) })
    );
    const assertFolderError = (args, cwd) => {
      const result = tasks.companion([...args, "--cwd", cwd]);
      assert.equal(result.stderr, `The --cwd folder does not exist or is not a folder: ${cwd}\n`);
      assert.equal(result.status, 1);
    };
    fs.rmSync(folder, { recursive: true });

    const status = tasks.companion(["status", "--json", "--cwd", folder]);
    const result = tasks.companion(["result", finishedId, "--json", "--cwd", folder]);
    const cancel = tasks.companion(["cancel", job.id, "--cwd", folder]);

    assert.deepEqual([status.stderr, result.stderr, cancel.stderr], ["", "", ""]);
    assert.deepEqual(JSON.parse(status.stdout).running.map(({ id }) => id), [job.id]);
    assert.equal(JSON.parse(status.stdout).latestFinished.id, finishedId);
    assert.equal(JSON.parse(result.stdout).storedJob.id, finishedId);
    assert.equal(findJob(tasks.dataDir, job.id).status, "cancelled");
    assertFolderError(["task", "fix the bug"], folder);
    assert.equal(tasks.runs().length, 1);
    assertFolderError(["status"], `${folder}-with-no-jobs`);
    fs.writeFileSync(folder, "");
    assertFolderError(["status"], folder);
  });
}

test("status, result and cancel refuse a deleted folder that has saved settings but no jobs", () => {
  const folder = fs.realpathSync.native(makeTempDir());
  const tasks = setUpTasks();
  const setup = tasks.companion(["setup", "--enable-review-gate", "--cwd", folder]);
  assert.equal(setup.status, 0, setup.stderr);
  fs.rmSync(folder, { recursive: true });

  const results = ["status", "result", "cancel"].map((command) => tasks.companion([command, "--cwd", folder]));

  const error = `The --cwd folder does not exist or is not a folder: ${folder}\n`;
  assert.deepEqual(results.map(({ stderr }) => stderr), [error, error, error]);
  assert.deepEqual(results.map(({ status }) => status), [1, 1, 1]);
});

test("status, result and cancel refuse a deleted folder whose job state is damaged", async () => {
  const folder = fs.realpathSync.native(makeTempDir());
  const tasks = setUpTasks();
  await damageJobState(tasks, folder);
  fs.rmSync(folder, { recursive: true });

  const results = ["status", "result", "cancel"].map((command) => tasks.companion([command, "--cwd", folder]));

  const error = `The --cwd folder does not exist or is not a folder: ${folder}\n`;
  assert.deepEqual(results.map(({ stderr }) => stderr), [error, error, error]);
  assert.deepEqual(results.map(({ status }) => status), [1, 1, 1]);
});
