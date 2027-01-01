// Changed from upstream codex-plugin-cc (Apache-2.0): split out of tests/runtime.test.mjs;
// the Stop gate tests run the plugin's hooks against the fake copilot CLI.
import { spawn } from "node:child_process";
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

import { readFakeChildPids } from "./fake-copilot-fixture.mjs";
import { noteChild } from "./helpers.mjs";
import {
  GATE_HOOK,
  GATE_TITLE,
  breakStops,
  brokenStopEnv,
  findJob,
  findPatchDirs,
  isAlive,
  killLeftCopilots,
  makeLargeRepo,
  makeRepo,
  readJobs,
  setUpGate,
  setUpTasks,
  waitFor,
  withCompanionEnv
} from "./runtime-helpers.mjs";

function findJobByTitle(dataDir, title) {
  try {
    return readJobs(dataDir).find((job) => job.title === title) ?? null;
  } catch {
    return null;
  }
}

// Keeps the gate's own run limit, so that a test fires it once Copilot runs and a slow start cannot pass it.
// The whole-hook tests also run the source of this function in the hook's process.
function holdGateLimit() {
  const { setTimeout } = globalThis;
  let limit = null;
  globalThis.setTimeout = (callback, ms, ...args) => {
    if (ms > 10 * 60 * 1000) {
      limit = callback;
      return undefined;
    }
    return setTimeout(callback, ms, ...args);
  };
  return {
    fire() {
      if (!limit) {
        throw new Error("The gate set no run limit.");
      }
      limit();
    },
    // Also fires a kept limit, so a failed test leaves no run behind.
    restore() {
      globalThis.setTimeout = setTimeout;
      limit?.();
    }
  };
}

async function waitForGateCopilot(dataDir, binDir) {
  let job = null;
  await waitFor(() => {
    job = findJobByTitle(dataDir, GATE_TITLE);
    return job?.copilotPid && readFakeChildPids(binDir).length > 0;
  }, 30000);
  return job;
}

test("the whole gate hook, past its limit, prints the block decision and cleans up before its own timeout", async () => {
  const { repo, env, dataDir, binDir } = setUpGate("hang", { repo: makeLargeRepo() });
  const script = `${holdGateLimit}
const limit = holdGateLimit();
process.once("message", () => limit.fire());
import(${JSON.stringify(pathToFileURL(GATE_HOOK).href)}).then((hook) => hook.main());`;
  const hook = spawn(process.execPath, ["--input-type=module", "-e", script], {
    cwd: repo,
    env,
    stdio: ["pipe", "pipe", "pipe", "ipc"]
  });
  let stdout = "";
  hook.stdout.on("data", (chunk) => {
    stdout += chunk;
  });
  const exited = new Promise((resolve) => hook.on("exit", (code) => resolve(code)));
  hook.stdin.end(JSON.stringify({ cwd: repo, last_assistant_message: "Edited the text files." }));
  try {
    await waitForGateCopilot(dataDir, binDir);
    const [[copilotPid, childPid]] = readFakeChildPids(binDir);
    hook.send("limit");
    // Stands in for Claude Code's own hook timeout, which is 60 s after the run limit.
    const hookTimeout = setTimeout(() => hook.kill("SIGKILL"), 60000);
    const code = await exited;
    clearTimeout(hookTimeout);

    assert.equal(code, 0);
    assert.deepEqual(JSON.parse(stdout), {
      decision: "block",
      reason:
        "The stop-time Copilot review task timed out after 14 minutes. Run /copilot:review --wait manually or bypass the gate."
    });
    const job = findJobByTitle(dataDir, GATE_TITLE);
    assert.equal(job.status, "cancelled");
    await waitFor(() => [copilotPid, childPid].every((pid) => !isAlive(pid)), 5000);
    assert.deepEqual(findPatchDirs(dataDir), []);
  } finally {
    // Ends a hook that still runs. The callback takes the error of a hook that has ended.
    hook.send("limit", () => {});
    killLeftCopilots(binDir);
    await exited;
  }
});

test("the whole gate hook ends right after its answer when it cannot stop its companion", async (t) => {
  for (const stopBy of ["limit", "signal"]) {
    await t.test(stopBy, async () => {
      const { repo, env, dataDir, binDir } = setUpGate("hang");
      const script = `import childProcess from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
${breakStops}
${holdGateLimit}
${isAlive}
const limit = holdGateLimit();
process.once("message", ({ stopBy, companionPid }) => {
  if (companionPid) {
    breakStops();
    process.on("exit", () => fs.writeSync(2, \`companion alive: \${isAlive(companionPid)}\\n\`));
  }
  if (stopBy === "signal") {
    process.emit("SIGTERM", "SIGTERM");
  } else {
    limit.fire();
  }
});
import(${JSON.stringify(pathToFileURL(GATE_HOOK).href)}).then((hook) => hook.main());`;
      const args = ["--input-type=module", "-e", script];
      const hook = spawn(process.execPath, args, { cwd: repo, env, stdio: ["pipe", "pipe", "pipe", "ipc"] });
      noteChild(hook, process.execPath, args);
      let stdout = "";
      let stderr = "";
      hook.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
      hook.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
      const closed = new Promise((resolve) => hook.on("close", (code, signal) => resolve({ code, signal })));
      // The guard only ends a hook that hangs.
      const waitForEnd = () => {
        const guard = setTimeout(() => hook.kill("SIGKILL"), 20000);
        return closed.finally(() => clearTimeout(guard));
      };
      hook.stdin.end(JSON.stringify({ cwd: repo, last_assistant_message: "Edited." }));
      let job = null;
      try {
        job = await waitForGateCopilot(dataDir, binDir);
        hook.send({ stopBy, companionPid: job.pid });
        const end = await waitForEnd();

        assert.deepEqual(end, { code: stopBy === "signal" ? 143 : 0, signal: null }, "The hook did not end by itself.");
        const errors =
          `the stop failed Job ${job.id} is cancelled, but a process could not be stopped (the stop failed; the stop failed). ` +
          `Run /copilot:cancel ${job.id} again.`;
        if (stopBy === "signal") {
          assert.equal(stdout, "");
          assert.equal(stderr, `${errors}\ncompanion alive: true\n`);
        } else {
          assert.deepEqual(JSON.parse(stdout), {
            decision: "block",
            reason: `The stop-time Copilot review task timed out after 14 minutes. ${errors} Run /copilot:review --wait manually or bypass the gate.`
          });
          assert.match(stderr, /^companion alive: true$/m);
        }
        // On Windows the companion ends together with the hook.
        if (process.platform === "win32") {
          await waitFor(() => !isAlive(job.pid), 5000);
        } else {
          assert.ok(isAlive(job.pid));
        }
      } finally {
        if (job) {
          hook.kill("SIGKILL");
        } else {
          // The stops of the hook still work here, so it can stop its companion itself.
          hook.send({ stopBy: "limit" }, () => {});
        }
        await waitForEnd();
        // On Windows they ended with the hook, and another process can have their numbers now.
        if (process.platform !== "win32") {
          job ??= findJobByTitle(dataDir, GATE_TITLE);
          for (const pid of [job?.pid, ...readFakeChildPids(binDir).flat()].filter((pid) => pid && isAlive(pid))) {
            try {
              process.kill(pid, "SIGKILL");
            } catch {
              // It can end at this moment.
            }
          }
        }
      }
    });
  }
});

test("a gate run past its limit blocks, stops the companion, Copilot and its child, and removes the patch folder", async () => {
  for (const behavior of ["hang", "hang-ignore-sigterm"]) {
    const repo = makeLargeRepo();
    const tasks = setUpTasks(behavior, { cwd: repo });
    await withCompanionEnv(tasks.env, async () => {
      const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
      const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
      // A signal in the kill wait, where a Copilot that ignores SIGTERM keeps the companion alive,
      // must not end the cleanup halfway.
      const stopWithSignal = (pid) => {
        const stopping = terminateProcessTree(pid);
        process.emit("SIGTERM", "SIGTERM");
        return stopping;
      };
      const terminateImpl = behavior === "hang-ignore-sigterm" ? stopWithSignal : undefined;
      const limit = holdGateLimit();
      const pending = runStopReview(repo, { last_assistant_message: "Edited." }, { terminateImpl });
      try {
        const job = await waitForGateCopilot(tasks.dataDir, tasks.binDir);
        const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
        assert.equal(findPatchDirs(tasks.dataDir).length, 1);
        const firedAt = Date.now();
        limit.fire();
        const review = await pending;

        assert.deepEqual(review, {
          ok: false,
          reason:
            "The stop-time Copilot review task timed out after 14 minutes. Run /copilot:review --wait manually or bypass the gate."
        });
        // The hook keeps 60 s for this part.
        assert.ok(Date.now() - firedAt < 60000, behavior);
        await waitFor(() => [job.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 5000);
        const stopped = findJob(tasks.dataDir, job.id);
        assert.deepEqual([stopped.status, stopped.pid, stopped.copilotPid], ["cancelled", null, null]);
        assert.equal(stopped.errorMessage, "The stop-time review timed out.");
        assert.deepEqual(findPatchDirs(tasks.dataDir), [], behavior);
      } finally {
        limit.restore();
        killLeftCopilots(tasks.binDir);
        await pending;
      }
    });
  }
});

test("a gate run past its limit still cancels its job and stops Copilot when the companion's own stop fails", async () => {
  const tasks = setUpTasks("hang", { cwd: makeRepo() });
  await withCompanionEnv(tasks.env, async () => {
    const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
    const limit = holdGateLimit();
    const pending = runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, {
      terminateImpl: async () => {
        throw new Error("taskkill failed");
      }
    });
    try {
      const job = await waitForGateCopilot(tasks.dataDir, tasks.binDir);
      const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
      limit.fire();
      const review = await pending;

      assert.equal(review.ok, false);
      assert.match(review.reason, /timed out after 14 minutes\. taskkill failed Run \/copilot:review/);
      await waitFor(() => [job.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 10000);
      const stopped = findJob(tasks.dataDir, job.id);
      assert.deepEqual([stopped.status, stopped.pid, stopped.copilotPid], ["cancelled", null, null]);
    } finally {
      limit.restore();
      killLeftCopilots(tasks.binDir);
      await pending;
    }
  });
});

test("a gate run that it stops cancels its job even when the companion saved the job as failed while it was being stopped", async () => {
  for (const [stopBy, reason] of [
    ["limit", "The stop-time review timed out."],
    ["signal", "The stop-time review was stopped."]
  ]) {
    const tasks = setUpTasks("hang", { cwd: makeRepo() });
    await withCompanionEnv(tasks.env, async () => {
      const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
      const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
      const { terminateProcessTree } = await import("../plugins/copilot/scripts/lib/process.mjs");
      // Stands in for taskkill stopping Copilot before the companion: the companion's runner fails and
      // saves the job as failed before the gate's cancel reads it.
      const terminateImpl = async (pid) => {
        await terminateProcessTree(pid);
        updateState(tasks.cwd, (state) => {
          const job = state.jobs.find((entry) => entry.title === GATE_TITLE);
          Object.assign(job, { status: "failed", phase: "failed", pid: null, copilotPid: null, errorMessage: "Copilot exited." });
        });
      };

      const limit = holdGateLimit();
      const pending = runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { terminateImpl });
      try {
        const job = await waitForGateCopilot(tasks.dataDir, tasks.binDir);
        const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
        if (stopBy === "signal") {
          process.emit("SIGTERM", "SIGTERM");
        } else {
          limit.fire();
        }
        const review = await pending;

        assert.equal(review.ok, false, stopBy);
        await waitFor(() => [job.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 10000);
        const stopped = findJob(tasks.dataDir, job.id);
        assert.deepEqual([stopped.status, stopped.errorMessage, stopped.pid, stopped.copilotPid], ["cancelled", reason, null, null], stopBy);
        assert.deepEqual(findPatchDirs(tasks.dataDir), [], stopBy);
      } finally {
        limit.restore();
        killLeftCopilots(tasks.binDir);
        await pending;
      }
    });
  }
});

test("a gate whose companion is killed outright cancels its job, stops Copilot and its child, and blocks", async () => {
  const repo = makeLargeRepo();
  const tasks = setUpTasks("hang", { cwd: repo });
  await withCompanionEnv(tasks.env, async () => {
    const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);

    const pending = runStopReview(repo, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });
    let job = null;
    await waitFor(() => {
      job = findJobByTitle(tasks.dataDir, GATE_TITLE);
      return job?.copilotPid && readFakeChildPids(tasks.binDir).length > 0;
    }, 30000);
    const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
    process.kill(job.pid, "SIGKILL");
    const review = await pending;

    assert.equal(review.ok, false);
    assert.match(review.reason, /^The stop-time Copilot review task failed/);
    await waitFor(() => [job.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 10000);
    const stopped = findJob(tasks.dataDir, job.id);
    assert.deepEqual([stopped.status, stopped.copilotPid], ["cancelled", null]);
    assert.equal(stopped.errorMessage, "The stop-time review's companion ended before its job did.");
    assert.deepEqual(findPatchDirs(tasks.dataDir), []);
  });
});

// The gate's companion ends when its job is already over and names a Copilot that still runs. On Windows,
// Copilot ends together with its companion, so another process stands in for it. The companion is killed
// (`pid`), or its first Copilot is (`copilotPid`), and then the companion reports that and ends with 1.
async function endGateJob(tasks, status, killed = "pid", copilotPidMark = null) {
  const { updateState } = await import("../plugins/copilot/scripts/lib/state.mjs");
  let job = null;
  await waitFor(() => {
    job = findJobByTitle(tasks.dataDir, GATE_TITLE);
    return job?.copilotPid && readFakeChildPids(tasks.binDir).length > 0;
  }, 30000);
  const copilot = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  updateState(tasks.cwd, (state) => {
    Object.assign(
      state.jobs.find((entry) => entry.id === job.id),
      { status, phase: status, pid: null, copilotPid: copilot.pid, copilotPidMark, errorMessage: "The first error." }
    );
  });
  process.kill(job[killed], "SIGKILL");
  return { jobId: job.id, logFile: job.logFile, copilot };
}

for (const status of ["failed", "cancelled"]) {
  test(`a gate whose companion ended stops the Copilot that its ${status} job still names`, async () => {
    const tasks = setUpTasks("hang", { cwd: makeRepo() });
    await withCompanionEnv(tasks.env, async () => {
      const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
      const pending = runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });
      const { jobId, logFile, copilot } = await endGateJob(tasks, status);
      try {
        const review = await pending;

        assert.equal(review.ok, false);
        assert.ok(review.reason.endsWith(`\nThe gate checked again: the review's process ${copilot.pid} no longer runs.`), review.reason);
        await waitFor(() => !isAlive(copilot.pid));
        const stopped = findJob(tasks.dataDir, jobId);
        assert.deepEqual([stopped.status, stopped.errorMessage, stopped.copilotPid], [status, "The first error.", null]);
        assert.match(fs.readFileSync(logFile, "utf8"), /The stop-time review's job ended, but it still named a process\./);
      } finally {
        copilot.kill("SIGKILL");
        killLeftCopilots(tasks.binDir);
      }
    });
  });
}

test("a gate that stops the Copilot that its companion could not stop says so after the companion's message", async () => {
  const tasks = setUpTasks("hang-after-result", { cwd: makeRepo() });
  await withCompanionEnv({ ...tasks.env, ...brokenStopEnv() }, async () => {
    const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
    try {
      const review = await runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });

      const [[copilotPid, childPid]] = readFakeChildPids(tasks.binDir);
      assert.deepEqual(review, {
        ok: false,
        reason:
          `The stop-time Copilot review task failed: Copilot (process ${copilotPid}) could not be stopped: the stop failed\n` +
          `The gate checked again: the review's process ${copilotPid} no longer runs.`
      });
      await waitFor(() => !isAlive(copilotPid) && !isAlive(childPid));
    } finally {
      killLeftCopilots(tasks.binDir);
    }
  });
});

for (const [name, killed, firstText] of [
  [
    "a gate that cannot stop the Copilot of its failed job blocks, and a cancel can still stop it",
    "pid",
    /^The stop-time Copilot review task failed/
  ],
  [
    "a gate that cannot stop the Copilot of its failed job also gives the failure message of the companion",
    "copilotPid",
    /^The stop-time Copilot review task failed: Copilot stopped before it sent a result/
  ]
]) {
  test(name, async () => {
    const tasks = setUpTasks("hang", { cwd: makeRepo() });
    await withCompanionEnv(tasks.env, async ({ cancelJob }) => {
      const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
      const pending = runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });
      const { jobId, copilot } = await endGateJob(tasks, "failed", killed);
      const mendStops = breakStops();
      try {
        const review = await pending.finally(mendStops);

        assert.equal(review.ok, false);
        assert.match(review.reason, firstText);
        assert.match(review.reason, /could not be stopped \(the stop failed\)\. Run \/copilot:cancel \S+ again\.$/);
        assert.ok(review.reason.includes(`/copilot:cancel ${jobId} `), review.reason);
        const kept = findJob(tasks.dataDir, jobId);
        assert.deepEqual([kept.status, kept.errorMessage, kept.copilotPid], ["failed", "The first error.", copilot.pid]);
        assert.ok(isAlive(copilot.pid));

        await cancelJob(tasks.cwd, jobId);

        await waitFor(() => !isAlive(copilot.pid));
      } finally {
        copilot.kill("SIGKILL");
        killLeftCopilots(tasks.binDir);
      }
    });
  });
}

test("a gate leaves a program alone that now has the pid of its failed job's Copilot", async () => {
  const tasks = setUpTasks("hang", { cwd: makeRepo() });
  await withCompanionEnv(tasks.env, async () => {
    const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);
    const pending = runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });
    // The program started long after this mark was saved, so it is not the Copilot of the job.
    const { jobId, copilot: other } = await endGateJob(tasks, "failed", "pid", { savedAt: Date.now() - 60000 });
    try {
      const review = await pending;

      assert.equal(review.ok, false);
      assert.ok(isAlive(other.pid));
      const kept = findJob(tasks.dataDir, jobId);
      assert.deepEqual([kept.status, kept.pid, kept.copilotPid], ["failed", null, null]);
      assert.equal(
        kept.errorMessage,
        `The first error. PID ${other.pid} now belongs to another program, so it was not stopped.`
      );
      assert.ok(
        review.reason.endsWith(`\nThe gate checked again: the review's process ${other.pid} no longer runs.`),
        review.reason
      );
    } finally {
      other.kill("SIGKILL");
      killLeftCopilots(tasks.binDir);
    }
  });
});

test("a gate whose job failed and names no process does not try to cancel it", async () => {
  const tasks = setUpTasks("old-version", { cwd: makeRepo() });
  await withCompanionEnv(tasks.env, async () => {
    const { runStopReview } = await import(pathToFileURL(GATE_HOOK).href);

    const review = await runStopReview(tasks.cwd, { last_assistant_message: "Edited." }, { timeoutMs: 60000 });

    // The companion ended with no JSON message, so the reason holds its stderr and any error of the cancel.
    const job = findJobByTitle(tasks.dataDir, GATE_TITLE);
    assert.equal(review.ok, false);
    assert.ok(review.reason.includes(job.errorMessage), review.reason);
    assert.doesNotMatch(review.reason, /nothing to cancel/);
    assert.doesNotMatch(review.reason, /The gate checked again/);
    assert.deepEqual([job.status, job.pid, job.copilotPid], ["failed", null, null]);
    assert.doesNotMatch(fs.readFileSync(job.logFile, "utf8"), /it still named a process/);
  });
});

test(
  "a gate hook stopped with SIGTERM stops its companion, Copilot and Copilot's child, and removes its patch folder",
  { skip: process.platform === "win32" && "Windows has no SIGTERM that a process can handle" },
  async () => {
    const { repo, env, dataDir, binDir } = setUpGate("hang", { repo: makeLargeRepo() });
    const hook = spawn(process.execPath, [GATE_HOOK], { cwd: repo, env, stdio: ["pipe", "ignore", "ignore"] });
    const exited = new Promise((resolve) => hook.on("exit", (code) => resolve(code)));
    hook.stdin.end(JSON.stringify({ cwd: repo, last_assistant_message: "Edited." }));
    let job = null;
    await waitFor(() => {
      job = findJobByTitle(dataDir, GATE_TITLE);
      return job?.copilotPid && readFakeChildPids(binDir).length > 0;
    }, 30000);
    const [[copilotPid, childPid]] = readFakeChildPids(binDir);
    assert.equal(findPatchDirs(dataDir).length, 1);

    hook.kill("SIGTERM");

    assert.equal(await exited, 143);
    await waitFor(() => [job.pid, copilotPid, childPid].every((pid) => !isAlive(pid)), 5000);
    const stopped = findJob(dataDir, job.id);
    assert.deepEqual([stopped.status, stopped.errorMessage], ["cancelled", "The stop-time review was stopped."]);
    assert.deepEqual(findPatchDirs(dataDir), []);
  }
);
