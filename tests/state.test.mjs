// Changed from upstream codex-plugin-cc (Apache-2.0): renamed for the copilot plugin; the fallback
// state root is in the home folder; adds tests for the state lock, pruning, closed sessions,
// the name of the state folder and the files that a removed job leaves.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

import { deadPid, makeTempDir } from "./helpers.mjs";
import { resolveCancelableJob } from "../plugins/copilot/scripts/lib/job-control.mjs";
import { markSelf } from "../plugins/copilot/scripts/lib/process.mjs";
import {
  ensurePluginDataDir,
  listJobs,
  loadState,
  resolveJobFile,
  resolveJobPatchDir,
  resolveJobLogFile,
  resolvePluginDataDir,
  resolveStateDir,
  resolveStateFile,
  updateState,
  upsertJob
} from "../plugins/copilot/scripts/lib/state.mjs";

const STATE_MODULE_URL = new URL("../plugins/copilot/scripts/lib/state.mjs", import.meta.url).href;

// Tests that write state never touch the real fallback folder in the home folder.
process.env.CLAUDE_PLUGIN_DATA = makeTempDir();

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function writeLock(lockFile, owner) {
  fs.mkdirSync(path.dirname(lockFile), { recursive: true });
  fs.writeFileSync(lockFile, JSON.stringify(owner), "utf8");
}

function addJobWithFiles(workspace, job) {
  const logFile = resolveJobLogFile(workspace, job.id);
  fs.writeFileSync(logFile, `log ${job.id}\n`, "utf8");
  fs.writeFileSync(resolveJobFile(workspace, job.id), JSON.stringify({ id: job.id }), "utf8");
  return { ...job, logFile };
}

test("resolveStateDir falls back to a per-workspace folder under the home folder", () => {
  const workspace = makeTempDir();
  const previousPluginDataDir = process.env.CLAUDE_PLUGIN_DATA;
  delete process.env.CLAUDE_PLUGIN_DATA;

  try {
    const stateDir = resolveStateDir(workspace);
    const fallbackRoot = path.join(os.homedir(), ".copilot-companion", "state");

    assert.equal(path.dirname(stateDir), fallbackRoot);
    assert.match(path.basename(stateDir), /.+-[a-f0-9]{16}$/);
  } finally {
    process.env.CLAUDE_PLUGIN_DATA = previousPluginDataDir;
  }
});

test("the fallback folder is made owner-only, also when it already exists", { skip: process.platform === "win32" }, () => {
  const home = makeTempDir();
  const fallbackDir = path.join(home, ".copilot-companion");
  fs.mkdirSync(fallbackDir, { mode: 0o777 });
  fs.chmodSync(fallbackDir, 0o775);
  const previous = { home: process.env.HOME, pluginData: process.env.CLAUDE_PLUGIN_DATA, umask: process.umask(0o002) };
  process.env.HOME = home;
  delete process.env.CLAUDE_PLUGIN_DATA;

  try {
    updateState(makeTempDir(), (state) => {
      state.config.stopReviewGate = true;
    });

    assert.equal(fs.statSync(fallbackDir).mode & 0o777, 0o700);
  } finally {
    process.umask(previous.umask);
    process.env.HOME = previous.home;
    process.env.CLAUDE_PLUGIN_DATA = previous.pluginData;
  }
});

test("the fallback folder is made owner-only also when the companion's export names it", { skip: process.platform === "win32" }, () => {
  const home = makeTempDir();
  const fallbackDir = path.join(home, ".copilot-companion");
  fs.mkdirSync(fallbackDir, { mode: 0o777 });
  fs.chmodSync(fallbackDir, 0o755);
  const previousHome = process.env.HOME;
  process.env.HOME = home;

  try {
    assert.equal(ensurePluginDataDir({ COPILOT_COMPANION_PLUGIN_DATA: fallbackDir }), fallbackDir);
    assert.equal(fs.statSync(fallbackDir).mode & 0o777, 0o700);
  } finally {
    process.env.HOME = previousHome;
  }
});

test("ensurePluginDataDir leaves the fallback folder alone when only the companion's export is set", { skip: process.platform === "win32" }, () => {
  const home = makeTempDir();
  const dataDir = path.join(makeTempDir(), "data");
  const previousHome = process.env.HOME;
  process.env.HOME = home;

  try {
    assert.equal(ensurePluginDataDir({ COPILOT_COMPANION_PLUGIN_DATA: dataDir }), dataDir);
    assert.equal(fs.existsSync(dataDir), true);
    assert.equal(fs.existsSync(path.join(home, ".copilot-companion")), false);
  } finally {
    process.env.HOME = previousHome;
  }
});

test("the companion's own data folder export wins over a CLAUDE_PLUGIN_DATA that another plugin exported", () => {
  assert.equal(resolvePluginDataDir({ CLAUDE_PLUGIN_DATA: "codex", COPILOT_COMPANION_PLUGIN_DATA: "copilot" }), "copilot");
  assert.equal(resolvePluginDataDir({ CLAUDE_PLUGIN_DATA: "copilot" }), "copilot");
});

test("resolveStateDir uses CLAUDE_PLUGIN_DATA when it is provided", () => {
  const workspace = makeTempDir();
  const pluginDataDir = makeTempDir();
  const previousPluginDataDir = process.env.CLAUDE_PLUGIN_DATA;
  process.env.CLAUDE_PLUGIN_DATA = pluginDataDir;

  try {
    const stateDir = resolveStateDir(workspace);

    assert.equal(stateDir.startsWith(path.join(pluginDataDir, "state")), true);
    assert.match(path.basename(stateDir), /.+-[a-f0-9]{16}$/);
    assert.match(stateDir, new RegExp(`^${escapeRegExp(path.join(pluginDataDir, "state"))}`));
  } finally {
    process.env.CLAUDE_PLUGIN_DATA = previousPluginDataDir;
  }
});

function stateDirNamed(workspace, name) {
  const hash = createHash("sha256").update(fs.realpathSync.native(workspace)).digest("hex").slice(0, 16);
  return path.join(process.env.CLAUDE_PLUGIN_DATA, "state", `${name}-${hash}`);
}

function stateDirsOf(workspace) {
  const suffix = path.basename(stateDirNamed(workspace, ""));
  return fs.readdirSync(path.join(process.env.CLAUDE_PLUGIN_DATA, "state")).filter((name) => name.endsWith(suffix));
}

// As an older version left it.
function writeStateDir(stateDir, jobId) {
  fs.mkdirSync(path.join(stateDir, "jobs"), { recursive: true });
  fs.writeFileSync(path.join(stateDir, "state.json"), JSON.stringify({ version: 1, jobs: [{ id: jobId, status: "completed" }] }), "utf8");
}

function makeLinkedWorkspace() {
  const base = makeTempDir();
  const real = path.join(base, "real");
  const link = path.join(base, "link");
  fs.mkdirSync(real);
  fs.symlinkSync(real, link, "junction");
  return { real, link };
}

function jobIds(workspace) {
  return listJobs(workspace).map((job) => job.id).sort();
}

test("a folder and a link to it have one state folder and one job list", () => {
  const { real, link } = makeLinkedWorkspace();

  upsertJob(link, { id: "job-link", status: "completed" });
  upsertJob(real, { id: "job-real", status: "completed" });

  assert.equal(resolveStateDir(link), stateDirNamed(real, "real"));
  assert.equal(resolveStateDir(real), resolveStateDir(link));
  assert.deepEqual(jobIds(real), ["job-link", "job-real"]);
  assert.deepEqual(jobIds(link), ["job-link", "job-real"]);
});

test("a folder with a name of 250 characters can save a job", () => {
  const workspace = path.join(makeTempDir(), "n".repeat(250));
  fs.mkdirSync(path.toNamespacedPath(workspace));

  upsertJob(workspace, { id: "job-long", status: "completed" });

  assert.deepEqual(jobIds(workspace), ["job-long"]);
  assert.match(path.basename(resolveStateDir(workspace)), /^n{64}-[a-f0-9]{16}$/);
});

test("the state folder that an older version named after a link stays in use", () => {
  const { real, link } = makeLinkedWorkspace();
  const oldDir = stateDirNamed(real, "link");
  writeStateDir(oldDir, "job-old");

  assert.deepEqual(jobIds(real), ["job-old"]);
  upsertJob(real, { id: "job-new", status: "completed" });

  assert.deepEqual(jobIds(link), ["job-new", "job-old"]);
  assert.equal(resolveStateDir(real), oldDir);
  assert.deepEqual(stateDirsOf(real), [path.basename(oldDir)]);
});

test("the state folder of the real name wins over an older one, which is not changed", () => {
  const { real, link } = makeLinkedWorkspace();
  const oldDir = stateDirNamed(real, "link");
  writeStateDir(oldDir, "job-old");
  writeStateDir(stateDirNamed(real, "real"), "job-real");
  const before = fs.readFileSync(path.join(oldDir, "state.json"), "utf8");

  upsertJob(link, { id: "job-new", status: "completed" });

  assert.deepEqual(jobIds(link), ["job-new", "job-real"]);
  assert.equal(fs.readFileSync(path.join(oldDir, "state.json"), "utf8"), before);
  assert.deepEqual(fs.readdirSync(oldDir).sort(), ["jobs", "state.json"]);
});

test("the state folder of the real name wins over an older one with jobs, also when it is empty", () => {
  const closedOnly = { version: 1, jobs: [], closedSessions: [{ id: "closed", closedAt: new Date().toISOString() }] };
  // The first lookup makes the choice and the second one gets it, so each case has its own workspace.
  for (const [state, first, second] of [
    [null, "real", "link"],
    [null, "link", "real"],
    [closedOnly, "real", "link"],
    [closedOnly, "link", "real"]
  ]) {
    const workspaces = makeLinkedWorkspace();
    writeStateDir(stateDirNamed(workspaces.real, "link"), "job-old");
    const realDir = stateDirNamed(workspaces.real, "real");
    fs.mkdirSync(realDir);
    if (state) {
      fs.writeFileSync(path.join(realDir, "state.json"), JSON.stringify(state), "utf8");
    }

    for (const name of [first, second]) {
      const label = `${state ? "closed session only" : "bare folder"}, ${first} first, lookup by ${name}`;
      assert.equal(resolveStateDir(workspaces[name]), realDir, label);
      assert.deepEqual(jobIds(workspaces[name]), [], label);
    }
  }
});

test("of two older state folders, the one with the whole real name is used", () => {
  const name = "n".repeat(100);
  const workspace = path.join(makeTempDir(), name);
  fs.mkdirSync(path.toNamespacedPath(workspace));
  writeStateDir(stateDirNamed(workspace, "a-link"), "job-link");
  writeStateDir(stateDirNamed(workspace, name), "job-whole");

  assert.deepEqual(jobIds(workspace), ["job-whole"]);
});

test("of two older state folders, the one with the whole real name in other letter case is used", () => {
  const name = "n".repeat(100);
  const workspace = path.join(makeTempDir(), name);
  fs.mkdirSync(path.toNamespacedPath(workspace));
  writeStateDir(stateDirNamed(workspace, "0-link"), "job-link");
  const wholeDir = stateDirNamed(workspace, name.toUpperCase());
  writeStateDir(wholeDir, "job-whole");

  assert.equal(resolveStateDir(workspace), wholeDir);
  assert.deepEqual(jobIds(workspace), ["job-whole"]);
});

test(
  "of two older state folders whose names differ only in letter case, the one with the exact real name is used",
  { skip: process.platform !== "linux" && "only Linux keeps two folders whose names differ only in letter case" },
  () => {
    const name = "n".repeat(100);
    const workspace = path.join(makeTempDir(), name);
    fs.mkdirSync(workspace);
    writeStateDir(stateDirNamed(workspace, name.toUpperCase()), "job-capitals");
    writeStateDir(stateDirNamed(workspace, name), "job-exact");

    assert.deepEqual(jobIds(workspace), ["job-exact"]);
  }
);

test("of two older state folders with link names, the first by name is used", (t) => {
  const workspace = makeTempDir();
  writeStateDir(stateDirNamed(workspace, "a-link"), "job-a");
  writeStateDir(stateDirNamed(workspace, "b-link"), "job-b");
  // Windows lists by name already; other systems give any order.
  const original = fs.readdirSync;
  t.mock.method(fs, "readdirSync", (...args) => original(...args).reverse());

  assert.deepEqual(jobIds(workspace), ["job-a"]);
});

test("an update stays in the older state folder when the new one appears while it holds the lock", () => {
  const { real } = makeLinkedWorkspace();
  const oldDir = stateDirNamed(real, "link");
  const newDir = stateDirNamed(real, "real");
  writeStateDir(oldDir, "job-old");

  updateState(real, (state) => {
    writeStateDir(newDir, "job-other");
    state.jobs.push({ id: "job-new", status: "completed" });
  });

  const saved = JSON.parse(fs.readFileSync(path.join(oldDir, "state.json"), "utf8"));
  assert.deepEqual(saved.jobs.map((job) => job.id).sort(), ["job-new", "job-old"]);
  assert.deepEqual(fs.readdirSync(oldDir).sort(), ["jobs", "state.json"]);
  assert.match(fs.readFileSync(path.join(newDir, "state.json"), "utf8"), /job-other/);
});

test("the new state folder wins when it appears just before the list is read", (t) => {
  const name = "n".repeat(100);
  const workspace = path.join(makeTempDir(), name);
  fs.mkdirSync(path.toNamespacedPath(workspace));
  const newDir = stateDirNamed(workspace, "n".repeat(64));
  writeStateDir(stateDirNamed(workspace, name), "job-old");
  const original = fs.readdirSync;
  t.mock.method(fs, "readdirSync", (folder, ...rest) => {
    if (folder === path.dirname(newDir)) {
      writeStateDir(newDir, "job-new");
    }
    return original(folder, ...rest);
  });

  assert.equal(resolveStateDir(workspace), newDir);
  assert.deepEqual(jobIds(workspace), ["job-new"]);
});

test("a folder with another hash, and a file or a link that ends in the hash, are not used as the state folder", () => {
  const { real } = makeLinkedWorkspace();
  writeStateDir(stateDirNamed(makeTempDir(), "real"), "job-other");
  fs.writeFileSync(stateDirNamed(real, "a-file"), "", "utf8");
  const target = makeTempDir();
  writeStateDir(target, "job-target");
  fs.symlinkSync(target, stateDirNamed(real, "b-link"), "junction");

  assert.equal(resolveStateDir(real), stateDirNamed(real, "real"));
  assert.deepEqual(jobIds(real), []);
});

test("an error of the list of state folders comes out, and no folder is made", (t) => {
  const workspace = makeTempDir();
  const stateRoot = path.dirname(stateDirNamed(workspace, ""));
  fs.mkdirSync(stateRoot, { recursive: true });
  const original = fs.readdirSync;
  const list = t.mock.method(fs, "readdirSync", (folder, ...rest) => {
    if (folder === stateRoot) {
      throw Object.assign(new Error("list failed"), { code: "EACCES" });
    }
    return original(folder, ...rest);
  });

  assert.throws(() => upsertJob(workspace, { id: "job-1", status: "completed" }), { code: "EACCES" });

  list.mock.restore();
  assert.deepEqual(stateDirsOf(workspace), []);
});

test("updateState prunes dropped job artifacts when indexed jobs exceed the cap", () => {
  const workspace = makeTempDir();
  const stateFile = resolveStateFile(workspace);
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });

  const jobs = Array.from({ length: 51 }, (_, index) => {
    const jobId = `job-${index}`;
    const updatedAt = new Date(Date.UTC(2026, 0, 1, 0, index, 0)).toISOString();
    const logFile = resolveJobLogFile(workspace, jobId);
    const jobFile = resolveJobFile(workspace, jobId);
    fs.writeFileSync(logFile, `log ${jobId}\n`, "utf8");
    fs.writeFileSync(jobFile, JSON.stringify({ id: jobId, status: "completed" }, null, 2), "utf8");
    return {
      id: jobId,
      status: "completed",
      logFile,
      updatedAt,
      createdAt: updatedAt
    };
  });

  // A review patch folder left by a killed review goes with its job.
  for (const jobId of ["job-0", "job-50"]) {
    fs.mkdirSync(resolveJobPatchDir(workspace, jobId));
    fs.writeFileSync(path.join(resolveJobPatchDir(workspace, jobId), "staged.patch"), "patch\n", "utf8");
  }

  fs.writeFileSync(
    stateFile,
    `${JSON.stringify(
      {
        version: 1,
        config: { stopReviewGate: false },
        jobs
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  updateState(workspace, (state) => {
    state.jobs = jobs;
  });

  const prunedJobFile = resolveJobFile(workspace, "job-0");
  const retainedJobFile = resolveJobFile(workspace, "job-50");
  const retainedLogFile = resolveJobLogFile(workspace, "job-50");
  const jobsDir = path.dirname(prunedJobFile);

  assert.equal(fs.existsSync(retainedJobFile), true);
  assert.equal(fs.existsSync(retainedLogFile), true);

  const savedState = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  assert.equal(savedState.jobs.length, 50);
  assert.deepEqual(
    savedState.jobs.map((job) => job.id),
    Array.from({ length: 50 }, (_, index) => `job-${50 - index}`)
  );
  assert.deepEqual(
    fs.readdirSync(jobsDir).sort(),
    [
      ...Array.from({ length: 50 }, (_, index) => `job-${index + 1}`).flatMap((jobId) => [`${jobId}.json`, `${jobId}.log`]),
      "job-50.patches"
    ].sort()
  );
});

test("updateState refuses to save over a state file it cannot parse", () => {
  const workspace = makeTempDir();
  const stateFile = resolveStateFile(workspace);
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, "{ not json", "utf8");

  assert.throws(
    () => upsertJob(workspace, { id: "task-new", status: "running" }),
    new RegExp(`Cannot read the job state ${escapeRegExp(stateFile)} .*It was not changed\\. Fix or delete it and retry\\.`)
  );
  assert.equal(fs.readFileSync(stateFile, "utf8"), "{ not json");
});

test("listJobs gives an empty list with no state file, and an error for a file with no JSON object", () => {
  const workspace = makeTempDir();
  const stateFile = resolveStateFile(workspace);
  assert.deepEqual(listJobs(workspace), []);
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });

  for (const [text, reason] of [
    ["{ not json", ".+"],
    ["[]", "not a JSON object"]
  ]) {
    fs.writeFileSync(stateFile, text, "utf8");
    assert.throws(
      () => listJobs(workspace),
      new RegExp(`Cannot read the job state ${escapeRegExp(stateFile)} \\(${reason}\\)\\. It was not changed\\. Fix or delete it and retry\\.`),
      text
    );
  }
});

test("listJobs says not to delete a state file that the system cannot read", () => {
  const workspace = makeTempDir();
  const stateFile = resolveStateFile(workspace);
  // A folder in its place gives a system error on each system.
  fs.mkdirSync(stateFile, { recursive: true });
  let reason;
  try {
    fs.readFileSync(stateFile, "utf8");
  } catch (error) {
    reason = error.message;
  }

  assert.throws(() => listJobs(workspace), {
    message: `Cannot read the job state ${stateFile} (${reason}). It was not changed. Make it readable and retry; do not delete it.`
  });
});

function stateWithPrunableJob(workspace) {
  const oldJob = addJobWithFiles(workspace, {
    id: "task-old",
    status: "completed",
    updatedAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  });
  const newerJobs = Array.from({ length: 50 }, (_, index) =>
    addJobWithFiles(workspace, {
      id: `task-new-${index}`,
      status: "completed",
      updatedAt: new Date(Date.UTC(2026, 1, 1, 0, index)).toISOString()
    })
  );
  return { oldJob, newerJobs };
}

test("a failed state save removes no job files", (t) => {
  const workspace = makeTempDir();
  const { oldJob, newerJobs } = stateWithPrunableJob(workspace);
  const stateFile = resolveStateFile(workspace);
  t.mock.method(fs, "renameSync", () => {
    throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
  });

  assert.throws(
    () =>
      updateState(workspace, (state) => {
        state.jobs = [oldJob, ...newerJobs];
      }),
    /disk full/
  );

  assert.equal(fs.existsSync(stateFile), false);
  assert.equal(fs.existsSync(resolveJobFile(workspace, "task-old")), true);
  assert.equal(fs.existsSync(oldJob.logFile), true);
});

test("jobs added and pruned in the same update lose their files", () => {
  const workspace = makeTempDir();
  const { oldJob, newerJobs } = stateWithPrunableJob(workspace);

  updateState(workspace, (state) => {
    state.jobs = [oldJob, ...newerJobs];
  });

  assert.equal(listJobs(workspace).length, 50);
  assert.equal(fs.existsSync(resolveJobFile(workspace, "task-old")), false);
  assert.equal(fs.existsSync(oldJob.logFile), false);
  assert.equal(fs.existsSync(resolveJobFile(workspace, "task-new-0")), true);
});

test("a job file that cannot be removed after the save does not fail the update", (t) => {
  const workspace = makeTempDir();
  const { oldJob, newerJobs } = stateWithPrunableJob(workspace);
  const patchDir = resolveJobPatchDir(workspace, oldJob.id);
  fs.mkdirSync(patchDir);
  const failingUnlink = t.mock.method(fs, "unlinkSync", () => {
    throw Object.assign(new Error("file in use"), { code: "EBUSY" });
  });

  updateState(workspace, (state) => {
    state.jobs = [oldJob, ...newerJobs];
  });

  assert.ok(failingUnlink.mock.callCount() > 0, "the pruned job's files were never deleted");
  assert.equal(listJobs(workspace).length, 50);
  assert.equal(listJobs(workspace).some((job) => job.id === "task-old"), false);
  // The patch folder is removed even though the job's other files could not be.
  assert.equal(fs.existsSync(patchDir), false);
});

function jobPaths(workspace, id) {
  return [resolveJobFile(workspace, id), resolveJobLogFile(workspace, id), resolveJobPatchDir(workspace, id)];
}

function addJobsWithAllFiles(workspace, ids) {
  updateState(workspace, (state) => {
    state.jobs = ids.map((id) => {
      fs.mkdirSync(resolveJobPatchDir(workspace, id));
      fs.writeFileSync(path.join(resolveJobPatchDir(workspace, id), "staged.patch"), "patch\n", "utf8");
      return addJobWithFiles(workspace, { id, status: "completed" });
    });
  });
}

function removeAllJobs(workspace) {
  return updateState(workspace, (state) => {
    state.jobs = [];
  });
}

// As a stop between the save and the deletes, or a file in use, leaves it.
function writeLeftFiles(workspace, leftFiles, jobs = []) {
  const stateFile = resolveStateFile(workspace);
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({ version: 1, jobs, leftFiles }), "utf8");
}

function existing(paths) {
  return paths.filter((file) => fs.lstatSync(file, { throwIfNoEntry: false }));
}

for (const [index, kind, method] of [[0, "job file", "unlinkSync"], [1, "log", "unlinkSync"], [2, "patch folder", "rmSync"]]) {
  test(`a ${kind} that is in use when its job is removed goes with a later update`, (t) => {
    const workspace = makeTempDir();
    addJobsWithAllFiles(workspace, ["job-old"]);
    const paths = jobPaths(workspace, "job-old");
    const hold = holdFiles(t, method, [paths[index]], Infinity);

    removeAllJobs(workspace);
    assert.deepEqual(existing(paths), [paths[index]]);
    assert.deepEqual(loadState(workspace).leftFiles, ["job-old"]);

    // A file that stays in use does not stop an update.
    setGate(workspace, true);
    assert.equal(loadState(workspace).config.stopReviewGate, true);
    assert.deepEqual(existing(paths), [paths[index]]);
    assert.deepEqual(loadState(workspace).leftFiles, ["job-old"]);

    hold.left = 0;
    setGate(workspace, false);
    assert.deepEqual(existing(paths), []);
    setGate(workspace, false);
    assert.deepEqual(loadState(workspace).leftFiles, []);
  });
}

test("the files of more than 50 removed jobs that were in use all go with a later update", (t) => {
  const workspace = makeTempDir();
  const ids = Array.from({ length: 55 }, (_, index) => `job-${index}`);
  addJobsWithAllFiles(workspace, ids.slice(0, 50));
  const paths = ids.flatMap((id) => jobPaths(workspace, id));
  const holds = ["unlinkSync", "rmSync"].map((method) => holdFiles(t, method, paths, Infinity));

  removeAllJobs(workspace);
  addJobsWithAllFiles(workspace, ids.slice(50));
  removeAllJobs(workspace);
  assert.deepEqual(loadState(workspace).leftFiles, ids);
  assert.deepEqual(existing(paths), paths);

  for (const hold of holds) {
    hold.left = 0;
  }
  setGate(workspace, true);
  assert.deepEqual(existing(paths), []);
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("the files of a listed job and of a job in no list stay when left files are deleted", () => {
  const workspace = makeTempDir();
  for (const id of ["job-left", "job-listed", "job-new"]) {
    addJobWithFiles(workspace, { id });
  }
  writeLeftFiles(workspace, ["job-left", "job-listed"], [{ id: "job-listed", status: "completed" }]);

  setGate(workspace, true);

  assert.deepEqual(
    fs.readdirSync(path.dirname(resolveJobFile(workspace, "job-new"))).sort(),
    ["job-listed.json", "job-listed.log", "job-new.json", "job-new.log"]
  );
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("a link in the place of a left file is removed, and its target stays", () => {
  const workspace = makeTempDir();
  const target = makeTempDir();
  fs.writeFileSync(path.join(target, "keep.txt"), "keep\n", "utf8");
  const links = jobPaths(workspace, "job-link");
  const brokenLinks = jobPaths(workspace, "job-broken-link");
  for (const link of links) {
    fs.symlinkSync(target, link, "junction");
  }
  for (const link of brokenLinks) {
    fs.symlinkSync(path.join(target, "missing"), link, "junction");
  }
  writeLeftFiles(workspace, ["job-link", "job-broken-link"]);

  setGate(workspace, true);

  assert.deepEqual(existing([...links, ...brokenLinks]), []);
  assert.deepEqual(fs.readdirSync(target), ["keep.txt"]);
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("an entry of the left files that is not a plain id deletes nothing and is dropped", () => {
  const workspace = makeTempDir();
  const paths = ["../outside", "", "7", "null", "undefined", "job-a"].flatMap((id) => jobPaths(workspace, id));
  for (const file of paths) {
    fs.writeFileSync(file, "keep\n", "utf8");
  }

  for (const leftFiles of [
    ["../outside", "..\\outside", "jobs/../../outside", path.join(resolveStateDir(workspace), "outside"), "", 7, null, ["job-a"], { id: "job-a" }],
    "job-a",
    { id: "job-a" }
  ]) {
    writeLeftFiles(workspace, leftFiles);
    setGate(workspace, true);

    assert.deepEqual(existing(paths), paths);
    assert.deepEqual(loadState(workspace).leftFiles, []);
  }
});

test("an update that removes a job saves once, and the next one empties the list", (t) => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old"]);
  const stateFile = resolveStateFile(workspace);
  const rename = t.mock.method(fs, "renameSync");
  const saves = () => rename.mock.calls.filter((call) => call.arguments[1] === stateFile).length;

  removeAllJobs(workspace);
  assert.equal(saves(), 1);
  assert.deepEqual(listJobs(workspace), []);
  assert.deepEqual(existing(jobPaths(workspace, "job-old")), []);
  assert.deepEqual(loadState(workspace).leftFiles, ["job-old"]);

  setGate(workspace, true);
  assert.equal(saves(), 2);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("a save that fails deletes no file and keeps the old state, and the next updates delete the files and empty the list", (t) => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old", "job-listed"]);
  const oldPaths = jobPaths(workspace, "job-old");
  const listedPaths = jobPaths(workspace, "job-listed");
  // The old state still names job-listed, so its files must outlive the failed save.
  writeLeftFiles(workspace, ["job-old", "job-listed"], [{ id: "job-listed", status: "completed" }]);
  const stateFile = resolveStateFile(workspace);
  const before = fs.readFileSync(stateFile, "utf8");
  const rename = t.mock.method(fs, "renameSync", () => {
    throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
  });

  assert.throws(() => removeAllJobs(workspace), /disk full/);
  assert.equal(fs.readFileSync(stateFile, "utf8"), before);
  assert.deepEqual(existing(oldPaths), oldPaths);
  assert.deepEqual(existing(listedPaths), listedPaths);

  rename.mock.restore();
  setGate(workspace, true);
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.deepEqual(jobIds(workspace), ["job-listed"]);
  assert.deepEqual(existing(oldPaths), []);
  assert.deepEqual(existing(listedPaths), listedPaths);
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

// The update can have started Copilot, and only the save stores its process number.
test("no file of an old id is deleted before the state is saved", (t) => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old"]);
  const paths = jobPaths(workspace, "job-old");
  writeLeftFiles(workspace, ["job-old"]);
  const watched = [resolveStateFile(workspace), ...paths];
  const changed = [];
  for (const [method, index] of [["renameSync", 1], ["unlinkSync", 0], ["rmSync", 0]]) {
    const original = fs[method];
    t.mock.method(fs, method, (...args) => {
      if (watched.includes(args[index])) {
        changed.push(args[index]);
      }
      return original(...args);
    });
  }

  setGate(workspace, true);

  assert.deepEqual(changed, watched);
  assert.deepEqual(existing(paths), []);
});

test("an update with no deadline looks for the files of old ids before mutate runs", (t) => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old"]);
  const oldPaths = jobPaths(workspace, "job-old");
  const gonePaths = jobPaths(workspace, "job-gone");
  writeLeftFiles(workspace, ["job-old", "job-gone"]);
  const stateFile = resolveStateFile(workspace);
  const steps = [];
  const { lstatSync, renameSync } = fs;
  t.mock.method(fs, "lstatSync", (...args) => {
    if ([...oldPaths, ...gonePaths].includes(args[0])) {
      steps.push(args[0]);
    }
    return lstatSync(...args);
  });
  t.mock.method(fs, "renameSync", (...args) => {
    if (args[1] === stateFile) {
      steps.push("save");
    }
    return renameSync(...args);
  });

  updateState(workspace, () => {
    steps.push("mutate");
  });

  // The first file that is there ends the look at an id.
  assert.deepEqual(steps.slice(0, steps.indexOf("save") + 1), [oldPaths[0], ...gonePaths, "mutate", "save"]);
});

test("an update with a deadline saves once and leaves the files of an old id to the next update", (t) => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old", "job-now"]);
  const oldPaths = jobPaths(workspace, "job-old");
  writeLeftFiles(workspace, ["job-old"], [{ id: "job-now", status: "completed" }]);
  const rename = t.mock.method(fs, "renameSync");
  const touches = ["lstatSync", "unlinkSync", "rmSync"].map((method) => t.mock.method(fs, method));

  updateState(
    workspace,
    (state) => {
      state.jobs = [];
    },
    { deadline: Date.now() + 60000 }
  );
  const touched = touches.flatMap((touch) => touch.mock.calls.map((call) => call.arguments[0]));
  assert.deepEqual(touched.filter((file) => oldPaths.includes(file)), []);
  assert.equal(rename.mock.callCount(), 1);
  assert.deepEqual(existing(oldPaths), oldPaths);
  // The files of a job that this update removes go at once.
  assert.deepEqual(existing(jobPaths(workspace, "job-now")), []);
  assert.deepEqual(loadState(workspace).leftFiles, ["job-old", "job-now"]);

  setGate(workspace, true);
  assert.deepEqual(existing(oldPaths), []);
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("the files of a removed job go with a later update when the process stops right after the save", () => {
  const workspace = makeTempDir();
  addJobsWithAllFiles(workspace, ["job-old"]);
  const script = `
import fs from "node:fs";
const { updateState } = await import(${JSON.stringify(STATE_MODULE_URL)});
const rename = fs.renameSync;
fs.renameSync = (...args) => {
  rename(...args);
  process.exit(7);
};
updateState(process.argv[1], (state) => {
  state.jobs = [];
});
`;
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", script, workspace], { encoding: "utf8" });
  assert.equal(child.status, 7, child.stderr);
  assert.deepEqual(listJobs(workspace), []);
  assert.deepEqual(existing(jobPaths(workspace, "job-old")), jobPaths(workspace, "job-old"));

  setGate(workspace, true);

  assert.deepEqual(existing(jobPaths(workspace, "job-old")), []);
  setGate(workspace, true);
  assert.deepEqual(loadState(workspace).leftFiles, []);
});

test("an older running job, or a finished one whose stop did not finish, survives 55 newer finished jobs and can still be cancelled", () => {
  const workspace = makeTempDir();
  const runningJob = addJobWithFiles(workspace, {
    id: "task-running",
    status: "running",
    pid: process.pid,
    updatedAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  });
  const pendingStop = addJobWithFiles(workspace, {
    id: "task-pending-stop",
    status: "cancelled",
    copilotPid: process.pid,
    updatedAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  });
  const failedStop = addJobWithFiles(workspace, {
    id: "task-failed-stop",
    status: "failed",
    copilotPid: process.pid,
    updatedAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  });
  const finishedJobs = Array.from({ length: 55 }, (_, index) =>
    addJobWithFiles(workspace, {
      id: `task-done-${index}`,
      status: "completed",
      updatedAt: new Date(Date.UTC(2026, 1, 1, 0, index)).toISOString()
    })
  );

  updateState(workspace, (state) => {
    state.jobs = [runningJob, pendingStop, failedStop, ...finishedJobs];
  });

  const jobs = listJobs(workspace);
  assert.equal(jobs.filter((job) => job.status === "completed").length, 50);
  for (const job of [runningJob, pendingStop, failedStop]) {
    assert.ok(jobs.some((entry) => entry.id === job.id), job.id);
    assert.equal(fs.existsSync(resolveJobFile(workspace, job.id)), true, job.id);
    assert.equal(fs.existsSync(job.logFile), true, job.id);
    assert.equal(resolveCancelableJob(workspace, job.id).job.id, job.id);
  }
});

test("processes that add jobs at the same time all keep their records and logs", async () => {
  const workspace = makeTempDir();
  const processCount = 6;
  const jobsPerProcess = 5;
  const script = `
import fs from "node:fs";
const { resolveJobLogFile, upsertJob, writeJobFile } = await import(${JSON.stringify(STATE_MODULE_URL)});
const [workspace, tag] = process.argv.slice(1);
for (let index = 0; index < ${jobsPerProcess}; index += 1) {
  const id = "task-" + tag + "-" + index;
  const logFile = resolveJobLogFile(workspace, id);
  fs.writeFileSync(logFile, "log\\n");
  writeJobFile(workspace, id, { id });
  upsertJob(workspace, { id, status: "running", pid: process.pid, logFile }, { lockTimeoutMs: 20000 });
}`;

  const exits = Array.from({ length: processCount }, (_, index) => {
    const child = spawn(process.execPath, ["--input-type=module", "-e", script, workspace, `p${index}`], {
      env: process.env,
      stdio: ["ignore", "ignore", "pipe"]
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    return new Promise((resolve) => child.once("exit", (code) => resolve({ code, stderr })));
  });
  for (const { code, stderr } of await Promise.all(exits)) {
    assert.equal(code, 0, stderr);
  }

  const jobs = listJobs(workspace);
  assert.equal(jobs.length, processCount * jobsPerProcess);
  for (const job of jobs) {
    assert.equal(fs.existsSync(resolveJobFile(workspace, job.id)), true);
    assert.equal(fs.existsSync(job.logFile), true);
    assert.equal(resolveCancelableJob(workspace, job.id).job.id, job.id);
  }
});

test("updateState reclaims a lock whose owner is dead", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });

  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  });

  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.equal(fs.existsSync(lockFile), false);
});

// The mark of a process that has ended, whatever process has its pid now.
const ENDED_MARK =
  process.platform === "win32" ? { pipe: "copilot-companion-ended" } : { start: "an earlier start", savedAt: Date.now() };

test("a lock and a reclaim level whose owner's pid now belongs to another process are passed", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  // This process has the pid, but it never took these locks.
  writeLock(lockFile, { pid: process.pid, token: "ended-owner", mark: ENDED_MARK });
  writeLock(`${lockFile}.reclaim`, { pid: process.pid, token: TOKEN_1, mark: ENDED_MARK });

  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  });

  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.equal(fs.existsSync(lockFile), false);
});

test("a lock names its owner's mark, and a live owner keeps the lock, also when the lookup fails", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  let owner = null;
  updateState(workspace, () => {
    owner = JSON.parse(fs.readFileSync(lockFile, "utf8"));
  });
  assert.deepEqual(owner.mark, markSelf());
  assert.ok(process.platform === "win32" ? owner.mark.pipe : owner.mark.start, JSON.stringify(owner.mark));
  const assertHeld = (mark) => {
    writeLock(lockFile, { ...owner, mark });
    assert.throws(() => updateState(workspace, () => {}, { lockTimeoutMs: 100 }), /holds the lock; retry when it finishes/);
    assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, owner.token);
  };

  assertHeld(owner.mark);
  // An owner whose pipe or start time could not be read counts by its pid.
  assertHeld({ savedAt: 1 });
  if (process.platform !== "darwin") {
    const lookup = process.platform === "win32" ? "readdirSync" : "readFileSync";
    const original = fs[lookup];
    let failed = 0;
    t.mock.method(fs, lookup, (file, ...rest) => {
      if (/^(\\\\\.\\pipe|\/proc)/.test(String(file))) {
        failed += 1;
        throw new Error("lookup failed");
      }
      return original(file, ...rest);
    });
    assertHeld(ENDED_MARK);
    assert.ok(failed > 0);
    t.mock.restoreAll();
  }
  fs.rmSync(lockFile, { force: true });
});

test("a lock held by a live process stays, however old, and the waiting update changes nothing", async () => {
  const workspace = makeTempDir();
  updateState(workspace, (state) => {
    state.config.stopReviewGate = false;
  });
  const stateFile = resolveStateFile(workspace);
  const before = fs.readFileSync(stateFile, "utf8");
  const holder = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  const lockFile = `${stateFile}.lock`;
  writeLock(lockFile, { pid: holder.pid, token: "live-owner" });
  const longAgo = new Date(Date.now() - 24 * 3600 * 1000);
  fs.utimesSync(lockFile, longAgo, longAgo);

  try {
    assert.throws(
      () =>
        updateState(
          workspace,
          (state) => {
            state.config.stopReviewGate = true;
          },
          { lockTimeoutMs: 300 }
        ),
      new RegExp(`Timed out after 300 ms waiting for the state lock .*Process ${holder.pid} holds the lock`)
    );

    assert.equal(fs.readFileSync(stateFile, "utf8"), before);
    assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "live-owner");
  } finally {
    holder.kill();
    fs.rmSync(lockFile, { force: true });
  }
});

test(
  "an update waits for a reader that holds the state file open, instead of failing to replace it",
  { skip: process.platform !== "win32" && "only Windows refuses to replace an open file" },
  async () => {
    const workspace = makeTempDir();
    updateState(workspace, (state) => {
      state.config.stopReviewGate = false;
    });
    const stateFile = resolveStateFile(workspace);
    const reader = spawn(
      process.execPath,
      ["-e", "const fd = require('fs').openSync(process.argv[1], 'r'); console.log('open'); setTimeout(() => require('fs').closeSync(fd), 300);", stateFile],
      { stdio: ["ignore", "pipe", "ignore"] }
    );
    await new Promise((resolve) => reader.stdout.once("data", resolve));

    updateState(workspace, (state) => {
      state.config.stopReviewGate = true;
    });

    assert.equal(loadState(workspace).config.stopReviewGate, true);
  }
);

test(
  "an update with a deadline stops waiting for a reader at that deadline and changes nothing",
  { skip: process.platform !== "win32" && "only Windows refuses to replace an open file" },
  async () => {
    const workspace = makeTempDir();
    updateState(workspace, (state) => {
      state.config.stopReviewGate = false;
    });
    const stateFile = resolveStateFile(workspace);
    const reader = spawn(
      process.execPath,
      ["-e", "const fd = require('fs').openSync(process.argv[1], 'r'); console.log('open'); setTimeout(() => require('fs').closeSync(fd), 5000);", stateFile],
      { stdio: ["ignore", "pipe", "ignore"] }
    );
    try {
      await new Promise((resolve) => reader.stdout.once("data", resolve));
      const started = Date.now();

      assert.throws(() =>
        updateState(
          workspace,
          (state) => {
            state.config.stopReviewGate = true;
          },
          { deadline: Date.now() + 300 }
        )
      );

      assert.ok(Date.now() - started < 1500, `${Date.now() - started} ms`);
      assert.equal(loadState(workspace).config.stopReviewGate, false);
    } finally {
      reader.kill();
    }
  }
);

test("a lock with no readable owner stays, and the error says how to clear it", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  fs.mkdirSync(path.dirname(lockFile), { recursive: true });
  for (const content of ["", JSON.stringify({ pid: 0, token: "x" }), JSON.stringify({ pid: -1, token: "x" })]) {
    fs.writeFileSync(lockFile, content, "utf8");

    assert.throws(
      () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
      /The lock has no readable owner; if no Copilot companion is running, delete it and retry\./
    );
    assert.equal(fs.existsSync(lockFile), true);
  }
});

test("a lock whose owner cannot be written is removed, so a later update succeeds", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const writeFileSync = fs.writeFileSync;
  const failingWrite = t.mock.method(fs, "writeFileSync", (target, ...rest) => {
    if (typeof target === "number") {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return writeFileSync(target, ...rest);
  });

  assert.throws(() => updateState(workspace, () => {}), /disk full/);
  assert.equal(fs.existsSync(lockFile), false);

  failingWrite.mock.restore();
  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  });
  assert.equal(loadState(workspace).config.stopReviewGate, true);
});

test("a lock file appears only with its owner already in it, and no temp file stays behind", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const openSync = fs.openSync;
  t.mock.method(fs, "openSync", (target, ...rest) => {
    assert.ok(!String(target).endsWith(".lock"), `opened the lock name ${target} directly`);
    return openSync(target, ...rest);
  });
  const linkSync = fs.linkSync;
  const links = t.mock.method(fs, "linkSync", (source, target) => {
    assert.equal(target, lockFile);
    assert.equal(JSON.parse(fs.readFileSync(source, "utf8")).pid, process.pid);
    return linkSync(source, target);
  });

  updateState(workspace, () => {
    assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).pid, process.pid);
  });

  assert.equal(links.mock.callCount(), 1);
  assert.equal(fs.existsSync(lockFile), false);
  assert.deepEqual(fs.readdirSync(path.dirname(lockFile)).filter((name) => name.endsWith(".tmp")), []);
});

test("an owner file that cannot be written is removed, and no lock is made", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const writeFileSync = fs.writeFileSync;
  t.mock.method(fs, "writeFileSync", (target, ...rest) => {
    if (typeof target === "number") {
      throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    }
    return writeFileSync(target, ...rest);
  });

  assert.throws(() => updateState(workspace, () => {}), /disk full/);

  assert.equal(fs.existsSync(lockFile), false);
  assert.deepEqual(fs.readdirSync(path.dirname(lockFile)).filter((name) => name.endsWith(".tmp")), []);
});

test("a reclaim lock appears only with its owner already in it, and no temp file stays behind", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  fs.writeFileSync(`${lockFile}.reclaim.999999.dead-empty.tmp`, "", "utf8");
  const linkSync = fs.linkSync;
  const links = t.mock.method(fs, "linkSync", (source, target) => {
    assert.equal(JSON.parse(fs.readFileSync(source, "utf8")).pid, process.pid, `${target} linked from a file with no owner`);
    return linkSync(source, target);
  });

  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  });

  assert.deepEqual(links.mock.calls.map((call) => path.basename(call.arguments[1])), ["state.json.lock", "state.json.lock.reclaim", "state.json.lock"]);
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.equal(fs.existsSync(`${lockFile}.reclaim`), false);
  assert.deepEqual(fs.readdirSync(path.dirname(lockFile)).filter((name) => name.endsWith(".tmp")), [`state.json.lock.reclaim.999999.dead-empty.tmp`]);
});

test("a lock link that fails for another reason gives its error and leaves no lock or temp file", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  t.mock.method(fs, "linkSync", () => {
    throw Object.assign(new Error("access denied"), { code: "EACCES" });
  });

  assert.throws(() => updateState(workspace, () => {}), /access denied/);

  assert.equal(fs.existsSync(lockFile), false);
  assert.deepEqual(fs.readdirSync(path.dirname(lockFile)).filter((name) => name.endsWith(".tmp")), []);
});

test("a temp lock file left by a killed process does not block a later lock", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  fs.mkdirSync(path.dirname(lockFile), { recursive: true });
  const leftovers = [`${lockFile}.999999.dead-empty.tmp`, `${lockFile}.999999.dead-owner.tmp`];
  fs.writeFileSync(leftovers[0], "", "utf8");
  fs.writeFileSync(leftovers[1], JSON.stringify({ pid: 999999, token: "dead-owner" }), "utf8");

  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  }, { lockTimeoutMs: 200 });

  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.equal(fs.existsSync(lockFile), false);
});

test("a lock holder never removes a lock that holds another token", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;

  updateState(workspace, () => {
    writeLock(lockFile, { pid: process.pid, token: "someone-else" });
  });

  assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "someone-else");
  fs.rmSync(lockFile, { force: true });
});

test("a reclaimer that saw a dead owner does not remove the lock that a live process took since", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const deadOwnerPid = 999999;
  writeLock(lockFile, { pid: deadOwnerPid, token: "dead-owner" });
  let firstReclaimerDone = false;

  assert.throws(
    () =>
      updateState(workspace, () => {}, {
        lockTimeoutMs: 200,
        isPidAliveImpl(pid) {
          if (pid !== deadOwnerPid) {
            return true;
          }
          if (!firstReclaimerDone) {
            // While this reclaimer is paused, another one frees the dead lock and a live process takes it.
            fs.rmSync(lockFile);
            writeLock(lockFile, { pid: process.pid, token: "live-holder" });
            firstReclaimerDone = true;
          }
          return false;
        }
      }),
    /Timed out after 200 ms waiting for the state lock/
  );

  assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "live-holder");
  assert.equal(fs.existsSync(`${lockFile}.reclaim`), false);
  fs.rmSync(lockFile, { force: true });
});

// Reclaim levels after the first are named by the token of the dead owner of the level before.
const TOKEN_1 = "11111111-1111-4111-8111-111111111111";
const TOKEN_2 = "22222222-2222-4222-8222-222222222222";
const TOKEN_3 = "33333333-3333-4333-8333-333333333333";
const TOKEN_LIVE = "99999999-9999-4999-8999-999999999999";

function tempOwnerFiles(lockFile) {
  return fs.readdirSync(path.dirname(lockFile)).filter((name) => name.endsWith(".tmp"));
}

function blockedBy(file) {
  return new RegExp(`but ${escapeRegExp(file)} blocks freeing its lock`);
}

function freeingBy(reclaimerPid, holderPid = "\\d+") {
  return new RegExp(`Process ${reclaimerPid} is freeing the lock of ended process ${holderPid}; retry when it finishes\\.`);
}

test("a reclaim lock whose owner is dead is passed by the next level, and the update is written", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  const links = t.mock.method(fs, "linkSync");

  updateState(workspace, (state) => {
    state.config.stopReviewGate = true;
  });

  assert.deepEqual(
    links.mock.calls.map((call) => path.basename(call.arguments[1])),
    ["state.json.lock", "state.json.lock.reclaim", `state.json.lock.reclaim.${TOKEN_1}`, "state.json.lock"]
  );
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.equal(fs.existsSync(lockFile), false);
  assert.equal(fs.existsSync(`${lockFile}.reclaim.${TOKEN_1}`), false);
  // The dead level stays as the signpost that every reclaimer follows.
  assert.equal(JSON.parse(fs.readFileSync(`${lockFile}.reclaim`, "utf8")).token, TOKEN_1);
  assert.deepEqual(tempOwnerFiles(lockFile), []);
});

test("a chain of dead reclaim levels is walked to its end, and again for a later dead lock", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  writeLock(`${lockFile}.reclaim.${TOKEN_1}`, { pid, token: TOKEN_2 });
  writeLock(`${lockFile}.reclaim.${TOKEN_2}`, { pid, token: TOKEN_3 });

  for (const run of [1, 2]) {
    writeLock(lockFile, { pid, token: `dead-owner-${run}` });
    updateState(workspace, (state) => {
      state.config.stopReviewGate = run === 1;
    });
    assert.equal(loadState(workspace).config.stopReviewGate, run === 1);
    assert.equal(fs.existsSync(lockFile), false);
    assert.equal(fs.existsSync(`${lockFile}.reclaim.${TOKEN_3}`), false);
  }
  assert.deepEqual(tempOwnerFiles(lockFile), []);
});

test("a live owner on a later reclaim level makes the update wait, and the timeout names its owner", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  const nextLevel = `${lockFile}.reclaim.${TOKEN_1}`;
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  writeLock(nextLevel, { pid: process.pid, token: TOKEN_LIVE });

  assert.throws(() => updateState(workspace, () => {}, { lockTimeoutMs: 200 }), freeingBy(process.pid, pid));
  assert.equal(fs.existsSync(lockFile), true);
  assert.equal(JSON.parse(fs.readFileSync(`${lockFile}.reclaim`, "utf8")).token, TOKEN_1);
  assert.equal(JSON.parse(fs.readFileSync(nextLevel, "utf8")).token, TOKEN_LIVE);
});

test("a live owner on the first reclaim level makes the update wait, and the timeout names its owner", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid: process.pid, token: TOKEN_LIVE });

  assert.throws(() => updateState(workspace, () => {}, { lockTimeoutMs: 200 }), freeingBy(process.pid));
  assert.equal(fs.existsSync(lockFile), true);
  assert.equal(JSON.parse(fs.readFileSync(`${lockFile}.reclaim`, "utf8")).token, TOKEN_LIVE);
});

for (const [name, levels, blocking] of [
  ["a token that is not a UUID", [["", "dead-reclaimer"]], ""],
  ["a token loop", [["", TOKEN_1], [`.${TOKEN_1}`, TOKEN_1]], `.${TOKEN_1}`]
]) {
  test(`a dead reclaim level with ${name} stops the walk, and the timeout names it`, () => {
    const workspace = makeTempDir();
    const lockFile = `${resolveStateFile(workspace)}.lock`;
    const pid = deadPid();
    writeLock(lockFile, { pid, token: "dead-owner" });
    for (const [suffix, token] of levels) {
      writeLock(`${lockFile}.reclaim${suffix}`, { pid, token });
    }

    assert.throws(() => updateState(workspace, () => {}, { lockTimeoutMs: 200 }), blockedBy(`${lockFile}.reclaim${blocking}`));
    assert.equal(fs.existsSync(lockFile), true);
  });
}

test("an unreadable reclaim level after a dead one stops the walk, and the timeout names it", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  fs.writeFileSync(`${lockFile}.reclaim.${TOKEN_1}`, '{"pid":', "utf8");

  assert.throws(
    () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
    new RegExp(`${escapeRegExp(`${lockFile}.reclaim.${TOKEN_1}`)} blocks freeing its lock; .*delete`)
  );
  assert.equal(fs.existsSync(lockFile), true);
});

test("a reclaimer that read the first level before another reclaim finished removes no live lock", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const deadOwnerPid = 999999;
  const deadReclaimerPid = 999998;
  writeLock(lockFile, { pid: deadOwnerPid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid: deadReclaimerPid, token: TOKEN_1 });
  let otherReclaimDone = false;

  assert.throws(
    () =>
      updateState(workspace, () => {}, {
        lockTimeoutMs: 200,
        isPidAliveImpl(pid) {
          if (pid === deadReclaimerPid && !otherReclaimDone) {
            // While this reclaimer checks the first level, another one frees the dead lock and a live process takes it.
            fs.rmSync(lockFile);
            writeLock(lockFile, { pid: process.pid, token: "live-holder" });
            otherReclaimDone = true;
          }
          return pid === process.pid;
        }
      }),
    /Timed out after 200 ms waiting for the state lock/
  );

  assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "live-holder");
  assert.equal(JSON.parse(fs.readFileSync(`${lockFile}.reclaim`, "utf8")).token, TOKEN_1);
  assert.equal(fs.existsSync(`${lockFile}.reclaim.${TOKEN_1}`), false);
  fs.rmSync(lockFile, { force: true });
});

for (const [name, change, settles] of [
  ["taken by a live reclaimer", (file) => writeLock(file, { pid: process.pid, token: TOKEN_LIVE }), false],
  ["released", (file) => fs.rmSync(file), true]
]) {
  test(`a reclaimer whose read of a passed level is stale backs off when the level was ${name}`, (t) => {
    const workspace = makeTempDir();
    const lockFile = `${resolveStateFile(workspace)}.lock`;
    const deadOwnerPid = 999999;
    const staleReclaimerPid = 999998;
    writeLock(lockFile, { pid: deadOwnerPid, token: "dead-owner" });
    writeLock(`${lockFile}.reclaim`, { pid: staleReclaimerPid, token: TOKEN_1 });
    let changed = false;
    const removals = t.mock.method(fs, "rmSync");
    const options = {
      // The released level must be taken also on a slow computer; the taken one needs the timeout to end.
      lockTimeoutMs: settles ? 20000 : 200,
      isPidAliveImpl(pid) {
        if (pid === staleReclaimerPid && !changed) {
          // The first level's owner was alive when it was read; it released the level and ended since.
          change(`${lockFile}.reclaim`);
          changed = true;
        }
        return pid === process.pid;
      }
    };
    const removedMainLockBeforeBackOff = () => {
      const removed = (file) => removals.mock.calls.findIndex((call) => call.arguments[0] === file);
      const mainLock = removed(lockFile);
      return mainLock !== -1 && mainLock < removed(`${lockFile}.reclaim.${TOKEN_1}`);
    };

    if (settles) {
      // With the first level free again, the next try takes it and frees the dead lock.
      updateState(workspace, () => {}, options);
      assert.equal(fs.existsSync(lockFile), false);
    } else {
      assert.throws(() => updateState(workspace, () => {}, options), freeingBy(process.pid, deadOwnerPid));
      assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "dead-owner");
      assert.equal(JSON.parse(fs.readFileSync(`${lockFile}.reclaim`, "utf8")).token, TOKEN_LIVE);
    }
    assert.equal(removedMainLockBeforeBackOff(), false);
    assert.equal(fs.existsSync(`${lockFile}.reclaim.${TOKEN_1}`), false);
  });
}

test("a timeout while the reclaim chain is free says that the holder has ended", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  const rmSync = fs.rmSync;
  // The dead lock stays, as if another process kept winning the race to free it.
  t.mock.method(fs, "rmSync", (file, options) => (file === lockFile ? undefined : rmSync(file, options)));

  assert.throws(
    () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
    new RegExp(`Process ${pid} has ended; retry\\.`)
  );
  assert.equal(fs.existsSync(`${lockFile}.reclaim`), false);
});

test("a timeout after a dead reclaim level and a free next level says that the holder has ended", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  const rmSync = fs.rmSync;
  t.mock.method(fs, "rmSync", (file, options) => (file === lockFile ? undefined : rmSync(file, options)));

  assert.throws(
    () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
    new RegExp(`Process ${pid} has ended; retry\\.`)
  );
  assert.equal(fs.existsSync(`${lockFile}.reclaim.${TOKEN_1}`), false);
});

test("a reclaim level released and taken again while the timeout message reads it names its new owner", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const reclaimFile = `${lockFile}.reclaim`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(reclaimFile, { pid: 4242, token: TOKEN_1 });
  const existsSync = fs.existsSync;
  const readFileSync = fs.readFileSync;
  const linkSync = fs.linkSync;
  const calls = [];
  let step = "before";
  t.mock.method(fs, "linkSync", (source, target) => {
    calls.push("link");
    return linkSync(source, target);
  });
  t.mock.method(fs, "existsSync", (file) => {
    if (file === reclaimFile) {
      calls.push("exists");
      if (step === "released") {
        // The new owner links the level before the next check.
        writeLock(reclaimFile, { pid: process.pid, token: TOKEN_LIVE });
        step = "taken";
      } else if (step === "before") {
        step = "reading";
      }
    }
    return existsSync(file);
  });
  t.mock.method(fs, "readFileSync", (file, options) => {
    if (file === reclaimFile && step === "reading") {
      // The old owner releases the level while it is read.
      fs.rmSync(reclaimFile);
      step = "released";
      throw Object.assign(new Error("ENOENT: no such file"), { code: "ENOENT" });
    }
    return readFileSync(file, options);
  });

  assert.throws(
    () => updateState(workspace, () => {}, { lockTimeoutMs: 200, isPidAliveImpl: (owner) => owner === process.pid || owner === 4242 }),
    freeingBy(process.pid, pid)
  );
  assert.equal(step, "taken");
  // Only the timeout message checks whether a reclaim level exists, after the last link attempt.
  assert.ok(calls.indexOf("exists") > calls.lastIndexOf("link"), calls.join(" "));
});

test("a reclaim level released while the timeout message reads it counts as free", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const reclaimFile = `${lockFile}.reclaim`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  // A live reclaimer holds the first level, so this process waits until its timeout.
  writeLock(reclaimFile, { pid: process.pid, token: TOKEN_LIVE });
  const existsSync = fs.existsSync;
  let released = false;
  t.mock.method(fs, "existsSync", (file) => {
    if (file === reclaimFile && !released) {
      // The live reclaimer releases its level right after the message saw it.
      released = true;
      fs.rmSync(reclaimFile);
      return true;
    }
    return existsSync(file);
  });

  assert.throws(
    () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
    new RegExp(`Process ${pid} has ended; retry\\.`)
  );
  assert.equal(released, true);
});

test("an unexpected error on the link of a later reclaim level comes out, and no temp file stays", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  writeLock(`${lockFile}.reclaim`, { pid, token: TOKEN_1 });
  const linkSync = fs.linkSync;
  t.mock.method(fs, "linkSync", (source, target) => {
    if (target === `${lockFile}.reclaim.${TOKEN_1}`) {
      throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
    }
    return linkSync(source, target);
  });

  assert.throws(() => updateState(workspace, () => {}), { code: "EACCES" });
  assert.equal(fs.existsSync(lockFile), true);
  assert.deepEqual(tempOwnerFiles(lockFile), []);
});

test("an unreadable reclaim lock beside a dead lock gives an error that names it", () => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const reclaimFile = `${lockFile}.reclaim`;
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });

  for (const content of ["", '{"pid":']) {
    fs.writeFileSync(reclaimFile, content, "utf8");

    assert.throws(
      () => updateState(workspace, () => {}, { lockTimeoutMs: 200 }),
      new RegExp(`Process ${pid} has ended, but ${escapeRegExp(reclaimFile)} blocks freeing its lock; .*delete`)
    );
    assert.equal(fs.existsSync(lockFile), true);
  }
});

// Another program, such as a virus scanner, holds these files: the next `left` calls of fs[name] on them fail.
function holdFiles(t, name, files, left, code = "EBUSY") {
  const hold = { left };
  const original = fs[name];
  t.mock.method(fs, name, (file, ...rest) => {
    if (files.includes(file) && hold.left > 0) {
      hold.left -= 1;
      throw Object.assign(new Error(`${name} failed`), { code });
    }
    return original(file, ...rest);
  });
  return hold;
}

function lockFiles(lockFile) {
  return fs.readdirSync(path.dirname(lockFile)).filter((name) => name.startsWith(path.basename(lockFile)));
}

function setGate(workspace, value, options) {
  return updateState(
    workspace,
    (state) => {
      state.config.stopReviewGate = value;
    },
    options
  );
}

// Only the waits move this clock, so a slow computer does not change the times.
function useWaitClock(t) {
  const start = Date.now();
  const clock = { waited: 0 };
  t.mock.method(Date, "now", () => start + clock.waited);
  t.mock.method(Atomics, "wait", (_array, _index, _value, ms) => {
    clock.waited += ms;
    return "timed-out";
  });
  return clock;
}

const WINDOWS_ONLY = { skip: process.platform !== "win32" && "only Windows tries a busy file again" };

for (const [action, name] of [["read", "readFileSync"], ["delete", "rmSync"]]) {
  test(`a lock whose ${action} is busy once at the release is freed`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const lockFile = `${resolveStateFile(workspace)}.lock`;
    setGate(workspace, false);
    const hold = holdFiles(t, name, [lockFile], 1);

    setGate(workspace, true);

    assert.equal(hold.left, 0);
    assert.equal(loadState(workspace).config.stopReviewGate, true);
    assert.deepEqual(lockFiles(lockFile), []);
  });

  test(`a lock whose ${action} stays busy at the release is freed by the next update`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const lockFile = `${resolveStateFile(workspace)}.lock`;
    setGate(workspace, false);
    const hold = holdFiles(t, name, [lockFile], Infinity);

    assert.equal(setGate(workspace, true).config.stopReviewGate, true);
    assert.equal(fs.existsSync(lockFile), true);

    hold.left = 3;
    setGate(workspace, false, { lockTimeoutMs: 20000 });
    assert.equal(hold.left, 0);
    assert.equal(loadState(workspace).config.stopReviewGate, false);
    assert.deepEqual(lockFiles(lockFile), []);
  });
}

test("a dead lock whose delete is busy once is still taken over", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  const hold = holdFiles(t, "rmSync", [lockFile], 1);

  setGate(workspace, true, { lockTimeoutMs: 20000 });

  assert.equal(hold.left, 0);
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.deepEqual(lockFiles(lockFile), []);
});

test("a reclaim lock whose delete stays busy is freed by the next update", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  const hold = holdFiles(t, "rmSync", [`${lockFile}.reclaim`], Infinity);

  setGate(workspace, true, { lockTimeoutMs: 20000 });
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.deepEqual(lockFiles(lockFile), ["state.json.lock.reclaim"]);

  hold.left = 0;
  setGate(workspace, false);
  assert.deepEqual(lockFiles(lockFile), []);
});

test("a dead lock whose delete stays busy gives the timeout error and changes nothing", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const stateFile = resolveStateFile(workspace);
  const lockFile = `${stateFile}.lock`;
  setGate(workspace, false);
  const before = fs.readFileSync(stateFile, "utf8");
  const pid = deadPid();
  writeLock(lockFile, { pid, token: "dead-owner" });
  holdFiles(t, "rmSync", [lockFile], Infinity);

  assert.throws(
    () => setGate(workspace, true, { lockTimeoutMs: 200 }),
    new RegExp(`Timed out after 200 ms waiting for the state lock .*Process ${pid} has ended; retry\\.`)
  );

  assert.equal(fs.readFileSync(stateFile, "utf8"), before);
  assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "dead-owner");
  assert.deepEqual(lockFiles(lockFile), ["state.json.lock"]);
});

test("locks that stay busy do not make an update pass its time limit", WINDOWS_ONLY, (t) => {
  const workspaces = [makeTempDir(), makeTempDir(), makeTempDir()];
  const files = workspaces.map((workspace) => `${resolveStateFile(workspace)}.lock`);
  const hold = holdFiles(t, "rmSync", files, Infinity);
  const clock = useWaitClock(t);

  for (const workspace of workspaces) {
    setGate(workspace, true, { deadline: Date.now() });
  }
  assert.equal(clock.waited, 0, "a release waited past the caller's deadline");

  assert.throws(() => setGate(workspaces[0], false, { lockTimeoutMs: 200 }), /Timed out after 200 ms/);
  assert.equal(clock.waited, 200);

  hold.left = 0;
  setGate(workspaces[0], false);
  assert.deepEqual(files.filter((file) => fs.existsSync(file)), []);
});

test("a dead lock is taken over when the release of the reclaim lock uses up the lock time", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  const hold = holdFiles(t, "rmSync", [`${lockFile}.reclaim`], Infinity);
  const clock = useWaitClock(t);
  let waitedForLock;

  updateState(
    workspace,
    (state) => {
      waitedForLock = clock.waited;
      state.config.stopReviewGate = true;
    },
    { lockTimeoutMs: 100 }
  );
  assert.equal(waitedForLock, 100);
  assert.equal(loadState(workspace).config.stopReviewGate, true);

  hold.left = 0;
  setGate(workspace, false);
  assert.deepEqual(lockFiles(lockFile), []);
});

test("a dead lock that cannot be deleted for another reason gives that error, and no reclaim lock stays", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  holdFiles(t, "rmSync", [lockFile], Infinity, "EIO");

  assert.throws(() => setGate(workspace, true), /rmSync failed/);

  assert.deepEqual(lockFiles(lockFile), ["state.json.lock"]);
});

test("a release that fails for another reason hides neither a saved update nor the error of a failed one", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const hold = holdFiles(t, "rmSync", [lockFile], 1, "EIO");

  assert.equal(setGate(workspace, true).config.stopReviewGate, true);
  assert.equal(hold.left, 0);
  assert.equal(loadState(workspace).config.stopReviewGate, true);

  assert.throws(
    () =>
      updateState(workspace, () => {
        hold.left = 1;
        throw new Error("update failed");
      }),
    /update failed/
  );
  assert.equal(hold.left, 0);
});

test("a lock that could not be released is not deleted when it holds another token since", (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  holdFiles(t, "rmSync", [lockFile], 1, "EIO");
  setGate(workspace, true);
  writeLock(lockFile, { pid: process.pid, token: "someone-else" });

  assert.throws(() => setGate(workspace, false, { lockTimeoutMs: 100 }), /holds the lock; retry when it finishes/);

  assert.equal(JSON.parse(fs.readFileSync(lockFile, "utf8")).token, "someone-else");
});

test("upsertJob refuses a new job for a Claude session that closed after this process started", () => {
  const workspace = makeTempDir();
  updateState(workspace, (state) => {
    state.closedSessions = [{ id: "closed-session", closedAt: new Date().toISOString() }];
  });

  assert.throws(
    () => upsertJob(workspace, { id: "task-late", status: "running", sessionId: "closed-session" }),
    /Claude session closed-session has ended/
  );
  assert.deepEqual(listJobs(workspace), []);
});

test("upsertJob accepts a job from a resumed session whose companion started after the close", () => {
  const workspace = makeTempDir();
  const processStartedAt = Date.now() - process.uptime() * 1000;
  updateState(workspace, (state) => {
    state.closedSessions = [{ id: "resumed-session", closedAt: new Date(processStartedAt - 60000).toISOString() }];
  });

  upsertJob(workspace, { id: "task-resumed", status: "running", sessionId: "resumed-session" });

  assert.deepEqual(listJobs(workspace).map((job) => job.id), ["task-resumed"]);
});

test("upsertJob refuses a job when a later closure of a resumed session is newer than this process", () => {
  const workspace = makeTempDir();
  const processStartedAt = Date.now() - process.uptime() * 1000;
  updateState(workspace, (state) => {
    state.closedSessions = [
      { id: "twice-closed", closedAt: new Date(processStartedAt - 60000).toISOString() },
      { id: "twice-closed", closedAt: new Date().toISOString() }
    ];
  });

  assert.throws(
    () => upsertJob(workspace, { id: "task-late", status: "running", sessionId: "twice-closed" }),
    /Claude session twice-closed has ended/
  );
});

test("closed sessions are kept for 30 days", () => {
  const workspace = makeTempDir();
  const day = 24 * 3600 * 1000;

  updateState(workspace, (state) => {
    state.closedSessions = [
      { id: "recent", closedAt: new Date(Date.now() - 29 * day).toISOString() },
      { id: "expired", closedAt: new Date(Date.now() - 31 * day).toISOString() }
    ];
  });

  assert.deepEqual(loadState(workspace).closedSessions.map((entry) => entry.id), ["recent"]);
});

// The link attempts that fail(target, attempt) gives a code for end with that error. Returns the targets.
function failLinks(t, fail) {
  const targets = [];
  const linkSync = fs.linkSync;
  t.mock.method(fs, "linkSync", (source, target) => {
    targets.push(target);
    const code = fail(target, targets.length);
    if (code) {
      throw Object.assign(new Error(`${code}: link failed`), { code });
    }
    return linkSync(source, target);
  });
  return targets;
}

function assertNoHardLinkError(action, stateFile, code) {
  assert.throws(action, (error) => {
    assert.match(
      String(error),
      new RegExp(
        `^Error: No hard link could be made in the state folder ${escapeRegExp(path.dirname(stateFile))}: ` +
          `${code}: link failed\\. The state was not changed\\. ` +
          "Move the state to a folder on a volume that allows hard links \\(docs/configuration\\.md\\)\\.$"
      )
    );
    assert.equal(error.cause?.code, code);
    return true;
  });
}

for (const [name, lockCode, testLinkCode] of [
  ["refuses every hard link", "EPERM", "EPERM"],
  ["fails the test link with another error", "EPERM", "EIO"]
]) {
  test(`a volume that ${name} ends the update after one pause, and the error names the cause`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const stateFile = resolveStateFile(workspace);
    const lockFile = `${stateFile}.lock`;
    setGate(workspace, false);
    const before = fs.readFileSync(stateFile, "utf8");
    const targets = failLinks(t, (target) => (target === lockFile ? lockCode : testLinkCode));
    const clock = useWaitClock(t);

    assertNoHardLinkError(() => setGate(workspace, true), stateFile, testLinkCode);

    assert.equal(clock.waited, 25);
    assert.equal(targets.length, 3);
    assert.deepEqual(targets.slice(0, 2), [lockFile, lockFile]);
    assert.notEqual(targets[2], lockFile);
    assert.equal(fs.readFileSync(stateFile, "utf8"), before);
    assert.deepEqual(lockFiles(lockFile), []);
  });
}

for (const [code, when, options] of [
  ["EISDIR", "", undefined],
  ["ENOTSUP", "", undefined],
  ["EISDIR", " when the time limit is already over", { lockTimeoutMs: 0 }]
]) {
  test(`a volume that refuses every hard link with ${code} ends the update at once${when}, and the error names the cause`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const stateFile = resolveStateFile(workspace);
    const lockFile = `${stateFile}.lock`;
    setGate(workspace, false);
    const before = fs.readFileSync(stateFile, "utf8");
    const targets = failLinks(t, () => code);
    const clock = useWaitClock(t);

    assertNoHardLinkError(() => setGate(workspace, true, options), stateFile, code);

    assert.equal(clock.waited, 0);
    assert.deepEqual(targets, [lockFile]);
    assert.equal(fs.readFileSync(stateFile, "utf8"), before);
    assert.deepEqual(lockFiles(lockFile), []);
  });
}

for (const refused of ["every link", "the link of the reclaim file"]) {
  test(`a dead lock on a volume that refuses ${refused} with EISDIR ends the update at once and stays`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const stateFile = resolveStateFile(workspace);
    const lockFile = `${stateFile}.lock`;
    writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
    const before = fs.readFileSync(lockFile, "utf8");
    // The lock name itself gives EEXIST when its link is not refused.
    const targets = failLinks(t, (target) => (refused === "every link" || target !== lockFile) && "EISDIR");
    const clock = useWaitClock(t);

    assertNoHardLinkError(() => setGate(workspace, true), stateFile, "EISDIR");

    assert.equal(clock.waited, 0);
    assert.deepEqual(targets, refused === "every link" ? [lockFile] : [lockFile, `${lockFile}.reclaim`]);
    assert.equal(fs.readFileSync(lockFile, "utf8"), before);
    assert.deepEqual(lockFiles(lockFile), [path.basename(lockFile)]);
  });
}

for (const removal of ["works", "fails"]) {
  test(`a lock name that Windows still deletes is waited for after one test link whose removal ${removal}`, WINDOWS_ONLY, (t) => {
    const workspace = makeTempDir();
    const lockFile = `${resolveStateFile(workspace)}.lock`;
    const targets = failLinks(t, (target, attempt) => target === lockFile && attempt <= 4 && "EPERM");
    const rmSync = fs.rmSync;
    t.mock.method(fs, "rmSync", (file, options) => {
      if (removal === "fails" && file === targets[2]) {
        throw Object.assign(new Error("rmSync failed"), { code: "EIO" });
      }
      return rmSync(file, options);
    });

    setGate(workspace, true, { lockTimeoutMs: 20000 });

    const testLink = targets[2];
    assert.notEqual(testLink, lockFile);
    assert.deepEqual(targets, [lockFile, lockFile, testLink, lockFile, lockFile]);
    assert.equal(loadState(workspace).config.stopReviewGate, true);
    assert.deepEqual(lockFiles(lockFile), removal === "fails" ? [path.basename(testLink)] : []);

    setGate(workspace, false);
    assert.equal(loadState(workspace).config.stopReviewGate, false);
  });
}

test("a held lock that is gone a moment later starts no test link", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  const targets = failLinks(t, (_target, attempt) => attempt <= 3 && "EEXIST");

  setGate(workspace, true, { lockTimeoutMs: 20000 });

  assert.deepEqual(targets, [lockFile, lockFile, lockFile, lockFile]);
  assert.equal(loadState(workspace).config.stopReviewGate, true);
});

test("a dead lock whose name first gives EPERM is taken over with no test link", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: deadPid(), token: "dead-owner" });
  const targets = failLinks(t, (_target, attempt) => attempt === 1 && "EPERM");

  setGate(workspace, true, { lockTimeoutMs: 20000 });

  assert.deepEqual(targets, [lockFile, `${lockFile}.reclaim`, lockFile]);
  assert.equal(loadState(workspace).config.stopReviewGate, true);
  assert.deepEqual(lockFiles(lockFile), []);
});

test("EPERM while a live process holds the lock keeps the wait and its error", WINDOWS_ONLY, (t) => {
  const workspace = makeTempDir();
  const lockFile = `${resolveStateFile(workspace)}.lock`;
  writeLock(lockFile, { pid: process.pid, token: "live-holder" });
  const targets = failLinks(t, () => "EPERM");
  const clock = useWaitClock(t);

  assert.throws(
    () => setGate(workspace, true, { lockTimeoutMs: 200 }),
    new RegExp(`Timed out after 200 ms waiting for the state lock .*Process ${process.pid} holds the lock; retry when it finishes\\.`)
  );

  assert.equal(clock.waited, 200);
  assert.deepEqual(targets.filter((target) => target !== lockFile), []);
});
