import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

import { makeTempDir } from "./helpers.mjs";
import {
  createJobLogFile,
  createJobProgressUpdater,
  createProgressReporter,
  runTrackedJob
} from "../plugins/copilot/scripts/lib/tracked-jobs.mjs";
import { renderJobStatusReport, renderStoredJobResult } from "../plugins/copilot/scripts/lib/render.mjs";
import { listJobs, readJobFile, resolveJobFile, updateState, upsertJob } from "../plugins/copilot/scripts/lib/state.mjs";

process.env.CLAUDE_PLUGIN_DATA = makeTempDir();

function findJob(workspace, id) {
  return listJobs(workspace).find((job) => job.id === id);
}

function cancelJob(workspace, id) {
  updateState(workspace, (state) => {
    const job = state.jobs.find((entry) => entry.id === id);
    job.status = "cancelled";
    job.phase = "cancelled";
  });
}

function saveCopilotPid(workspace, id) {
  updateState(workspace, (state) => {
    const job = state.jobs.find((entry) => entry.id === id);
    Object.assign(job, { copilotPid: 4242, copilotPidMark: { savedAt: 1 } });
  });
}

function failJobFileWrites(t, workspace, id) {
  const jobFile = resolveJobFile(workspace, id);
  const renameSync = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === jobFile) {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return renameSync(from, to);
  });
}

function failLogWrites(t) {
  t.mock.method(fs, "appendFileSync", () => {
    throw Object.assign(new Error("log full"), { code: "ENOSPC" });
  });
}

function captureStderr(t) {
  const lines = [];
  t.mock.method(process.stderr, "write", (text) => {
    lines.push(text);
    return true;
  });
  return lines;
}

const execution = { exitStatus: 0, threadId: "sess-1", payload: { ok: true }, rendered: "done\n", summary: "Done" };

test("runTrackedJob creates and completes a new foreground job", async () => {
  const workspace = makeTempDir();

  await runTrackedJob({ id: "task-new", workspaceRoot: workspace, title: "Copilot Task" }, async () => execution);

  const job = findJob(workspace, "task-new");
  assert.equal(job.status, "completed");
  assert.equal(job.threadId, "sess-1");
  assert.equal(job.pid, null);
  assert.equal(readJobFile(resolveJobFile(workspace, "task-new")).rendered, "done\n");
});

test("runTrackedJob never runs a job that was cancelled before it started", async () => {
  const workspace = makeTempDir();
  upsertJob(workspace, { id: "task-cancelled", status: "cancelled", phase: "cancelled" });
  let ran = false;

  await assert.rejects(
    runTrackedJob({ id: "task-cancelled", workspaceRoot: workspace, status: "queued" }, async () => {
      ran = true;
      return execution;
    }),
    /Job task-cancelled was cancelled or removed before it started, so it did not run\./
  );

  assert.equal(ran, false);
  assert.equal(findJob(workspace, "task-cancelled").status, "cancelled");
});

test("runTrackedJob never revives a stored job whose record is gone", async () => {
  const workspace = makeTempDir();
  let ran = false;

  await assert.rejects(
    runTrackedJob({ id: "task-gone", workspaceRoot: workspace, status: "queued" }, async () => {
      ran = true;
      return execution;
    }),
    /cancelled or removed before it started/
  );

  assert.equal(ran, false);
  assert.equal(findJob(workspace, "task-gone"), undefined);
  assert.equal(fs.existsSync(resolveJobFile(workspace, "task-gone")), false);
});

test("a cancel during the run is not overwritten by the final write or by progress", async () => {
  const workspace = makeTempDir();
  const progress = createJobProgressUpdater(workspace, "task-race");

  await runTrackedJob({ id: "task-race", workspaceRoot: workspace }, async () => {
    cancelJob(workspace, "task-race");
    progress({ phase: "editing", threadId: "sess-2" });
    return execution;
  });

  const job = findJob(workspace, "task-race");
  assert.equal(job.status, "cancelled");
  assert.equal(job.phase, "cancelled");
  assert.equal(readJobFile(resolveJobFile(workspace, "task-race")).status, "running");
});

test("a cancel during a failing run is not overwritten by the failed write", async () => {
  const workspace = makeTempDir();

  await assert.rejects(
    runTrackedJob({ id: "task-fail", workspaceRoot: workspace }, async () => {
      cancelJob(workspace, "task-fail");
      throw new Error("copilot exited");
    }),
    /copilot exited/
  );

  assert.equal(findJob(workspace, "task-fail").status, "cancelled");
});

test("a progress write that fails keeps the job file, and the run still completes", async (t) => {
  const workspace = makeTempDir();
  const progress = createJobProgressUpdater(workspace, "task-full");

  await runTrackedJob({ id: "task-full", workspaceRoot: workspace }, async () => {
    const writeFileSync = fs.writeFileSync;
    const failingWrite = t.mock.method(fs, "writeFileSync", (filePath, ...rest) => {
      if (String(filePath).endsWith(".tmp")) {
        writeFileSync(filePath, "{ half", "utf8");
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      }
      return writeFileSync(filePath, ...rest);
    });
    progress({ phase: "editing" });
    failingWrite.mock.restore();
    assert.equal(readJobFile(resolveJobFile(workspace, "task-full")).status, "running");
    return execution;
  });

  const job = findJob(workspace, "task-full");
  assert.equal(job.status, "completed");
  assert.equal(job.pid, null);
  assert.equal(readJobFile(resolveJobFile(workspace, "task-full")).rendered, "done\n");
});

test("a progress value whose write failed is written by the next event", async (t) => {
  const workspace = makeTempDir();
  const progress = createJobProgressUpdater(workspace, "task-retry");

  await runTrackedJob({ id: "task-retry", workspaceRoot: workspace }, async () => {
    const failingRename = t.mock.method(fs, "renameSync", () => {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    });
    progress({ phase: "editing" });
    failingRename.mock.restore();
    assert.equal(findJob(workspace, "task-retry").phase, "starting");

    progress({ phase: "editing" });
    assert.equal(findJob(workspace, "task-retry").phase, "editing");
    return execution;
  });
});

test("a failed final status write still returns the finished run and logs the error", async (t) => {
  const workspace = makeTempDir();
  const logFile = createJobLogFile(workspace, "task-final", "Copilot Task");

  const result = await runTrackedJob({ id: "task-final", workspaceRoot: workspace }, async () => {
    t.mock.method(fs, "renameSync", () => {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    });
    return execution;
  }, { logFile });
  t.mock.restoreAll();

  assert.equal(result, execution);
  const log = fs.readFileSync(logFile, "utf8");
  assert.match(log, /Could not save the final job status: disk full/);
  assert.match(log, /Final output\ndone/);
});

test("a finished run returns its result even when the state and the log cannot be written", async (t) => {
  const workspace = makeTempDir();
  const logFile = createJobLogFile(workspace, "task-full-disk", "Copilot Task");

  const result = await runTrackedJob({ id: "task-full-disk", workspaceRoot: workspace }, async () => {
    for (const method of ["renameSync", "appendFileSync"]) {
      t.mock.method(fs, method, () => {
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      });
    }
    return execution;
  }, { logFile });
  t.mock.restoreAll();

  assert.equal(result, execution);
});

test("the runner's error is kept when its failed status cannot be saved", async (t) => {
  const workspace = makeTempDir();

  await assert.rejects(
    runTrackedJob({ id: "task-double-fail", workspaceRoot: workspace }, async () => {
      t.mock.method(fs, "renameSync", () => {
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      });
      throw new Error("copilot exited with code 1");
    }),
    /copilot exited with code 1/
  );
  t.mock.restoreAll();
});

test("a broken job file does not stop the final status write", async () => {
  const workspace = makeTempDir();

  await runTrackedJob({ id: "task-broken", workspaceRoot: workspace }, async () => {
    fs.writeFileSync(resolveJobFile(workspace, "task-broken"), "", "utf8");
    return execution;
  });

  assert.equal(findJob(workspace, "task-broken").status, "completed");
  assert.equal(readJobFile(resolveJobFile(workspace, "task-broken")).rendered, "done\n");
});

test("runTrackedJob checks the session in the stored record, not only the caller's copy", async () => {
  const workspace = makeTempDir();
  upsertJob(workspace, { id: "task-queued", status: "queued", sessionId: "ended-later" });
  updateState(workspace, (state) => {
    state.closedSessions = [{ id: "ended-later", closedAt: new Date().toISOString() }];
  });
  let ran = false;

  await assert.rejects(
    runTrackedJob({ id: "task-queued", workspaceRoot: workspace, status: "queued" }, async () => {
      ran = true;
      return execution;
    }),
    /Claude session ended-later has ended/
  );

  assert.equal(ran, false);
  assert.equal(findJob(workspace, "task-queued").status, "queued");
});

test("runTrackedJob refuses a new job for a Claude session that has ended", async () => {
  const workspace = makeTempDir();
  updateState(workspace, (state) => {
    state.closedSessions = [{ id: "ended", closedAt: new Date().toISOString() }];
  });

  await assert.rejects(
    runTrackedJob({ id: "task-ended", workspaceRoot: workspace, sessionId: "ended" }, async () => execution),
    /Claude session ended has ended/
  );
  assert.equal(findJob(workspace, "task-ended"), undefined);
});

for (const [exitStatus, status] of [[0, "completed"], [1, "failed"]]) {
  test(`a run with exit status ${exitStatus} is saved as ${status} when its job file cannot be written`, async (t) => {
    const workspace = makeTempDir();
    const id = `task-no-file-${exitStatus}`;
    const logFile = createJobLogFile(workspace, id, "Copilot Task");
    const finished = { ...execution, exitStatus };

    const result = await runTrackedJob({ id, workspaceRoot: workspace }, async () => {
      saveCopilotPid(workspace, id);
      failJobFileWrites(t, workspace, id);
      return finished;
    }, { logFile });
    t.mock.restoreAll();

    assert.equal(result, finished);
    const job = findJob(workspace, id);
    assert.equal(job.status, status);
    assert.equal(job.pid, null);
    assert.equal(job.copilotPid, null);
    assert.equal(
      job.errorMessage,
      `The result could not be saved in the job file (disk full). If the job log has it, it is only there: ${logFile}`
    );
    assert.match(fs.readFileSync(logFile, "utf8"), /Final output\ndone/);
    const shown = renderStoredJobResult(job, readJobFile(resolveJobFile(workspace, id)));
    assert.ok(shown.includes(job.errorMessage), shown);
  });
}

test("the error message does not claim that the log has the result", async (t) => {
  const workspace = makeTempDir();
  const logFile = createJobLogFile(workspace, "task-no-log", "Copilot Task");

  const result = await runTrackedJob({ id: "task-no-log", workspaceRoot: workspace }, async () => {
    failJobFileWrites(t, workspace, "task-no-log");
    failLogWrites(t);
    return execution;
  }, { logFile });
  t.mock.restoreAll();

  assert.equal(result, execution);
  const job = findJob(workspace, "task-no-log");
  assert.equal(job.status, "completed");
  assert.equal(job.pid, null);
  assert.equal(
    job.errorMessage,
    `The result could not be saved in the job file (disk full). If the job log has it, it is only there: ${logFile}`
  );
});

test("the error message does not name a log when the job has none", async (t) => {
  const workspace = makeTempDir();

  await runTrackedJob({ id: "task-without-log", workspaceRoot: workspace }, async () => {
    failJobFileWrites(t, workspace, "task-without-log");
    return execution;
  });
  t.mock.restoreAll();

  const job = findJob(workspace, "task-without-log");
  assert.equal(job.status, "completed");
  assert.equal(job.errorMessage, "The result could not be saved in the job file (disk full).");
});

for (const throws of [false, true]) {
  test(`a log write that fills the disk does not stop the final status of a run that ${throws ? "throws" : "returns"}`, async (t) => {
    const workspace = makeTempDir();
    const id = `task-log-fills-${throws}`;
    const logFile = createJobLogFile(workspace, id, "Copilot Task");

    const run = runTrackedJob({ id, workspaceRoot: workspace }, async () => {
      saveCopilotPid(workspace, id);
      const jobFile = resolveJobFile(workspace, id);
      const renameSync = fs.renameSync;
      let diskFull = false;
      t.mock.method(fs, "renameSync", (from, to) => {
        if (diskFull || to === jobFile) {
          throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
        }
        return renameSync(from, to);
      });
      t.mock.method(fs, "appendFileSync", () => {
        diskFull = true;
        throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
      });
      if (throws) {
        throw new Error("copilot exited with code 1");
      }
      return execution;
    }, { logFile });
    if (throws) {
      await assert.rejects(run, /copilot exited with code 1/);
    } else {
      assert.equal(await run, execution);
    }
    t.mock.restoreAll();

    const job = findJob(workspace, id);
    assert.equal(job.status, throws ? "failed" : "completed");
    assert.equal(job.pid, null);
    assert.equal(job.copilotPid, null);
    assert.equal(
      job.errorMessage,
      throws
        ? "copilot exited with code 1"
        : `The result could not be saved in the job file (disk full). If the job log has it, it is only there: ${logFile}`
    );
  });
}

for (const logWorks of [true, false]) {
  test(`a run that throws is saved as failed without its job file, ${logWorks ? "and the log says why" : "also without a log"}`, async (t) => {
    const workspace = makeTempDir();
    const id = `task-throw-${logWorks}`;
    const logFile = createJobLogFile(workspace, id, "Copilot Task");

    await assert.rejects(
      runTrackedJob({ id, workspaceRoot: workspace }, async () => {
        saveCopilotPid(workspace, id);
        failJobFileWrites(t, workspace, id);
        if (!logWorks) {
          failLogWrites(t);
        }
        throw new Error("copilot exited with code 1");
      }, { logFile }),
      /copilot exited with code 1/
    );
    t.mock.restoreAll();

    const job = findJob(workspace, id);
    assert.equal(job.status, "failed");
    assert.equal(job.errorMessage, "copilot exited with code 1");
    assert.equal(job.pid, null);
    assert.equal(job.copilotPid, null);
    assert.equal(/Could not write the job file: disk full/.test(fs.readFileSync(logFile, "utf8")), logWorks);
  });
}

for (const [name, text] of [["empty", ""], ["without its fields", "{}"]]) {
  test(`a job file that is ${name} does not lose the pid of a Copilot that still runs`, async () => {
    const workspace = makeTempDir();
    const id = `task-still-running-${text.length}`;

    await assert.rejects(
      runTrackedJob({ id, workspaceRoot: workspace }, async () => {
        saveCopilotPid(workspace, id);
        fs.writeFileSync(resolveJobFile(workspace, id), text, "utf8");
        throw Object.assign(new Error("copilot did not stop"), { copilotStillRunning: true });
      }),
      /copilot did not stop/
    );

    const stored = readJobFile(resolveJobFile(workspace, id));
    assert.equal(stored.id, id);
    for (const record of [findJob(workspace, id), stored]) {
      assert.equal(record.status, "failed");
      assert.equal(record.pid, null);
      assert.equal(record.copilotPid, 4242);
      assert.deepEqual(record.copilotPidMark, { savedAt: 1 });
    }
  });
}

for (const damaged of [false, true]) {
  test(`a Copilot that still runs keeps its pid when its ${damaged ? "damaged " : ""}job file cannot be written`, async (t) => {
    const workspace = makeTempDir();
    const id = `task-still-running-no-file-${damaged}`;

    await assert.rejects(
      runTrackedJob({ id, workspaceRoot: workspace }, async () => {
        saveCopilotPid(workspace, id);
        if (damaged) {
          fs.writeFileSync(resolveJobFile(workspace, id), "", "utf8");
        }
        failJobFileWrites(t, workspace, id);
        throw Object.assign(new Error("copilot did not stop"), { copilotStillRunning: true });
      }),
      /copilot did not stop/
    );
    t.mock.restoreAll();

    const job = findJob(workspace, id);
    assert.equal(job.status, "failed");
    assert.equal(job.errorMessage, "copilot did not stop");
    assert.equal(job.pid, null);
    assert.equal(job.copilotPid, 4242);
    assert.deepEqual(job.copilotPidMark, { savedAt: 1 });
  });
}

for (const [jobClass, start] of [["task", "Task failed: "], ["review", "Review failed: "]]) {
  test(`the summary of a ${jobClass} that ends with an error says that it failed, and why`, async () => {
    const workspace = makeTempDir();
    const id = `${jobClass}-thrown-error`;
    const errorMessage = "copilot exited with code 1\nRun it again.";

    await assert.rejects(
      runTrackedJob({ id, jobClass, workspaceRoot: workspace, summary: "the request" }, async () => {
        throw new Error(errorMessage);
      }),
      { message: errorMessage }
    );

    for (const record of [findJob(workspace, id), readJobFile(resolveJobFile(workspace, id))]) {
      assert.deepEqual([record.status, record.errorMessage], ["failed", errorMessage]);
      assert.equal(record.summary, `${start}copilot exited with code 1`);
      assert.equal("runSummary" in record, false);
    }
  });
}

test("the status names a Copilot that still runs when neither the job file nor the log can be written", async (t) => {
  const workspace = makeTempDir();
  const id = "task-still-running-answer";
  const logFile = createJobLogFile(workspace, id, "Copilot Task");
  const stopError = "Copilot (process 4242) could not be stopped: the stop failed";
  const finished = { ...execution, exitStatus: 1, copilotStillRunning: true, errorMessage: stopError };

  const result = await runTrackedJob({ id, workspaceRoot: workspace }, async () => {
    saveCopilotPid(workspace, id);
    failJobFileWrites(t, workspace, id);
    failLogWrites(t);
    return finished;
  }, { logFile });
  t.mock.restoreAll();

  assert.equal(result, finished);
  const job = findJob(workspace, id);
  assert.deepEqual([job.status, job.pid, job.copilotPid, job.copilotPidMark], ["failed", null, 4242, { savedAt: 1 }]);
  assert.ok(job.errorMessage.startsWith(`${stopError}\nThe result could not be saved in the job file (disk full).`), job.errorMessage);
  assert.ok(renderJobStatusReport(job).includes(`Summary: ${stopError}`));
});

test("a run goes on and saves its progress when its log cannot be written", async (t) => {
  const workspace = makeTempDir();
  const logFile = createJobLogFile(workspace, "task-no-progress-log", "Copilot Task");
  const report = createProgressReporter({
    logFile,
    onEvent: createJobProgressUpdater(workspace, "task-no-progress-log")
  });
  let during;

  const result = await runTrackedJob({ id: "task-no-progress-log", workspaceRoot: workspace }, async () => {
    failLogWrites(t);
    report({ message: "Editing.", phase: "editing", threadId: "sess-progress" });
    during = findJob(workspace, "task-no-progress-log");
    return execution;
  }, { logFile });
  t.mock.restoreAll();

  assert.equal(during.phase, "editing");
  assert.equal(during.threadId, "sess-progress");
  assert.equal(result, execution);
  assert.equal(findJob(workspace, "task-no-progress-log").status, "completed");
});

test("only the first log error is shown, and each event is still shown and passed on", (t) => {
  const logFile = createJobLogFile(makeTempDir(), "task-log-errors");
  const events = [];
  const report = createProgressReporter({ stderr: true, logFile, onEvent: (event) => events.push(event.message) });
  const errors = ["disk full", "file is busy", "file is busy"];
  const stderr = captureStderr(t);
  t.mock.method(fs, "appendFileSync", () => {
    throw new Error(errors.shift());
  });

  for (const message of ["one", "two", "three"]) {
    report(message);
  }
  t.mock.restoreAll();

  assert.deepEqual(stderr, [
    "[copilot] one\n",
    "[copilot] Could not write the job log, so it is incomplete: disk full\n",
    "[copilot] two\n",
    "[copilot] three\n"
  ]);
  assert.deepEqual(events, ["one", "two", "three"]);
  assert.deepEqual(errors, []);
});

test("a failed log line does not lose the log block of the same event", (t) => {
  const logFile = createJobLogFile(makeTempDir(), "task-line-fails");
  const report = createProgressReporter({ stderr: true, logFile });
  const stderr = captureStderr(t);
  t.mock.method(fs, "appendFileSync", () => {
    throw new Error("disk full");
  }, { times: 1 });

  report({ message: "Answer.", logTitle: "Assistant message", logBody: "the answer" });
  t.mock.restoreAll();

  const log = fs.readFileSync(logFile, "utf8");
  assert.match(log, /Assistant message\nthe answer\n/);
  assert.doesNotMatch(log, /Answer\./);
  assert.deepEqual(stderr, [
    "[copilot] Answer.\n",
    "[copilot] Could not write the job log, so it is incomplete: disk full\n"
  ]);
});

test("the error of an event with only a log block is shown", (t) => {
  const logFile = createJobLogFile(makeTempDir(), "task-block-fails");
  const report = createProgressReporter({ stderr: true, logFile });
  const stderr = captureStderr(t);
  failLogWrites(t);

  report({ logTitle: "Assistant message", logBody: "the answer" });
  t.mock.restoreAll();

  assert.deepEqual(stderr, ["[copilot] Could not write the job log, so it is incomplete: log full\n"]);
});

test("the log gets the next line when it can be written again", (t) => {
  const logFile = createJobLogFile(makeTempDir(), "task-log-back");
  const report = createProgressReporter({ logFile });

  failLogWrites(t);
  report("lost line");
  t.mock.restoreAll();
  report("next line");

  const log = fs.readFileSync(logFile, "utf8");
  assert.doesNotMatch(log, /lost line/);
  assert.match(log, /next line/);
});

test("a reporter without stderr prints nothing when the log cannot be written", (t) => {
  const logFile = createJobLogFile(makeTempDir(), "task-quiet");
  const report = createProgressReporter({ logFile });
  const stderr = captureStderr(t);
  failLogWrites(t);

  report({ message: "Answer.", logTitle: "Assistant message", logBody: "the answer" });
  t.mock.restoreAll();

  assert.deepEqual(stderr, []);
});
