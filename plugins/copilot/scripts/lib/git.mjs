// Changed from upstream codex-plugin-cc (Apache-2.0): every git call writes no index and starts no
// fsmonitor hook or textconv program; non-ASCII file names are not quoted; untracked symlinks, and
// untracked files whose real path is outside the repository or in a .git folder (behind a folder
// link or a junction), are not read; the untracked files that Git for Windows lists behind a
// junction become the junction itself, and their Git Status lines are dropped; the diff and
// the text of the untracked files are inline up to one byte limit for both, whatever the file count;
// above it the self-collect guidance points Copilot at the files that writeReviewPatches writes: one
// patch file per changed file, and the text of the untracked files in parts that Copilot can read in one
// step (untracked.md, then untracked-002.md and so on); the review
// sections remove only trailing new lines, so Git Status keeps the leading space of its first line; the default branch from origin/HEAD is origin/<name> when
// there is no local branch of that name; git gets the full ref of a detected default branch, so a tag
// with its name does not replace it; the review target counts new files in the whole repository, not
// only in the current folder; an untracked nested repository does not make the working tree the review
// target, and only the auto scope reads the working tree to choose the target; the arguments of the
// call that finds the repository root are exported, for a caller that runs git with a time limit; the
// text of an untracked file keeps its white space at the end, and a note says when it has no final new
// line; the fence around that text is longer than any run of backticks in it, and the function that makes
// this fence is exported; the diff stat keeps the
// leading space of its first line; git uses no colour, whatever the user's settings; git starts no
// program to check commit signatures; a patch shows the commits of a changed submodule, not the file
// changes in it, so that git starts no program from the submodule's config; git fetches no missing
// object, and the error then says what to do; a caller that knows the repository root can give it to
// the review target and to the context; the git calls that collect the changes get a relative
// GIT_WORK_TREE as the absolute path of the repository root; a caller can ask if a review target has a change;
// the git setting diff.relative has no effect.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { isProbablyText } from "./fs.mjs";
import { formatCommandFailure, runCommand } from "./process.mjs";

const MAX_UNTRACKED_BYTES = 24 * 1024;
// Copilot CLI 1.0.129 refuses to open a larger file with no line range.
const MAX_UNTRACKED_PART_BYTES = 20 * 1024;
// Codex runs git itself above upstream's 2 files. Copilot can only view a patch file, which cuts each
// read at about 40 KB, so any number of files stays inline up to the byte limit.
const DEFAULT_INLINE_DIFF_MAX_FILES = Infinity;
const DEFAULT_INLINE_DIFF_MAX_BYTES = 256 * 1024;
// Reviews run these calls before Copilot starts, so no Copilot control covers what git itself starts.
// git diff refreshes .git/index even with --no-optional-locks unless diff.autoRefreshIndex is off.
// With diff.relative on, git diff leaves out each change outside the folder that it runs in.
// A colour code would hide the start of a patch from splitPatch. A user's color.diff=always wins over color.ui=false.
// With log.showSignature on, git log starts the program that the repo's gpg.program names.
const SAFE_GIT_OPTIONS = [
  "--no-optional-locks",
  "-c",
  "core.fsmonitor=false",
  "-c",
  "diff.autoRefreshIndex=false",
  "-c",
  "diff.relative=false",
  "-c",
  "color.ui=false",
  "-c",
  "color.diff=false",
  "-c",
  "log.showSignature=false"
];
// Git then prints a non-ASCII name as it is, so the status, the file lists and the patches agree.
// Git still quotes a name with a tab, a newline, a quote or a backslash.
const PATH_OPTIONS = ["-c", "core.quotePath=false"];
// --submodule=diff would start a second diff in the submodule. That one reads the submodule's own config,
// and --no-ext-diff and --no-textconv do not reach it, so it can start a program that is set there.
const PATCH_OPTIONS = ["--binary", "--no-ext-diff", "--submodule=log"];
const MISSING_OBJECT_HINT =
  "The repository lacks an object that this review needs, as a partial clone can. A review does not fetch it, because that can start a program from the repository's git config. Claude must not fetch it either: only the user can decide to trust the repository. Run the review in a full clone, or see the README of the plugin.";
const MISSING_OBJECT_ERROR =
  /lazy fetching disabled|transport '[^']*' not allowed|bad (tree )?object HEAD(?!\S)|(unable to read (tree \()?|could not (read|fetch) )([0-9a-f]{64}|[0-9a-f]{40})\b/i;

function safeGitArgs(args) {
  if (args[0] === "diff") {
    return [...SAFE_GIT_OPTIONS, ...PATH_OPTIONS, "diff", "--no-textconv", ...args.slice(1)];
  }
  return [...SAFE_GIT_OPTIONS, ...PATH_OPTIONS, ...args];
}

// The fetch of a missing object can start a program that the repo's config names, such as core.sshCommand.
// Git before 2.45.1 does not stop each fetch for the first variable, so the second one allows no transport.
export function gitEnv(env = process.env) {
  return { ...env, GIT_NO_LAZY_FETCH: "1", GIT_ALLOW_PROTOCOL: "" };
}

// Git translates these messages. In another language the user sees only git's own text.
export function formatGitFailure(result) {
  const text = formatCommandFailure(result);
  return MISSING_OBJECT_ERROR.test(result.stderr) ? `${text}\n${MISSING_OBJECT_HINT}` : text;
}

// Git reads a relative GIT_WORK_TREE from the folder that it runs in, so ".." from a subfolder would mean
// the parent of the repository in the root. A call that reads the work tree must run in the root, or give
// the root as `workTree`. With `workTree: null`, git reads the value as it is.
function workTreeEnv(cwd, options) {
  const env = options.env ?? process.env;
  if (options.workTree === null || !env.GIT_WORK_TREE || path.isAbsolute(env.GIT_WORK_TREE)) {
    return options.env;
  }
  return { ...env, GIT_WORK_TREE: path.resolve(options.workTree ?? cwd) };
}

// Git is directly executable on Windows. Repository-derived arguments must never pass through a shell.
function git(cwd, args, options = {}) {
  return runCommand("git", safeGitArgs(args), { cwd, ...options, env: gitEnv(workTreeEnv(cwd, options)), shell: false });
}

function gitChecked(cwd, args, options = {}) {
  const result = git(cwd, args, options);
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(formatGitFailure(result));
  }
  return result;
}

function listUniqueFiles(...groups) {
  return [...new Set(groups.flat().filter(Boolean))].sort();
}

function normalizeMaxInlineFiles(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_INLINE_DIFF_MAX_FILES;
  }
  return Math.floor(parsed);
}

function normalizeMaxInlineDiffBytes(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_INLINE_DIFF_MAX_BYTES;
  }
  return Math.floor(parsed);
}

function measureGitOutputBytes(cwd, args, maxBytes) {
  const result = git(cwd, args, { maxBuffer: maxBytes + 1 });
  if (result.error && /** @type {NodeJS.ErrnoException} */ (result.error).code === "ENOBUFS") {
    return maxBytes + 1;
  }
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(formatGitFailure(result));
  }
  return Buffer.byteLength(result.stdout, "utf8");
}

function measureCombinedGitOutputBytes(cwd, argSets, maxBytes) {
  let totalBytes = 0;
  for (const args of argSets) {
    const remainingBytes = maxBytes - totalBytes;
    if (remainingBytes < 0) {
      return maxBytes + 1;
    }
    totalBytes += measureGitOutputBytes(cwd, args, remainingBytes);
    if (totalBytes > maxBytes) {
      return totalBytes;
    }
  }
  return totalBytes;
}

function buildBranchComparison(cwd, baseRef) {
  const mergeBase = gitChecked(cwd, ["merge-base", "HEAD", baseRef]).stdout.trim();
  return {
    mergeBase,
    commitRange: `${mergeBase}..HEAD`,
    reviewRange: `${baseRef}...HEAD`
  };
}

export function repositoryRootArgs() {
  return safeGitArgs(["rev-parse", "--show-toplevel"]);
}

export function ensureGitRepository(cwd) {
  const result = runCommand("git", repositoryRootArgs(), { cwd, env: gitEnv() });
  const errorCode = result.error && "code" in result.error ? result.error.code : null;
  if (errorCode === "ENOENT") {
    throw new Error("git is not installed. Install Git and retry.");
  }
  if (result.status !== 0) {
    throw new Error("This command must run inside a Git repository.");
  }
  return result.stdout.trim();
}

export function getRepoRoot(cwd) {
  return gitChecked(cwd, ["rev-parse", "--show-toplevel"], { workTree: null }).stdout.trim();
}

export function detectDefaultBranch(cwd) {
  const symbolic = git(cwd, ["symbolic-ref", "refs/remotes/origin/HEAD"]);
  if (symbolic.status === 0) {
    const remoteHead = symbolic.stdout.trim();
    if (remoteHead.startsWith("refs/remotes/origin/")) {
      const name = remoteHead.replace("refs/remotes/origin/", "");
      const local = git(cwd, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`]);
      if (local.status === 0) {
        return { name, fullRef: `refs/heads/${name}` };
      }
      return { name: `origin/${name}`, fullRef: remoteHead };
    }
  }

  const candidates = ["main", "master", "trunk"];
  for (const candidate of candidates) {
    const local = git(cwd, ["show-ref", "--verify", "--quiet", `refs/heads/${candidate}`]);
    if (local.status === 0) {
      return { name: candidate, fullRef: `refs/heads/${candidate}` };
    }
    const remote = git(cwd, ["show-ref", "--verify", "--quiet", `refs/remotes/origin/${candidate}`]);
    if (remote.status === 0) {
      return { name: `origin/${candidate}`, fullRef: `refs/remotes/origin/${candidate}` };
    }
  }

  throw new Error("Unable to detect the repository default branch. Pass --base <ref> or use --scope working-tree.");
}

export function getCurrentBranch(cwd) {
  return gitChecked(cwd, ["branch", "--show-current"]).stdout.trim() || "HEAD";
}

// Without the index refresh, --name-only would also list files whose content matches the index but
// whose cached stat data is stale. --numstat compares the content, and quotes paths as --name-only does.
function listUnstagedFiles(cwd, workTree) {
  return gitChecked(cwd, ["diff", "--numstat", "--no-renames"], { workTree })
    .stdout.split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t").slice(2).join("\t"));
}

export function getWorkingTreeState(cwd, repoRoot = null) {
  const workTree = repoRoot ?? cwd;
  // No trim() in the name lists: an unquoted name can end with a no-break space (U+00A0).
  const staged = gitChecked(cwd, ["diff", "--cached", "--name-only"], { workTree }).stdout.split("\n").filter(Boolean);
  const unstaged = listUnstagedFiles(cwd, workTree);
  // -z gives the real names: without it git quotes a name with a tab, a newline, a quote or a
  // backslash, and the file cannot be read.
  let listArgs = ["ls-files", "-z", "--others", "--exclude-standard"];
  let env;
  if (repoRoot) {
    // git ls-files lists only its own folder without ":/", while git diff covers the whole repository.
    listArgs = [...listArgs, "--full-name", "--", ":/"];
    // Inherited, these can make git read ":/" as a file name, or refuse every pathspec.
    const pathspecsOff = { GIT_LITERAL_PATHSPECS: "0", GIT_GLOB_PATHSPECS: "0", GIT_NOGLOB_PATHSPECS: "0" };
    env = { ...process.env, ...pathspecsOff };
  }
  const listed = gitChecked(cwd, listArgs, { env, workTree }).stdout.split("\0").filter(Boolean);
  const { untracked, linkFolders } = collapseLinkFolders(workTree, listed);

  return {
    staged,
    unstaged,
    untracked,
    linkFolders,
    // An entry that ends in "/" is a nested repo, which a review skips.
    isDirty: staged.length > 0 || unstaged.length > 0 || untracked.some((file) => !file.endsWith("/"))
  };
}

// Git for Windows walks into a junction as if it were a folder, so it lists the files behind it;
// elsewhere git lists a folder link as one entry. A folder that cannot be checked may be a link, so
// it is treated as one.
function collapseLinkFolders(cwd, listed) {
  const checked = new Map();
  const isLinkFolder = (folder) => {
    if (!checked.has(folder)) {
      let link;
      try {
        link = fs.lstatSync(path.join(cwd, folder)).isSymbolicLink();
      } catch {
        link = true;
      }
      checked.set(folder, link);
    }
    return checked.get(folder);
  };
  const untracked = [];
  const linkFolders = new Set();
  for (const file of listed) {
    // A "nested/" entry (a nested repo, or on Windows a junction to one) ends in an empty part, so
    // "nested" is checked.
    const parts = file.split("/").slice(0, -1);
    let folder = "";
    let link = null;
    for (const part of parts) {
      folder = folder ? `${folder}/${part}` : part;
      if (isLinkFolder(folder)) {
        link = folder;
        break;
      }
    }
    if (!link) {
      untracked.push(file);
    } else if (!linkFolders.has(link)) {
      linkFolders.add(link);
      untracked.push(link);
    }
  }
  return { untracked, linkFolders: [...linkFolders] };
}

const GIT_ESCAPES = { a: "\x07", b: "\b", t: "\t", n: "\n", v: "\v", f: "\f", r: "\r" };

// Git quotes a name with a space, a quote, a backslash or a control character. Reading the quotes
// back, not predicting them, holds whichever names a git version quotes; a broken line must not throw.
export function unquoteGitPath(text) {
  if (!text.startsWith('"')) {
    return text;
  }
  const chars = [...text.slice(1)];
  const bytes = [];
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    if (char === '"') {
      break;
    }
    if (char !== "\\" || index + 1 === chars.length) {
      bytes.push(...Buffer.from(char));
      continue;
    }
    index += 1;
    const octal = chars.slice(index, index + 3).join("");
    if (/^[0-7]{3}$/.test(octal)) {
      bytes.push(parseInt(octal, 8) & 0xff);
      index += 2;
    } else {
      bytes.push(...Buffer.from(GIT_ESCAPES[chars[index]] ?? chars[index]));
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

// Git Status walks into a junction too. Matching the folder, not the listed names, also drops a file
// that appears behind the link between the two git calls. A tracked line keeps its name and diff.
export function dropLinkedStatusLines(status, linkFolders) {
  if (linkFolders.length === 0) {
    return status;
  }
  return status
    .split("\n")
    .filter((line) => {
      if (!line.startsWith("?? ")) {
        return true;
      }
      const name = unquoteGitPath(line.slice(3));
      return !linkFolders.some((folder) => name.startsWith(`${folder}/`));
    })
    .join("\n");
}

function defaultBranchTarget(cwd, explicit) {
  const { name, fullRef } = detectDefaultBranch(cwd);
  const target = { mode: "branch", label: `branch diff against ${name}`, baseRef: name, explicit };
  // Not enumerable, because the companion prints this target with --json.
  return Object.defineProperty(target, "baseFullRef", { value: fullRef });
}

export function resolveReviewTarget(cwd, options = {}) {
  const repoRoot = options.repoRoot ?? ensureGitRepository(cwd);

  const requestedScope = options.scope ?? "auto";
  const baseRef = options.base ?? null;
  const supportedScopes = new Set(["auto", "working-tree", "branch"]);

  if (baseRef) {
    return {
      mode: "branch",
      label: `branch diff against ${baseRef}`,
      baseRef,
      explicit: true
    };
  }

  if (requestedScope === "working-tree") {
    return {
      mode: "working-tree",
      label: "working tree diff",
      explicit: true
    };
  }

  if (!supportedScopes.has(requestedScope)) {
    throw new Error(
      `Unsupported review scope "${requestedScope}". Use one of: auto, working-tree, branch, or pass --base <ref>.`
    );
  }

  if (requestedScope === "branch") {
    return defaultBranchTarget(cwd, true);
  }

  // Git runs in the caller's folder, because a relative GIT_DIR means another folder from the root.
  if (getWorkingTreeState(cwd, repoRoot).isDirty) {
    return {
      mode: "working-tree",
      label: "working tree diff",
      explicit: false
    };
  }

  return defaultBranchTarget(cwd, false);
}

// Only trailing new lines go: a leading space is the staged column of `git status --short`, and a
// file name or a patch line can end in white space.
function formatSection(title, body) {
  return [`## ${title}`, "", body.trim() ? body.replace(/\n+$/, "") : "(none)", ""].join("\n");
}

// Outside the root, or in a .git folder (the repo's or a nested clone's), whose config can hold a
// token. Comparing whole path parts, not a prefix, keeps an in-repo name such as "..notes.txt"
// inside. A case-insensitive file system (Windows, macOS) uses a folder stored as ".GIT" as the
// .git folder, and realpath keeps the stored case.
function isOutsideWorkTree(root, file) {
  const relative = path.relative(root, file);
  const parts = relative.split(path.sep);
  return (
    relative === "" ||
    parts[0] === ".." ||
    parts.some((part) => part.toLowerCase() === ".git") ||
    path.isAbsolute(relative)
  );
}

// A run of backticks in the text that is as long as the fence could end the block early.
export function codeFence(text) {
  const runs = text.match(/`+/g) ?? [];
  return "`".repeat(runs.map((run) => run.length).reduce((longest, length) => Math.max(longest, length), 2) + 1);
}

function formatUntrackedFile(cwd, relativePath) {
  const absolutePath = path.join(cwd, relativePath);
  let stat;
  let isLink;
  try {
    stat = fs.statSync(absolutePath);
    // A folder link or a Windows junction above the file leaves the leaf a plain file, and Git for
    // Windows lists the files behind a junction.
    isLink =
      fs.lstatSync(absolutePath).isSymbolicLink() ||
      isOutsideWorkTree(fs.realpathSync.native(cwd), fs.realpathSync.native(absolutePath));
  } catch {
    return `### ${relativePath}\n(skipped: broken symlink or unreadable file)`;
  }
  // A link can point outside the repository, for example at a key file.
  if (isLink) {
    return `### ${relativePath}\n(skipped: symlink)`;
  }
  if (stat.isDirectory()) {
    return `### ${relativePath}\n(skipped: directory)`;
  }
  if (stat.size > MAX_UNTRACKED_BYTES) {
    return `### ${relativePath}\n(skipped: ${stat.size} bytes exceeds ${MAX_UNTRACKED_BYTES} byte limit)`;
  }

  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch {
    return `### ${relativePath}\n(skipped: broken symlink or unreadable file)`;
  }
  if (!isProbablyText(buffer)) {
    return `### ${relativePath}\n(skipped: binary file)`;
  }

  const text = buffer.toString("utf8");
  const fence = codeFence(text);
  // An empty file gets no line, so that it does not look like a file with one empty line.
  const lines = [`### ${relativePath}`, fence, ...(text ? [text.replace(/\n$/, "")] : []), fence];
  if (text && !text.endsWith("\n")) {
    lines.push("\\ No newline at end of file");
  }
  return lines.join("\n");
}

// Null when the text does not fit. Reading stops there, so many small files cannot fill the memory.
function readUntrackedText(cwd, files, maxBytes) {
  const parts = [];
  let bytes = 0;
  for (const file of files) {
    if (bytes >= maxBytes) {
      return null;
    }
    const text = formatUntrackedFile(cwd, file);
    bytes += Buffer.byteLength(text) + (parts.length > 0 ? 2 : 0);
    if (bytes > maxBytes) {
      return null;
    }
    parts.push(text);
  }
  return parts.join("\n\n");
}

function collectWorkingTreeContext(cwd, state, options = {}) {
  const includeDiff = options.includeDiff !== false;
  const untrackedBody =
    options.untrackedText ??
    "The untracked.md patch file, and the untracked-NNN.md files after it when there are any, have the text of each new file, or the reason why it was skipped.";
  // A colour code before "??" would hide a line from the link filter.
  const status = dropLinkedStatusLines(
    gitChecked(cwd, ["-c", "color.status=false", "status", "--short", "--untracked-files=all"]).stdout,
    state.linkFolders
  );
  const changedFiles = listUniqueFiles(state.staged, state.unstaged, state.untracked);

  let parts;
  if (includeDiff) {
    const stagedDiff = gitChecked(cwd, ["diff", "--cached", ...PATCH_OPTIONS]).stdout;
    const unstagedDiff = gitChecked(cwd, ["diff", ...PATCH_OPTIONS]).stdout;
    parts = [
      formatSection("Git Status", status),
      formatSection("Staged Diff", stagedDiff),
      formatSection("Unstaged Diff", unstagedDiff),
      formatSection("Untracked Files", untrackedBody)
    ];
  } else {
    const stagedStat = gitChecked(cwd, ["diff", "--shortstat", "--cached"]).stdout.trim();
    const unstagedStat = gitChecked(cwd, ["diff", "--shortstat"]).stdout.trim();
    parts = [
      formatSection("Git Status", status),
      formatSection("Staged Diff Stat", stagedStat),
      formatSection("Unstaged Diff Stat", unstagedStat),
      formatSection("Changed Files", changedFiles.join("\n")),
      formatSection("Untracked Files", untrackedBody)
    ];
  }

  return {
    mode: "working-tree",
    summary: `Reviewing ${state.staged.length} staged, ${state.unstaged.length} unstaged, and ${state.untracked.length} untracked file(s).`,
    content: parts.join("\n"),
    changedFiles
  };
}

function collectBranchContext(cwd, baseRef, options = {}) {
  const includeDiff = options.includeDiff !== false;
  const comparison = options.comparison ?? buildBranchComparison(cwd, baseRef);
  const currentBranch = getCurrentBranch(cwd);
  const changedFiles = gitChecked(cwd, ["diff", "--name-only", comparison.commitRange]).stdout.split("\n").filter(Boolean);
  const logOutput = gitChecked(cwd, ["log", "--oneline", "--decorate", comparison.commitRange]).stdout.trim();
  const diffStat = gitChecked(cwd, ["diff", "--stat", comparison.commitRange]).stdout;

  return {
    mode: "branch",
    summary: `Reviewing branch ${currentBranch} against ${baseRef} from merge-base ${comparison.mergeBase}.`,
    content: includeDiff
      ? [
          formatSection("Commit Log", logOutput),
          formatSection("Diff Stat", diffStat),
          formatSection(
            "Branch Diff",
            gitChecked(cwd, ["diff", ...PATCH_OPTIONS, comparison.commitRange]).stdout
          )
        ].join("\n")
      : [
          formatSection("Commit Log", logOutput),
          formatSection("Diff Stat", diffStat),
          formatSection("Changed Files", changedFiles.join("\n"))
        ].join("\n"),
    changedFiles,
    comparison
  };
}

function buildAdversarialCollectionGuidance(options = {}) {
  if (options.includeDiff !== false) {
    return "Use the repository context below as primary evidence.";
  }

  const newFileWarning =
    options.untrackedText === null
      ? " Do not open a new file by its own name, because it can be a link to a file outside the repository. The one exception is a file that untracked.md or untracked-NNN.md skips for its size."
      : "";
  return `The repository context below is a lightweight summary. Read every file listed below with the view tool before finalizing findings. Each patch file holds the diff of one changed file, or git's one-line note on a merge conflict. An untracked.md or untracked-NNN.md file holds the text of new files.${newFileWarning} The list gives the line count of each file. The view tool cuts a long read, so read each file to its last line, in line ranges where needed.`;
}

// Git writes straight to the file: a large patch has no buffer limit, and its bytes stay exact.
function writeGitOutput(cwd, args, file) {
  const fd = fs.openSync(file, "wx", 0o600);
  try {
    gitChecked(cwd, args, { stdio: ["ignore", fd, "pipe"] });
  } finally {
    fs.closeSync(fd);
  }
  return file;
}

// An unresolved conflict gives a "diff --cc" header or a "* Unmerged path" note, in either diff.
const PATCH_HEADERS = ["diff --git ", "diff --cc ", "Submodule ", "* Unmerged path "].map((header) => Buffer.from(header));

function startsPatch(buffer, offset) {
  return PATCH_HEADERS.some(
    (header) => buffer.compare(header, 0, header.length, offset, Math.min(offset + header.length, buffer.length)) === 0
  );
}

// A patch line starts with a space, "+", "-" or "\", and a binary patch line has no space, so only a
// file, submodule or conflict line starts with these words. Bytes before the first one stay in the
// first part, so the parts joined are the exact diff.
function splitPatch(buffer) {
  const starts = [];
  for (let offset = 0; offset < buffer.length; ) {
    if (startsPatch(buffer, offset)) {
      starts.push(offset);
    }
    const end = buffer.indexOf(0x0a, offset);
    offset = end === -1 ? buffer.length : end + 1;
  }
  if (buffer.length > 0) {
    starts[0] = 0;
  }
  return starts.map((start, index) => buffer.subarray(start, starts[index + 1] ?? buffer.length));
}

function firstLine(buffer) {
  const end = buffer.indexOf(0x0a);
  return buffer.toString("utf8", 0, end === -1 ? buffer.length : end);
}

// The view tool reads by line number, so the line count tells Copilot where a file ends.
function countLines(buffer) {
  let lines = 0;
  for (let offset = buffer.indexOf(0x0a); offset !== -1; offset = buffer.indexOf(0x0a, offset + 1)) {
    lines += 1;
  }
  return buffer.length > 0 && buffer[buffer.length - 1] !== 0x0a ? lines + 1 : lines;
}

// One small file per changed file: Copilot's view tool cuts each read of a large file.
function writeSplitPatch(cwd, args, dir, name) {
  const fullPatch = writeGitOutput(cwd, args, path.join(dir, `${name}.patch`));
  const parts = splitPatch(fs.readFileSync(fullPatch));
  fs.rmSync(fullPatch);
  const width = Math.max(3, String(parts.length).length);
  return parts.map((part, index) => {
    const file = path.join(dir, `${name}-${String(index + 1).padStart(width, "0")}.patch`);
    fs.writeFileSync(file, part, { flag: "wx", mode: 0o600 });
    return { file, label: firstLine(part), lines: countLines(part) };
  });
}

// One part at a time, so the text of all new files is never in memory together. The blank line between
// two files stays with the first one, so the parts joined are the whole text.
function writeUntrackedParts(cwd, untracked, dir) {
  const entries = [];
  let part = Buffer.alloc(0);
  const writePart = () => {
    const suffix = entries.length > 0 ? `-${String(entries.length + 1).padStart(3, "0")}` : "";
    const file = path.join(dir, `untracked${suffix}.md`);
    fs.writeFileSync(file, part, { flag: "wx", mode: 0o600 });
    entries.push({ file, label: "untracked files", lines: countLines(part) });
  };
  for (const [index, name] of untracked.entries()) {
    const text = Buffer.from(formatUntrackedFile(cwd, name) + (index < untracked.length - 1 ? "\n\n" : ""));
    if (part.length > 0 && part.length + text.length > MAX_UNTRACKED_PART_BYTES) {
      writePart();
      part = text;
    } else {
      part = Buffer.concat([part, text]);
    }
  }
  writePart();
  return entries;
}

// Above the inline limit Copilot cannot run git itself, so it reads the same patches from files.
export function writeReviewPatches(context, dir) {
  const { repoRoot } = context;
  const diffArgs = ["diff", ...PATCH_OPTIONS];
  if (context.mode === "branch") {
    return writeSplitPatch(repoRoot, [...diffArgs, context.comparison.commitRange], dir, "branch");
  }

  const { untracked } = getWorkingTreeState(repoRoot);
  const untrackedEntries = writeUntrackedParts(repoRoot, untracked, dir);
  return [
    ...writeSplitPatch(repoRoot, [...diffArgs, "--cached"], dir, "staged"),
    ...writeSplitPatch(repoRoot, diffArgs, dir, "unstaged"),
    ...untrackedEntries
  ];
}

export function hasReviewChanges(cwd, target, repoRoot) {
  if (target.mode === "working-tree") {
    return getWorkingTreeState(cwd, repoRoot).isDirty;
  }
  const { commitRange } = buildBranchComparison(repoRoot, target.baseFullRef ?? target.baseRef);
  return gitChecked(repoRoot, ["diff", "--name-only", commitRange]).stdout !== "";
}

export function collectReviewContext(cwd, target, options = {}) {
  const repoRoot = options.repoRoot ?? getRepoRoot(cwd);
  const currentBranch = getCurrentBranch(repoRoot);
  const maxInlineFiles = normalizeMaxInlineFiles(options.maxInlineFiles);
  const maxInlineDiffBytes = normalizeMaxInlineDiffBytes(options.maxInlineDiffBytes);
  let details;
  let includeDiff;
  let diffBytes;
  let untrackedText;

  if (target.mode === "working-tree") {
    const state = getWorkingTreeState(repoRoot);
    diffBytes = measureCombinedGitOutputBytes(
      repoRoot,
      [
        ["diff", "--cached", ...PATCH_OPTIONS],
        ["diff", ...PATCH_OPTIONS]
      ],
      maxInlineDiffBytes
    );
    untrackedText = readUntrackedText(repoRoot, state.untracked, maxInlineDiffBytes - diffBytes);
    // Without the text, only the patch folder gives it to Copilot, so no option can keep the diff inline.
    includeDiff =
      untrackedText !== null &&
      (options.includeDiff ??
        (listUniqueFiles(state.staged, state.unstaged, state.untracked).length <= maxInlineFiles &&
          diffBytes <= maxInlineDiffBytes));
    details = collectWorkingTreeContext(repoRoot, state, { includeDiff, untrackedText });
  } else {
    const comparison = buildBranchComparison(repoRoot, target.baseFullRef ?? target.baseRef);
    const fileCount = gitChecked(repoRoot, ["diff", "--name-only", comparison.commitRange]).stdout.split("\n").filter(Boolean).length;
    diffBytes = measureGitOutputBytes(
      repoRoot,
      ["diff", ...PATCH_OPTIONS, comparison.commitRange],
      maxInlineDiffBytes
    );
    includeDiff = options.includeDiff ?? (fileCount <= maxInlineFiles && diffBytes <= maxInlineDiffBytes);
    details = collectBranchContext(repoRoot, target.baseRef, { includeDiff, comparison });
  }

  return {
    cwd: repoRoot,
    repoRoot,
    branch: currentBranch,
    // The copy leaves out baseFullRef, which is not enumerable.
    target: { ...target },
    fileCount: details.changedFiles.length,
    diffBytes,
    inputMode: includeDiff ? "inline-diff" : "self-collect",
    collectionGuidance: buildAdversarialCollectionGuidance({ includeDiff, untrackedText }),
    ...details
  };
}
