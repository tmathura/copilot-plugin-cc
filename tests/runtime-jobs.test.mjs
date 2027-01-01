// Changed from upstream codex-plugin-cc (Apache-2.0): split out of tests/runtime.test.mjs;
// the job tests run the Copilot companion against the fake copilot CLI.
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

import { readFakeChildPids } from "./fake-copilot-fixture.mjs";
import { makeTempDir, run } from "./helpers.mjs";
import {
  SCRIPT,
  breakStops,
  brokenStopEnv,
  damageJobState,
  findJob,
  isAlive,
  killLeftCopilots,
  makeQueuedTask,
  readJobs,
  setUpTasks,
  waitFor,
  waitForCopilotStart,
  withCompanionEnv
} from "./runtime-helpers.mjs";

test("a worker that finishes before its pid is saved leaves the job completed", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(tasks.cwd);

    await enqueueBackgroundTask(tasks.cwd, job, request, {
      spawnWorkerImpl: (cwd, jobId) => {
        const worker = run(process.execPath, [SCRIPT, "task-worker", "--cwd", cwd, "--job-id", jobId], { cwd, env: tasks.env });
        assert.equal(worker.status, 0, worker.stderr);
        return { pid: 424242 };
      }
    });

    const finished = findJob(tasks.dataDir, job.id);
    assert.equal(finished.status, "completed");
    assert.equal(finished.pid, null);
    assert.equal(tasks.runs().length, 1);
  });
});

test("a job cancelled before its worker claims it never runs and stays cancelled", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(tasks.cwd);

    await enqueueBackgroundTask(tasks.cwd, job, request, {
      spawnWorkerImpl: (cwd, jobId) => {
        const cancel = tasks.companion(["cancel", jobId]);
        assert.equal(cancel.status, 0, cancel.stderr);
        const worker = run(process.execPath, [SCRIPT, "task-worker", "--cwd", cwd, "--job-id", jobId], { cwd, env: tasks.env });
        assert.equal(worker.status, 0, worker.stderr);
        return { pid: 424242 };
      }
    });

    assert.equal(findJob(tasks.dataDir, job.id).status, "cancelled");
    assert.equal(findJob(tasks.dataDir, job.id).pid, null);
    assert.deepEqual(tasks.runs(), []);
  });
});

async function closeSession(cwd, id, closedAt) {
  const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
  updateState(cwd, (state) => {
    state.closedSessions = [{ id, closedAt }];
  });
}

test("a queued job whose session closed before its worker starts stays queued, and a cancel then works", async () => {
  for (const keepsPid of [false, true]) {
    const tasks = setUpTasks();
    await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
      const { readStoredJob } = await import("../plugins/copilot/scripts/lib/job-control.mjs");
      const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
      const { job, request } = makeQueuedTask(tasks.cwd);
      job.sessionId = "closed-session";
      job.createdAt = new Date(Date.now() - 60000).toISOString();
      const standIn = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
      try {
        const { logFile } = await enqueueBackgroundTask(tasks.cwd, job, request, { spawnWorkerImpl: () => standIn });
        if (!keepsPid) {
          updateState(tasks.cwd, (state) => {
            Object.assign(state.jobs[0], { pid: null, pidMark: null });
          });
        }
        await closeSession(tasks.cwd, job.sessionId, new Date(Date.now() - 30000).toISOString());
        const before = [findJob(tasks.dataDir, job.id), readStoredJob(tasks.cwd, job.id)];
        assert.deepEqual([before[0].status, before[0].pid], ["queued", keepsPid ? standIn.pid : null]);

        const worker = tasks.companion(["task-worker", "--job-id", job.id]);

        assert.equal(worker.status, 0, worker.stderr);
        assert.deepEqual([findJob(tasks.dataDir, job.id), readStoredJob(tasks.cwd, job.id)], before);
        assert.match(fs.readFileSync(logFile, "utf8"), /Not started: Claude session closed-session has ended\./);
        assert.deepEqual(tasks.runs(), []);

        const cancel = tasks.companion(["cancel", job.id]);
        assert.equal(cancel.status, 0, cancel.stderr);
        const cancelled = findJob(tasks.dataDir, job.id);
        assert.deepEqual([cancelled.status, cancelled.pid], ["cancelled", null]);
      } finally {
        standIn.kill("SIGKILL");
      }
    });
  }
});

test("a queued job of a closed session stays queued when its log cannot be written", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(tasks.cwd);
    job.sessionId = "closed-session";
    job.createdAt = new Date(Date.now() - 60000).toISOString();
    const { logFile } = await enqueueBackgroundTask(tasks.cwd, job, request, { spawnWorkerImpl: () => ({ pid: 424242 }) });
    await closeSession(tasks.cwd, job.sessionId, new Date(Date.now() - 30000).toISOString());
    fs.rmSync(logFile);
    fs.mkdirSync(logFile);

    const worker = tasks.companion(["task-worker", "--job-id", job.id]);

    assert.equal(worker.status, 0, worker.stderr);
    assert.equal(findJob(tasks.dataDir, job.id).status, "queued");
    assert.deepEqual(tasks.runs(), []);
  });
});

test("a worker runs a queued job of a resumed session, which closed before the job was made", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { processStartedAtMs } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const { job, request } = makeQueuedTask(tasks.cwd);
    job.sessionId = "resumed-session";
    await closeSession(tasks.cwd, job.sessionId, new Date(processStartedAtMs() - 1000).toISOString());
    await enqueueBackgroundTask(tasks.cwd, job, request, { spawnWorkerImpl: () => ({ pid: 424242 }) });

    const worker = tasks.companion(["task-worker", "--job-id", job.id]);

    assert.equal(worker.status, 0, worker.stderr);
    assert.equal(findJob(tasks.dataDir, job.id).status, "completed");
    assert.equal(tasks.runs().length, 1);
  });
});

test("a worker refuses an old Copilot when its request has no mark of a version check, or a mark for another folder", async () => {
  for (const mark of [{}, { versionCheckedIn: makeTempDir() }]) {
    const tasks = setUpTasks("old-version");
    await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
      const { job, request } = makeQueuedTask(tasks.cwd);
      await enqueueBackgroundTask(tasks.cwd, job, { ...request, ...mark }, { spawnWorkerImpl: () => ({ pid: 424242 }) });

      tasks.companion(["task-worker", "--job-id", job.id]);

      const failed = findJob(tasks.dataDir, job.id);
      assert.equal(failed.status, "failed");
      assert.match(failed.errorMessage, /Copilot CLI 1\.0\.92 is not supported\./);
      assert.deepEqual(tasks.runs(), []);
    });
  }
});

test("a started worker still counts as a launch when its pid cannot be saved, even with no log", async () => {
  for (const breakLog of [false, true]) {
    const tasks = setUpTasks();
    await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
      const { job, request } = makeQueuedTask(tasks.cwd);
      const standIn = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
      let lockFile = null;
      try {
        const { payload } = await enqueueBackgroundTask(tasks.cwd, job, request, {
          spawnWorkerImpl: () => {
            // A live process holds the state lock past the save's 5 second wait.
            const workspaceDir = path.join(tasks.dataDir, "state", fs.readdirSync(path.join(tasks.dataDir, "state"))[0]);
            lockFile = path.join(workspaceDir, "state.json.lock");
            fs.writeFileSync(lockFile, JSON.stringify({ pid: standIn.pid, token: "held-by-test" }));
            if (breakLog) {
              const logFile = path.join(workspaceDir, "jobs", `${job.id}.log`);
              fs.rmSync(logFile);
              fs.mkdirSync(logFile);
            }
            return standIn;
          }
        });

        assert.equal(payload.status, "queued");
        if (!breakLog) {
          assert.match(fs.readFileSync(payload.logFile, "utf8"), /Could not save the worker pid: Timed out/);
        }
      } finally {
        if (lockFile) {
          fs.rmSync(lockFile, { force: true });
        }
        standIn.kill("SIGKILL");
      }
      assert.deepEqual([findJob(tasks.dataDir, job.id).status, findJob(tasks.dataDir, job.id).pid], ["queued", null]);
    });
  }
});

test("a worker that cannot start fails the job with the spawn error", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(tasks.cwd);

    await assert.rejects(
      enqueueBackgroundTask(tasks.cwd, job, request, {
        spawnWorkerImpl: () => {
          const child = new EventEmitter();
          process.nextTick(() => child.emit("error", new Error("spawn EACCES")));
          return child;
        }
      }),
      /The background worker could not start: spawn EACCES/
    );

    const failed = findJob(tasks.dataDir, job.id);
    assert.equal(failed.status, "failed");
    assert.equal(failed.errorMessage, "The background worker could not start: spawn EACCES");
  });
});

// Launches one job that works, then one that fails after breakLaunch(job, stateDir). Gives the jobs folder
// before and after the failed launch, and its error.
async function failLaunch(breakLaunch) {
  const tasks = setUpTasks();
  return withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { resolveStateDir } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const first = makeQueuedTask(tasks.cwd);
    await enqueueBackgroundTask(tasks.cwd, first.job, first.request, { spawnWorkerImpl: () => ({ pid: 424242 }) });
    const stateDir = resolveStateDir(tasks.cwd);
    const listFiles = () => fs.readdirSync(path.join(stateDir, "jobs")).sort();
    const before = listFiles();
    assert.deepEqual(before, [`${first.job.id}.json`, `${first.job.id}.log`]);
    const { job, request } = makeQueuedTask(tasks.cwd);
    await breakLaunch(job, stateDir);

    let error = null;
    await assert.rejects(
      enqueueBackgroundTask(tasks.cwd, job, request, { spawnWorkerImpl: () => assert.fail("no worker may start") }),
      (thrown) => {
        error = thrown;
        return true;
      }
    );
    return { job, before, after: listFiles(), error };
  });
}

function failFs(t, method, matches, message = "disk full") {
  const original = fs[method];
  t.mock.method(fs, method, (...args) => {
    if (matches(...args)) {
      throw new Error(message);
    }
    return original(...args);
  });
}

async function makePatchDir(cwd, jobId) {
  const { resolveJobPatchDir } = await import("../plugins/copilot/scripts/lib/state.mjs");
  const patchDir = resolveJobPatchDir(cwd, jobId);
  fs.mkdirSync(patchDir);
  fs.writeFileSync(path.join(patchDir, "0001.patch"), "the diff\n");
  return patchDir;
}

test("a background launch that fails before its job is in the list leaves no files", async (t) => {
  const standIn = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  t.after(() => standIn.kill("SIGKILL"));
  const cases = [
    [
      "closed session",
      /Claude session closed-session has ended/,
      async (_t, job) => {
        job.sessionId = "closed-session";
        await closeSession(job.workspaceRoot, job.sessionId, new Date().toISOString());
      }
    ],
    [
      "held lock",
      /Timed out after 5000 ms/,
      (_t, _job, stateDir) =>
        fs.writeFileSync(path.join(stateDir, "state.json.lock"), JSON.stringify({ pid: standIn.pid, token: "held-by-test" }))
    ],
    [
      "broken state",
      /Cannot read the job state/,
      (_t, _job, stateDir) => fs.writeFileSync(path.join(stateDir, "state.json"), "not json")
    ],
    ["first line of the new log", /disk full/, (t) => failFs(t, "appendFileSync", (_file, text) => text.includes("Starting "))],
    ["queued line", /disk full/, (t) => failFs(t, "appendFileSync", (_file, text) => text.includes("Queued for"))],
    ["job file", /disk full/, (t, job) => failFs(t, "renameSync", (_from, to) => path.basename(to) === `${job.id}.json`)],
    ["save", /disk full/, (t) => failFs(t, "renameSync", (_from, to) => path.basename(to) === "state.json")]
  ];
  for (const [name, message, breakLaunch] of cases) {
    await t.test(name, async (t) => {
      const { before, after, error } = await failLaunch((job, stateDir) => breakLaunch(t, job, stateDir));

      assert.match(error.message, message);
      assert.deepEqual(after, before);
    });
  }
});

test("a file of a failed launch that cannot be removed does not keep the other file or hide the launch error", async (t) => {
  for (const extension of ["json", "log"]) {
    await t.test(extension, async (t) => {
      const { job, before, after, error } = await failLaunch((job) => {
        failFs(t, "renameSync", (_from, to) => path.basename(to) === "state.json");
        failFs(t, "rmSync", (file) => path.basename(file) === `${job.id}.${extension}`, "file is busy");
      });

      assert.equal(error.message, "disk full");
      assert.deepEqual(after, [...before, `${job.id}.${extension}`].sort());
    });
  }
});

test("a cancel that leaves a child whose parent exited names it and asks for a retry only when one can help", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const orphan = (pid = 4321) =>
      Object.assign(new Error(`taskkill /PID 222222 /T /F: exit=128\nStill running: PID ${pid}.`), { orphans: true, stillRunning: [pid] });
    const cases = [
      ["task-orphan-only", { 111111: null, 222222: orphan() }, true, false],
      ["task-orphan-twice", { 111111: orphan(), 222222: orphan() }, true, false],
      ["task-orphan-and-root", { 111111: new Error("taskkill failed"), 222222: orphan() }, true, true],
      ["task-undefined-reason", { 111111: undefined, 222222: orphan() }, true, true],
      // The job's own Copilot pid is left after its companion exits. Its own stop worked, so the cancel
      // succeeds.
      ["task-orphan-is-stopped-copilot", { 111111: orphan(222222), 222222: null }, null, null],
      // Its own stop left only its child, so it is gone too; only that child is named.
      ["task-orphan-is-gone-copilot", { 111111: orphan(222222), 222222: orphan() }, true, false],
      // Its own stop failed with Copilot still alive, so a new cancel can reach it.
      ["task-orphan-is-live-copilot", { 111111: orphan(222222), 222222: new Error("taskkill failed") }, false, true]
    ];
    for (const [jobId, errors, named, retry] of cases) {
      updateState(tasks.cwd, (state) => {
        state.jobs.unshift({ id: jobId, status: "running", jobClass: "task", write: false, pid: 111111, copilotPid: 222222 });
      });
      const terminateImpl = async (pid) => {
        if (errors[pid] !== null) {
          throw errors[pid];
        }
        return { attempted: true, delivered: false, method: "taskkill" };
      };

      if (named === null) {
        assert.equal((await cancelJob(tasks.cwd, jobId, { terminateImpl })).job.status, "cancelled", jobId);
      } else {
        await assert.rejects(cancelJob(tasks.cwd, jobId, { terminateImpl }), (error) => {
          assert.equal(
            /The parent of PID 4321 has exited, so a new cancel cannot reach it\. If Task Manager still shows it as a Copilot or gh process, end it there\./.test(error.message),
            named,
            jobId
          );
          assert.equal(/PID 222222/.test(error.message.replace(/^[^(]*\([^)]*\)/, "")), false, jobId);
          assert.equal(/PID 4321, PID 4321/.test(error.message), false, jobId);
          assert.equal(/\(no error detail;/.test(error.message), errors[111111] === undefined, jobId);
          assert.equal(/Run \/copilot:cancel .* again\.$/.test(error.message), retry, jobId);
          return true;
        });
      }
      // A pid that stopped, or whose own stop shows it has exited, is cleared; any other stays for a retry.
      const job = findJob(tasks.dataDir, jobId);
      for (const [key, pid] of [["pid", 111111], ["copilotPid", 222222]]) {
        assert.equal(job[key], errors[pid] === null || errors[pid]?.orphans ? null : pid, `${jobId} ${key}`);
      }
    }

    const jobId = "task-two-orphans";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id: jobId, status: "running", jobClass: "task", write: false, pid: 111111, copilotPid: 222222 });
    });
    const two = { 111111: orphan(4321), 222222: orphan(8765) };
    await assert.rejects(
      cancelJob(tasks.cwd, jobId, { terminateImpl: async (pid) => Promise.reject(two[pid]) }),
      /The parents of PID 4321, PID 8765 have exited, so a new cancel cannot reach them\. If Task Manager still shows them as Copilot or gh processes, end them there\.$/
    );
  });
});

test("a cancel whose record cannot be cleared after an orphan-only stop names the child and asks for a retry", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const jobId = "task-orphan-unclearable";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id: jobId, status: "running", jobClass: "task", write: false, pid: null, copilotPid: 222222 });
    });
    const renameSync = fs.renameSync;
    const terminateImpl = async (pid) => {
      if (pid === 222222) {
        // From here on the state cannot be saved, so the pid cannot be cleared.
        t.mock.method(fs, "renameSync", () => {
          throw Object.assign(new Error("disk error"), { code: "EIO" });
        });
        throw Object.assign(new Error("Still running: PID 4321."), { orphans: true, stillRunning: [4321] });
      }
      return { attempted: false, delivered: false, method: null };
    };

    await assert.rejects(cancelJob(tasks.cwd, jobId, { terminateImpl }), (error) => {
      assert.match(error.message, /The job record could not be updated: disk error/);
      assert.match(error.message, /The parent of PID 4321 has exited/);
      assert.match(error.message, /Run \/copilot:cancel task-orphan-unclearable again\.$/);
      return true;
    });
    t.mock.restoreAll();
    assert.equal(fs.renameSync, renameSync);
    assert.equal(findJob(tasks.dataDir, jobId).copilotPid, 222222);
  });
});

test("a cancel whose one record update fails after both stops keeps both pids, names the failure and asks for a retry", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const orphan = Object.assign(new Error("Still running: PID 4321."), { orphans: true, stillRunning: [4321] });
    for (const [jobId, copilotError] of [
      ["task-both-stopped-unclearable", null],
      ["task-one-orphan-unclearable", orphan]
    ]) {
      updateState(tasks.cwd, (state) => {
        state.jobs.unshift({ id: jobId, status: "running", jobClass: "task", write: false, pid: 111111, copilotPid: 222222 });
      });
      const patchDir = await makePatchDir(tasks.cwd, jobId);
      const terminateImpl = async (pid) => {
        if (pid === 222222) {
          // From here on the state cannot be saved, so no pid can be cleared.
          t.mock.method(fs, "renameSync", () => {
            throw Object.assign(new Error("disk error"), { code: "EIO" });
          });
          if (copilotError) {
            throw copilotError;
          }
        }
        return { attempted: true, delivered: true, method: "taskkill" };
      };

      await assert.rejects(cancelJob(tasks.cwd, jobId, { terminateImpl }), (error) => {
        if (copilotError) {
          assert.match(error.message, /Still running: PID 4321\.\nThe job record could not be updated: disk error/);
          assert.match(error.message, /The parent of PID 4321 has exited/);
        } else {
          assert.equal(error.message.match(/disk error/g)?.length, 1, error.message);
        }
        assert.ok(error.message.endsWith(`Run /copilot:cancel ${jobId} again.`), error.message);
        return true;
      });
      t.mock.restoreAll();
      const job = findJob(tasks.dataDir, jobId);
      assert.deepEqual([job.status, job.pid, job.copilotPid], ["cancelled", 111111, 222222], jobId);
      // A child that is still alive can still read the folder.
      assert.equal(fs.existsSync(patchDir), Boolean(copilotError), jobId);
    }
  });
});

test("a cancel removes the patch folder when Copilot outlives its companion's stop but not its own", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const jobId = "review-orphan-is-stopped-copilot";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id: jobId, status: "running", jobClass: "review", pid: 111111, copilotPid: 222222 });
    });
    const patchDir = await makePatchDir(tasks.cwd, jobId);

    await cancelJob(tasks.cwd, jobId, {
      terminateImpl: async (pid) => {
        if (pid === 111111) {
          throw Object.assign(new Error("Still running: PID 222222."), { orphans: true, stillRunning: [222222] });
        }
        return { attempted: true, delivered: true, method: "taskkill" };
      }
    });

    assert.equal(fs.existsSync(patchDir), false);
  });
});

test("a cancel succeeds when the patch folder cannot be removed", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const jobId = "review-busy-patches";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id: jobId, status: "running", jobClass: "review", pid: 111111, copilotPid: 222222 });
    });
    const patchDir = await makePatchDir(tasks.cwd, jobId);
    let tries = 0;
    failFs(t, "rmSync", (file) => file === patchDir && ++tries > 0, "file is busy");

    await cancelJob(tasks.cwd, jobId, {
      terminateImpl: async () => ({ attempted: true, delivered: true, method: "taskkill" })
    });

    assert.equal(tries, 1);
    assert.equal(fs.existsSync(patchDir), true);
    const job = findJob(tasks.dataDir, jobId);
    assert.deepEqual([job.status, job.pid, job.copilotPid], ["cancelled", null, null]);
  });
});

test("a cancel of a job whose id is a path deletes no folder outside the jobs folder", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { resolveStateDir, updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    // One level up is still inside the data folder of this test.
    const jobId = "../other";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id: jobId, status: "running", jobClass: "review", pid: 111111, copilotPid: 222222 });
    });
    const outside = await makePatchDir(tasks.cwd, jobId);
    assert.equal(outside, path.join(resolveStateDir(tasks.cwd), "other.patches"));
    const stopped = [];

    await cancelJob(tasks.cwd, jobId, {
      terminateImpl: async (pid) => {
        stopped.push(pid);
        return { attempted: true, delivered: true, method: "taskkill" };
      }
    });

    assert.deepEqual(stopped.sort(), [111111, 222222]);
    const job = findJob(tasks.dataDir, jobId);
    assert.deepEqual([job.status, job.pid, job.copilotPid], ["cancelled", null, null]);
    assert.equal(fs.existsSync(path.join(outside, "0001.patch")), true);
  });
});

test("a cancel whose signal fails keeps that pid and blocks a resume, and a second cancel stops the process", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const { resolveCancelableJob } = await import("../plugins/copilot/scripts/lib/job-control.mjs");
    const [worker, copilot] = [0, 1].map(() =>
      spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" })
    );
    const jobId = "task-cancel-retry";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({
        id: jobId,
        status: "running",
        jobClass: "task",
        write: false,
        threadId: "session-of-the-cancelled-task",
        pid: worker.pid,
        copilotPid: copilot.pid
      });
    });
    const patchDir = await makePatchDir(tasks.cwd, jobId);
    try {
      const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
      // The companion stops; Copilot does not.
      const failing = async (pid) => {
        if (pid === copilot.pid) {
          throw new Error("taskkill failed");
        }
        return terminateProcessTree(pid);
      };
      await assert.rejects(cancelJob(tasks.cwd, jobId, { terminateImpl: failing }), /could not be stopped \(taskkill failed\)\. Run \/copilot:cancel task-cancel-retry again\./);
      await waitFor(() => !isAlive(worker.pid));
      const pending = findJob(tasks.dataDir, jobId);
      assert.deepEqual([pending.status, pending.pid, pending.copilotPid], ["cancelled", null, copilot.pid]);
      assert.equal(fs.existsSync(patchDir), true);
      assert.equal(resolveCancelableJob(tasks.cwd, jobId).job.id, jobId);
      const blocked = tasks.companion(["task", "--resume-last", "next step"]);
      assert.equal(blocked.status, 1);
      assert.match(blocked.stderr, /Task task-cancel-retry is still running/);
      assert.equal(JSON.parse(tasks.companion(["task-resume-candidate", "--json"]).stdout).available, false);

      await cancelJob(tasks.cwd, jobId);

      await waitFor(() => !isAlive(worker.pid) && !isAlive(copilot.pid));
      const done = findJob(tasks.dataDir, jobId);
      assert.deepEqual([done.status, done.pid, done.copilotPid], ["cancelled", null, null]);
      assert.equal(fs.existsSync(patchDir), false);
      assert.throws(() => resolveCancelableJob(tasks.cwd, jobId), /already cancelled/);
      assert.equal(JSON.parse(tasks.companion(["task-resume-candidate", "--json"]).stdout).candidate.id, jobId);
      assert.deepEqual(tasks.runs(), []);
    } finally {
      worker.kill("SIGKILL");
      copilot.kill("SIGKILL");
    }
  });
});

const STOP_ERROR = /Copilot \(process \d+\) could not be stopped: the stop failed/;

test("a run whose Copilot cannot be stopped keeps its answer and the Copilot pid, so a cancel can still stop it", async () => {
  const tasks = setUpTasks("hang-after-result");
  await withCompanionEnv(tasks.env, async ({ cancelJob, executeTaskRun }) => {
    const { runTrackedJob } = await import("../plugins/copilot/scripts/lib/tracked-jobs.mjs");
    const { readJobFile, resolveJobFile } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const { resolveCancelableJob } = await import("../plugins/copilot/scripts/lib/job-control.mjs");
    // A resume with a blank prompt has an empty summary, and a cancel must put that back too.
    const job = { id: "task-stuck-copilot", jobClass: "task", workspaceRoot: tasks.cwd, summary: "" };
    const readRecord = () => readJobFile(resolveJobFile(tasks.cwd, job.id));
    const mendStops = breakStops();
    try {
      const run = await runTrackedJob(job, () => executeTaskRun({ cwd: tasks.cwd, prompt: "x", jobId: job.id })).finally(mendStops);

      assert.equal(run.exitStatus, 1);
      const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
      const failed = findJob(tasks.dataDir, job.id);
      for (const record of [failed, readRecord()]) {
        assert.deepEqual([record.status, record.pid, record.copilotPid], ["failed", null, copilotPid]);
        assert.ok(record.copilotPidMark);
        assert.match(record.errorMessage, STOP_ERROR);
      }
      assert.equal(failed.summary, failed.errorMessage);
      const { result, rendered } = readRecord();
      assert.equal(result.rawOutput, "Fake Copilot answer.");
      assert.match(result.failureMessage, STOP_ERROR);
      assert.match(rendered, /^Fake Copilot answer\.\n/);
      assert.match(rendered, STOP_ERROR);
      assert.equal(tasks.runs().length, 1);
      assert.ok(isAlive(copilotPid));
      assert.equal(resolveCancelableJob(tasks.cwd, job.id).job.id, job.id);

      const failStop = async () => {
        throw new Error("the stop failed");
      };
      await assert.rejects(cancelJob(tasks.cwd, job.id, { terminateImpl: failStop }), /could not be stopped/);
      const pending = findJob(tasks.dataDir, job.id);
      assert.deepEqual([pending.summary, pending.runSummary], [failed.errorMessage, job.summary]);

      const cancel = await cancelJob(tasks.cwd, job.id);

      await waitFor(() => !isAlive(copilotPid) && !isAlive(childPid));
      assert.equal(cancel.job.summary, job.summary);
      for (const record of [findJob(tasks.dataDir, job.id), readRecord()]) {
        assert.deepEqual([record.status, record.copilotPid], ["failed", null]);
        assert.deepEqual([record.summary, "runSummary" in record], [job.summary, false]);
        assert.match(record.errorMessage, STOP_ERROR);
      }
      assert.deepEqual([readRecord().result, readRecord().rendered], [result, rendered]);
    } finally {
      killLeftCopilots(tasks.binDir);
    }
  });
});

test("a background task whose Copilot cannot be stopped shows its answer and the process, also after a cancel", async () => {
  const tasks = setUpTasks("hang-after-result");
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
    try {
      const launch = tasks.companion(["task", "--background", "--json", "x"], brokenStopEnv());
      assert.equal(launch.status, 0, launch.stderr);
      const { jobId } = JSON.parse(launch.stdout);
      await waitFor(() => findJob(tasks.dataDir, jobId)?.status === "failed", 30000);
      const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
      const assertResultShown = () => {
        const shown = tasks.companion(["result", jobId]).stdout;
        assert.match(shown, /^Fake Copilot answer\.\n/);
        assert.match(shown, STOP_ERROR);
      };

      assertResultShown();
      const status = tasks.companion(["status", jobId]).stdout;
      assert.ok(status.includes(`Summary: Copilot (process ${copilotPid}) could not be stopped`), status);

      // The worker has ended, so on Windows PowerShell can look up its Copilot, which can be slow.
      await cancelJob(tasks.cwd, jobId, {
        terminateImpl: (pid, options) => terminateProcessTree(pid, { ...options, deadline: Date.now() + 30000 })
      });

      await waitFor(() => !isAlive(copilotPid) && !isAlive(childPid));
      assertResultShown();
      const statusAfter = tasks.companion(["status", jobId]).stdout;
      assert.match(statusAfter, /Summary: x\n/);
      assert.doesNotMatch(statusAfter, /Summary: .*could not be stopped/);
    } finally {
      killLeftCopilots(tasks.binDir);
    }
  });
});

test("a worker whose final status cannot be saved keeps the pid and names a Copilot that still runs", async () => {
  const tasks = setUpTasks("hang-after-result");
  // Only the first save of the failed status fails, so the worker's own second save works.
  const preload = path.join(tasks.binDir, "fail-final-status.mjs");
  fs.writeFileSync(
    preload,
    `import fs from "node:fs";
import path from "node:path";
const renameSync = fs.renameSync;
let failed = false;
fs.renameSync = (from, to) => {
  if (!failed && path.basename(to) === "state.json" && JSON.parse(fs.readFileSync(from, "utf8")).jobs[0]?.status === "failed") {
    failed = true;
    throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
  }
  return renameSync(from, to);
};
`
  );
  const { NODE_OPTIONS } = brokenStopEnv();
  try {
    const launch = tasks.companion(["task", "--background", "--json", "x"], {
      NODE_OPTIONS: `${NODE_OPTIONS} --import ${pathToFileURL(preload).href}`
    });
    assert.equal(launch.status, 0, launch.stderr);
    const { jobId } = JSON.parse(launch.stdout);
    await waitFor(() => findJob(tasks.dataDir, jobId)?.status === "failed", 30000);

    const [[copilotPid]] = readFakeChildPids(tasks.binDir);
    const job = findJob(tasks.dataDir, jobId);
    const stopError = `Copilot (process ${copilotPid}) could not be stopped: the stop failed`;
    assert.ok(job.errorMessage.includes(`${stopError}\nAlso, its final status could not be saved`), job.errorMessage);
    assert.equal(job.copilotPid, copilotPid);
    const status = tasks.companion(["status", jobId]).stdout;
    assert.ok(status.includes(`Summary: ${stopError}`), status);

    const record = await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
      const { readJobFile, resolveJobFile } = await import("../plugins/copilot/scripts/lib/state.mjs");
      await cancelJob(tasks.cwd, jobId, { terminateImpl: async () => {} });
      return readJobFile(resolveJobFile(tasks.cwd, jobId));
    });
    for (const stopped of [findJob(tasks.dataDir, jobId), record]) {
      assert.deepEqual([stopped.copilotPid, stopped.summary, "runSummary" in stopped], [null, "x", false]);
    }
  } finally {
    killLeftCopilots(tasks.binDir);
  }
});

test("a run with no result, a failed result, or an error after its result still throws when its Copilot cannot be stopped", async () => {
  const toolStart = JSON.stringify({ type: "tool.execution_start", data: { toolCallId: "call-2", toolName: "create" } });
  // The last result event counts, so this one makes the run a failed one.
  const failedResult = JSON.stringify({ type: "result", exitCode: 1 });
  for (const [behavior, afterResult] of [
    ["forbidden-tool", ""],
    ["hang-after-result", failedResult],
    ["hang-after-result", toolStart],
    ["hang-after-result", "this is not json"]
  ]) {
    const tasks = setUpTasks(behavior, { env: { FAKE_COPILOT_ANSWER: "An answer.", FAKE_COPILOT_AFTER_RESULT: afterResult } });
    await withCompanionEnv(tasks.env, async () => {
      const { guardCopilotStart, runTrackedJob } = await import("../plugins/copilot/scripts/lib/tracked-jobs.mjs");
      const { runPromptModeTurn } = await import("../plugins/copilot/scripts/lib/copilot.mjs");
      const job = { id: "task-stuck-copilot", jobClass: "task", workspaceRoot: tasks.cwd };
      try {
        await assert.rejects(
          runTrackedJob(job, () =>
            runPromptModeTurn(tasks.cwd, {
              prompt: "x",
              guardStart: guardCopilotStart(tasks.cwd, job.id),
              terminateImpl: async () => {
                throw new Error("the stop failed");
              }
            })
          ),
          STOP_ERROR
        );

        const [[copilotPid]] = readFakeChildPids(tasks.binDir);
        const failed = findJob(tasks.dataDir, job.id);
        assert.deepEqual([failed.status, failed.pid, failed.copilotPid], ["failed", null, copilotPid], `${behavior} ${afterResult}`);
      } finally {
        killLeftCopilots(tasks.binDir);
      }
    });
  }
});

test("the summary of a failed task names a Copilot that still runs, and a cancel puts the request back", async () => {
  const request = "look at the null check";
  const failedResult = JSON.stringify({ type: "result", exitCode: 1 });
  const tasks = setUpTasks("hang-after-result", { env: { FAKE_COPILOT_AFTER_RESULT: failedResult } });
  try {
    const task = tasks.companion(["task", request], brokenStopEnv());

    assert.equal(task.status, 1);
    const [{ id }] = readJobs(tasks.dataDir);
    const [[copilotPid]] = readFakeChildPids(tasks.binDir);
    const stopError = `Copilot (process ${copilotPid}) could not be stopped: the stop failed`;
    await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
      const { readJobFile, resolveJobFile } = await import("../plugins/copilot/scripts/lib/state.mjs");
      const readRecords = () => [findJob(tasks.dataDir, id), readJobFile(resolveJobFile(tasks.cwd, id))];
      for (const record of readRecords()) {
        assert.deepEqual([record.status, record.copilotPid, record.errorMessage], ["failed", copilotPid, stopError]);
        assert.deepEqual([record.summary, record.runSummary], [stopError, request]);
      }
      const status = tasks.companion(["status", id]).stdout;
      assert.ok(status.includes(`Summary: ${stopError}\n`), status);

      await cancelJob(tasks.cwd, id, { terminateImpl: async () => {} });

      for (const record of readRecords()) {
        assert.deepEqual([record.status, record.copilotPid, record.errorMessage], ["failed", null, stopError]);
        assert.deepEqual([record.summary, "runSummary" in record], [request, false]);
      }
    });
  } finally {
    killLeftCopilots(tasks.binDir);
  }
});

test("a worker that stops before it runs its job marks the job failed", () => {
  const tasks = setUpTasks();
  const jobId = "task-no-request";
  const stateDir = path.join(tasks.dataDir, "state");
  // A real job gives the folder its name, so the broken one goes in the same workspace.
  assert.equal(tasks.companion(["task", "first"]).status, 0);
  const [workspace] = fs.readdirSync(stateDir);
  const stateFile = path.join(stateDir, workspace, "state.json");
  const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  state.jobs.unshift({ id: jobId, status: "queued", jobClass: "task", updatedAt: new Date().toISOString() });
  fs.writeFileSync(stateFile, JSON.stringify(state));
  fs.writeFileSync(path.join(stateDir, workspace, "jobs", `${jobId}.json`), JSON.stringify({ id: jobId }));

  const worker = tasks.companion(["task-worker", "--job-id", jobId]);

  assert.equal(worker.status, 1);
  const failed = findJob(tasks.dataDir, jobId);
  assert.equal(failed.status, "failed");
  assert.match(failed.errorMessage, /The background worker stopped: Stored job task-no-request is missing its task request payload\./);
});

test("a cancel that picked a queued job still stops the Copilot that its worker started since", async () => {
  const tasks = setUpTasks("hang");
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask, cancelJob }) => {
    const { resolveCancelableJob } = await import("../plugins/copilot/scripts/lib/job-control.mjs");
    const { job, request } = makeQueuedTask(tasks.cwd);
    // A stand-in that never claims the job, so the cancel below picks it while it is queued.
    const standIn = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
    try {
      await enqueueBackgroundTask(tasks.cwd, job, request, { spawnWorkerImpl: () => standIn });
      const { workspaceRoot, job: picked } = resolveCancelableJob(tasks.cwd, job.id);
      assert.equal(picked.status, "queued");
      assert.equal(picked.pid, standIn.pid);

      const worker = spawn(process.execPath, [SCRIPT, "task-worker", "--cwd", tasks.cwd, "--job-id", job.id], {
        cwd: tasks.cwd,
        env: tasks.env,
        detached: true,
        stdio: "ignore"
      });
      const { copilotPid } = await waitForCopilotStart(tasks.dataDir, tasks.binDir, job.id);
      const [[, childPid]] = readFakeChildPids(tasks.binDir);

      await cancelJob(workspaceRoot, picked.id);

      await waitFor(() => [worker.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 10000);
      assert.equal(findJob(tasks.dataDir, job.id).status, "cancelled");
    } finally {
      standIn.kill("SIGKILL");
    }
  });
});

test("overrideFailed cancels a failed job and stops the Copilot it kept; a finished job is refused without it, and a completed one always", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const stopped = [];
    const terminateImpl = async (pid) => {
      if (pid) {
        stopped.push(pid);
      }
      return { attempted: false, delivered: false, method: null };
    };
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift(
        { id: "task-failed-kept", status: "failed", jobClass: "task", write: false, pid: null, copilotPid: 333333, errorMessage: "Copilot exited." },
        { id: "task-failed-done", status: "failed", jobClass: "task", write: false, pid: null, copilotPid: null, errorMessage: "Copilot exited." },
        { id: "task-completed", status: "completed", jobClass: "task", write: false, pid: null, copilotPid: null }
      );
    });

    await assert.rejects(cancelJob(tasks.cwd, "task-failed-done", { terminateImpl }), /Job task-failed-done is already failed, so there is nothing to cancel\./);
    await assert.rejects(cancelJob(tasks.cwd, "task-completed", { terminateImpl, overrideFailed: true }), /Job task-completed is already completed/);
    await cancelJob(tasks.cwd, "task-failed-kept", { terminateImpl, reason: "The stop-time review timed out.", overrideFailed: true });

    const job = findJob(tasks.dataDir, "task-failed-kept");
    assert.deepEqual([job.status, job.errorMessage, job.copilotPid], ["cancelled", "The stop-time review timed out.", null]);
    assert.deepEqual(stopped, [333333]);
  });
});

const OTHER_PROGRAM = "setInterval(() => {}, 1000)";
const isWindows = process.platform === "win32";
const reusedNote = (pid) => `PID ${pid} now belongs to another program, so it was not stopped.`;

test("a cancel does not stop a program that now has a job's pid, and says so", async () => {
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
  const endedMark = isWindows ? { pipe: "copilot-companion-ended" } : { start: "an earlier start", savedAt: Date.now() + 60000 };
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
    // The real lookup, with more time than usual, because PowerShell can be slow.
    const terminateImpl = (pid, options) => terminateProcessTree(pid, { ...options, deadline: Date.now() + 30000 });
    const other = spawn(process.execPath, ["-e", OTHER_PROGRAM], { stdio: "ignore" });
    try {
      for (const [name, record, message] of [
        ["saved by an older version", { status: "running", updatedAt: minutesAgo(1), pid: other.pid }, "Cancelled by user. "],
        ["with a mark", { status: "running", updatedAt: minutesAgo(0), copilotPid: other.pid, copilotPidMark: endedMark }, "Cancelled by user. "],
        [
          "cancelled by an older version",
          { status: "cancelled", startedAt: minutesAgo(2), updatedAt: minutesAgo(1), pid: other.pid, errorMessage: "Cancelled." },
          "Cancelled. "
        ],
        // A cancel by the older version can have changed updatedAt after the reuse, so its end counts.
        [
          "failed in an older version",
          { status: "failed", completedAt: minutesAgo(1), updatedAt: new Date(Date.now() + 60000).toISOString(), copilotPid: other.pid, errorMessage: "Failed." },
          "Failed. "
        ]
      ]) {
        const id = `task-${name.replaceAll(" ", "-")}`;
        updateState(tasks.cwd, (state) => {
          state.jobs.unshift({ id, jobClass: "task", write: false, ...record });
        });

        const { job } = await cancelJob(tasks.cwd, id, { terminateImpl });

        assert.ok(isAlive(other.pid), name);
        const saved = findJob(tasks.dataDir, id);
        assert.deepEqual([saved.status, saved.pid ?? null, saved.copilotPid ?? null], [record.status === "failed" ? "failed" : "cancelled", null, null], name);
        assert.equal(saved.errorMessage, `${message}${reusedNote(other.pid)}`, name);
        assert.equal(job.errorMessage, saved.errorMessage, name);
      }

      // Here the older version's cancel came after the program started, so the pid can be either one's.
      const updatedAt = minutesAgo(0);
      updateState(tasks.cwd, (state) => {
        state.jobs.unshift({ id: "task-unsure", jobClass: "task", write: false, status: "cancelled", startedAt: minutesAgo(2), updatedAt, copilotPid: other.pid });
      });
      for (const attempt of [1, 2]) {
        await assert.rejects(
          cancelJob(tasks.cwd, "task-unsure", { terminateImpl }),
          new RegExp(`PID ${other.pid} was not stopped, .*: an older version saved it\\.`)
        );
        assert.ok(isAlive(other.pid), `attempt ${attempt}`);
        const saved = findJob(tasks.dataDir, "task-unsure");
        assert.deepEqual([saved.copilotPid, saved.copilotPidMark], [other.pid, { savedAt: Date.parse(updatedAt), unsure: true }]);
      }
    } finally {
      other.kill("SIGKILL");
    }
  });
});

test("a cancel that cannot check a pid stops nothing and keeps it with its old time, so a later cancel is safe", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
    const updatedAt = new Date(Date.now() - 60000).toISOString();
    const other = spawn(process.execPath, ["-e", OTHER_PROGRAM], { stdio: "ignore" });
    try {
      updateState(tasks.cwd, (state) => {
        state.jobs.unshift({ id: "task-unchecked", status: "running", jobClass: "task", write: false, updatedAt, pid: other.pid });
      });

      await assert.rejects(
        cancelJob(tasks.cwd, "task-unchecked", {
          // Linux needs no time for its lookup, so this test takes the macOS way everywhere.
          terminateImpl: (pid, options) => terminateProcessTree(pid, { ...options, platform: "darwin", deadline: Date.now() - 1 })
        }),
        new RegExp(`PID ${other.pid} was not stopped, .*no time was left.*Run /copilot:cancel task-unchecked again\\.$`)
      );

      const kept = findJob(tasks.dataDir, "task-unchecked");
      assert.deepEqual([kept.status, kept.pid, kept.pidMark], ["cancelled", other.pid, { savedAt: Date.parse(updatedAt) }]);
      await cancelJob(tasks.cwd, "task-unchecked", {
        terminateImpl: (pid, options) => terminateProcessTree(pid, { ...options, deadline: Date.now() + 30000 })
      });
      assert.ok(isAlive(other.pid));
      assert.match(findJob(tasks.dataDir, "task-unchecked").errorMessage, /now belongs to another program/);
    } finally {
      other.kill("SIGKILL");
    }
  });
});

test("a cancel stops a live companion with no start time lookup, and the Copilot of a companion that was killed", async () => {
  for (const killed of [false, true]) {
    const tasks = setUpTasks("hang");
    await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
      const { runCommandAsync, terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
      const launch = tasks.companion(["task", "--background", "--json", "run forever"]);
      assert.equal(launch.status, 0, launch.stderr);
      const job = await waitForCopilotStart(tasks.dataDir, tasks.binDir, JSON.parse(launch.stdout).jobId);
      const [[, childPid]] = readFakeChildPids(tasks.binDir);
      // The worker's own mark took the place of the launcher's.
      assert.deepEqual(Object.keys(job.pidMark), isWindows ? ["pipe"] : ["start", "savedAt"]);
      assert.deepEqual(Object.keys(job.copilotPidMark), [isWindows ? "pipe" : "start", "savedAt"]);
      if (killed) {
        process.kill(job.pid, "SIGKILL");
        await waitFor(() => !isAlive(job.pid));
      }

      const commands = [];
      await cancelJob(tasks.cwd, job.id, {
        terminateImpl: (pid, options) =>
          terminateProcessTree(pid, {
            ...options,
            deadline: Date.now() + 30000,
            runCommandImpl: (command, args, commandOptions) => {
              commands.push([pid, command]);
              return runCommandAsync(command, args, commandOptions);
            }
          })
      });

      await waitFor(() => [job.pid, job.copilotPid, childPid].every((pid) => !isAlive(pid)));
      assert.equal(findJob(tasks.dataDir, job.id).errorMessage, "Cancelled by user.");
      if (isWindows) {
        const forCompanion = commands.filter(([pid]) => pid === job.pid).map(([, command]) => command);
        assert.deepEqual(forCompanion, killed ? [] : ["taskkill"]);
      }
    });
  }
});

test(
  "on Windows, a companion's stop that also ends Copilot starts no second taskkill",
  { skip: !isWindows && "only Windows stops the companion first" },
  async () => {
    const { stopJobProcesses } = await import("../plugins/copilot/scripts/lib/tracked-jobs.mjs");
    const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
    const living = new Set([111111, 222222]);
    const commands = [];
    const mark = { savedAt: Date.now() };

    const { outcomes } = await stopJobProcesses({ pid: 111111, copilotPid: 222222 }, (key) =>
      terminateProcessTree(key === "pid" ? 111111 : 222222, {
        // The companion's mark needs no lookup in this test.
        mark: key === "pid" ? undefined : mark,
        runCommandImpl: async (command, args) => {
          commands.push([command, args[1]]);
          living.clear();
          return { command, args, status: 0, signal: null, stdout: "", stderr: "", error: null };
        },
        killImpl(pid) {
          if (!living.has(pid)) {
            throw Object.assign(new Error("no such process"), { code: "ESRCH" });
          }
        }
      })
    );

    assert.deepEqual(outcomes.map((outcome) => outcome.status), ["fulfilled", "fulfilled"]);
    assert.deepEqual(commands, [["taskkill", "111111"]]);
  }
);

test("a companion's stop that hangs does not keep Copilot's stop from starting", { timeout: 30000 }, async (t) => {
  const { stopJobProcesses } = await import("../plugins/copilot/scripts/lib/tracked-jobs.mjs");
  // On a clock of its own, a computer that stands still for a moment cannot make the stop late.
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.now() });
  // With less than 1 second left, Copilot's stop still starts before the deadline.
  for (const timeLeftMs of [Infinity, 800]) {
    const deadline = Date.now() + timeLeftMs;
    const started = [];
    let endCompanionStop;

    // The companion's stop ends only once Copilot's stop has started.
    const stopping = stopJobProcesses(
      { pid: 111111, copilotPid: 222222 },
      (key) => {
        started.push(key);
        if (key === "copilotPid") {
          endCompanionStop();
          assert.ok(Date.now() < deadline, `${Date.now() - deadline} ms late`);
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          endCompanionStop = resolve;
        });
      },
      deadline
    );
    for (let waitedMs = 0; !started.includes("copilotPid"); waitedMs += 50) {
      assert.ok(waitedMs < 5000, "Copilot's stop did not start");
      t.mock.timers.tick(50);
      await new Promise((resolve) => setImmediate(resolve));
    }
    const { outcomes } = await stopping;
    assert.deepEqual(outcomes.map(({ status }) => status), ["fulfilled", "fulfilled"]);

    assert.deepEqual(started, ["pid", "copilotPid"]);
  }
});

test("a cancel updates the record only after both stops, because the wait for the state lock would hold back Copilot's stop", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const id = "task-clear-last";
    updateState(tasks.cwd, (state) => {
      state.jobs.unshift({ id, status: "running", jobClass: "task", write: false, pid: 111111, copilotPid: 222222 });
    });
    let atCopilotStop = null;

    const { job } = await cancelJob(tasks.cwd, id, {
      terminateImpl: async (pid) => {
        if (pid === 222222) {
          atCopilotStop = findJob(tasks.dataDir, id);
        }
        return { attempted: false, delivered: false, method: null, reused: true };
      }
    });

    assert.deepEqual([atCopilotStop.pid, atCopilotStop.copilotPid], [111111, 222222]);
    const saved = findJob(tasks.dataDir, id);
    assert.deepEqual([saved.pid, saved.copilotPid], [null, null]);
    assert.equal(saved.errorMessage, `Cancelled by user. ${reusedNote(111111)} ${reusedNote(222222)}`);
    assert.equal(job.errorMessage, saved.errorMessage);
  });
});

// Only the rename to this file fails, so every other write still works.
async function withFailingWrite(t, file, fn) {
  const renameSync = fs.renameSync;
  const failing = t.mock.method(fs, "renameSync", (from, to) => {
    if (to === file) {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return renameSync(from, to);
  });
  try {
    return await fn();
  } finally {
    failing.mock.restore();
  }
}

function markedJob(id) {
  return {
    id,
    status: "running",
    jobClass: "task",
    write: true,
    pid: 111111,
    pidMark: { savedAt: 1000 },
    copilotPid: 222222,
    copilotPidMark: { savedAt: 2000 }
  };
}

test("a cancel stops both processes and saves its status when the job file cannot be written", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { resolveJobFile, upsertJob } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const id = "task-cancel-no-job-file";
    upsertJob(tasks.cwd, markedJob(id));
    const stops = [];
    let atFirstStop = null;

    const { job } = await withFailingWrite(t, resolveJobFile(tasks.cwd, id), () =>
      cancelJob(tasks.cwd, id, {
        terminateImpl: async (pid, { mark }) => {
          atFirstStop ??= findJob(tasks.dataDir, id);
          stops.push([pid, mark]);
          return { attempted: true, delivered: true, method: "taskkill" };
        }
      })
    );

    assert.deepEqual(stops, [[111111, { savedAt: 1000 }], [222222, { savedAt: 2000 }]]);
    assert.deepEqual([atFirstStop.status, atFirstStop.pid, atFirstStop.copilotPid], ["cancelled", 111111, 222222]);
    const saved = findJob(tasks.dataDir, id);
    assert.deepEqual([saved.status, saved.pid, saved.copilotPid], ["cancelled", null, null]);
    assert.deepEqual([job.id, job.status, job.pid, job.copilotPid], [id, "cancelled", null, null]);
  });
});

test("a cancel fails and stops nothing when the job state cannot be written", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { resolveStateFile, upsertJob } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const id = "task-cancel-no-state";
    upsertJob(tasks.cwd, markedJob(id));
    const stops = [];

    await withFailingWrite(t, resolveStateFile(tasks.cwd), () =>
      assert.rejects(cancelJob(tasks.cwd, id, { terminateImpl: async (pid) => stops.push(pid) }), /disk full/)
    );

    assert.deepEqual(stops, []);
    const saved = findJob(tasks.dataDir, id);
    assert.deepEqual([saved.status, saved.pid, saved.copilotPid], ["running", 111111, 222222]);
  });
});

test("a cancel without its job file keeps only the pid whose stop failed, and a second cancel stops only that one", async (t) => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
    const { resolveJobFile, upsertJob } = await import("../plugins/copilot/scripts/lib/state.mjs");
    const id = "task-cancel-half-no-job-file";
    upsertJob(tasks.cwd, markedJob(id));
    const stops = [];

    await withFailingWrite(t, resolveJobFile(tasks.cwd, id), async () => {
      await assert.rejects(
        cancelJob(tasks.cwd, id, {
          terminateImpl: async (pid) => {
            if (pid === 222222) {
              throw new Error("taskkill failed");
            }
            return { attempted: true, delivered: true, method: "taskkill" };
          }
        }),
        /could not be stopped \(taskkill failed\)\. Run \/copilot:cancel task-cancel-half-no-job-file again\.$/
      );
      const pending = findJob(tasks.dataDir, id);
      assert.deepEqual(
        [pending.status, pending.pid, pending.copilotPid, pending.copilotPidMark],
        ["cancelled", null, 222222, { savedAt: 2000 }]
      );

      await cancelJob(tasks.cwd, id, {
        terminateImpl: async (pid, { mark }) => {
          stops.push([pid, mark]);
          return { attempted: true, delivered: true, method: "taskkill" };
        }
      });
    });

    assert.deepEqual(stops, [[222222, { savedAt: 2000 }]]);
    const done = findJob(tasks.dataDir, id);
    assert.deepEqual([done.status, done.pid, done.copilotPid], ["cancelled", null, null]);
  });
});

test("a worker that claimed its job marks it failed when the job file cannot be written", async () => {
  const tasks = setUpTasks();
  await withCompanionEnv(tasks.env, async ({ enqueueBackgroundTask }) => {
    const { job, request } = makeQueuedTask(tasks.cwd);
    // The write must fail in the worker's own process, so the worker loads this module first.
    const preload = path.join(tasks.binDir, "fail-job-file.mjs");
    fs.writeFileSync(
      preload,
      `import fs from "node:fs";
import path from "node:path";
const renameSync = fs.renameSync;
fs.renameSync = (from, to) => {
  if (path.basename(to) === ${JSON.stringify(`${job.id}.json`)}) {
    throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
  }
  return renameSync(from, to);
};
`
    );

    await enqueueBackgroundTask(tasks.cwd, job, request, {
      spawnWorkerImpl: (cwd, jobId) => {
        const worker = run(
          process.execPath,
          ["--import", pathToFileURL(preload).href, SCRIPT, "task-worker", "--cwd", cwd, "--job-id", jobId],
          { cwd, env: tasks.env, timeout: 30000 }
        );
        assert.equal(worker.status, 1, worker.stderr);
        assert.match(worker.stderr, /disk full/);
        return { pid: 424242 };
      }
    });

    const failed = findJob(tasks.dataDir, job.id);
    assert.deepEqual(
      [failed.status, failed.pid, failed.copilotPid ?? null, failed.errorMessage],
      ["failed", null, null, "The background worker stopped: disk full"]
    );
    assert.deepEqual(tasks.runs(), []);
  });
});

test("a job log that cannot be read does not hide any job from the status", async () => {
  const tasks = setUpTasks();
  const badLog = path.join(tasks.binDir, "bad.log");
  const goodLog = path.join(tasks.binDir, "good.log");
  fs.mkdirSync(badLog);
  fs.writeFileSync(goodLog, "[2026-01-01T00:00:00.000Z] Running command: git log\n");
  await withCompanionEnv(tasks.env, async () => {
    const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
    updateState(tasks.cwd, (state) => {
      state.jobs = [
        { id: "task-bad-log", status: "running", jobClass: "task", logFile: badLog },
        { id: "task-good-log", status: "running", jobClass: "task", logFile: goodLog },
        { id: "task-no-log", status: "failed", jobClass: "task", logFile: path.join(tasks.binDir, "missing.log") }
      ];
    });
  });

  const all = tasks.companion(["status"]);
  assert.equal(all.status, 0, all.stderr);
  for (const jobId of ["task-bad-log", "task-good-log", "task-no-log"]) {
    assert.ok(all.stdout.includes(jobId), all.stdout);
  }

  const json = tasks.companion(["status", "--json"]);
  assert.equal(json.status, 0, json.stderr);
  const { running, latestFinished } = JSON.parse(json.stdout);
  assert.deepEqual(Object.fromEntries([...running, latestFinished].map((job) => [job.id, job.progressPreview])), {
    "task-bad-log": [],
    "task-good-log": ["Running command: git log"],
    "task-no-log": []
  });

  const single = tasks.companion(["status", "task-bad-log"]);
  assert.equal(single.status, 0, single.stderr);
  assert.ok(single.stdout.includes(`Log: ${badLog}`), single.stdout);
  assert.doesNotMatch(single.stdout, /Progress:/);
});

test("status, result, cancel and the resume check name a damaged job state and its reason, and do not change it", async (t) => {
  const tasks = setUpTasks();
  const { stateFile, text, error } = await damageJobState(tasks);

  for (const args of [
    ["status"],
    ["status", "task-gone"],
    ["result"],
    ["result", "task-gone"],
    ["cancel"],
    ["cancel", "task-gone"],
    ["task-resume-candidate", "--json"]
  ]) {
    await t.test(args.join(" "), () => {
      const result = tasks.companion(args);

      assert.deepEqual([result.status, result.stdout, result.stderr], [1, "", error]);
      assert.equal(fs.readFileSync(stateFile, "utf8"), text);
    });
  }
});

test("setup still gives its report when the job state is damaged", async () => {
  const tasks = setUpTasks();
  await damageJobState(tasks);

  const result = tasks.companion(["setup", "--json"]);

  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.ready, true);
  assert.equal(payload.reviewGateEnabled, false);
});
