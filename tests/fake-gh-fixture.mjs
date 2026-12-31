import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { makeTempDir, run, writeExecutable } from "./helpers.mjs";

const isWindows = process.platform === "win32";

// Answers `gh api markdown` with the few parts of GitHub's Markdown that the review page needs: comments,
// code, links, images, headings and alert boxes. Every other line stays as it is, so raw HTML such as
// <details> goes through. Each request is added to FAKE_GH_LOG. FAKE_GH=logged-out fails as gh does with
// no login. FAKE_GH_SAVES names a file that is written by hand while gh runs.
const SOURCE = `"use strict";
const fs = require("node:fs");
const path = require("node:path");

function answer(args) {
  if (process.env.FAKE_GH === "logged-out") {
    fs.writeSync(2, "To get started with GitHub CLI, please run:  gh auth login\\n");
    return 4;
  }
  if (args.join(" ") !== "api markdown --hostname github.com --method POST --input -") {
    fs.writeSync(2, "fake gh: unexpected arguments: " + args.join(" ") + "\\n");
    return 1;
  }
  const request = JSON.parse(fs.readFileSync(0, "utf8"));
  fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify(request) + "\\n");
  if (process.env.FAKE_GH_SAVES) {
    fs.writeFileSync(process.env.FAKE_GH_SAVES, "Written by hand.\\n");
  }
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const kept = [];
  const keep = (html) => "\\0" + (kept.push(html) - 1) + "\\0";
  const html = request.text
    .replace(/(?<!\\\\)<!--[\\s\\S]*?(?:-->|$)/g, "")
    .replace(/^\`\`\`(\\w*)\\n([\\s\\S]*?)(?:^\`\`\`$|(?![\\s\\S]))/gm, (_, lang, code) =>
      keep('<div class="highlight highlight-source-' + lang + '"><pre>' + escape(code) + "</pre></div>"))
    .replace(/(?<!\\\\)\`([^\`\\n]+)\`/g, (_, code) => keep("<code>" + escape(code) + "</code>"))
    .replace(/\\\\([!-\\/:-@[-\`{-~])/g, (_, mark) => keep(escape(mark)))
    .replace(/(!?)\\[([^\\]\\n]*)\\]\\(([^)\\s]*)\\)/g, (_, image, label, href) =>
      image ? '<img src="' + escape(href) + '">' : '<a href="' + escape(href) + '">' + escape(label) + "</a>")
    .replace(/^(#{1,6}) (.*)$/gm, (_, level, text) => "<h" + level.length + ">" + text + "</h" + level.length + ">")
    .replace(/(?<!^>.*\\n)^> \\[!(note|tip|important|warning|caution)\\]\\n((?:>.*\\n?)+)/gim, (_, kind, body) =>
      '<div class="markdown-alert markdown-alert-' + kind.toLowerCase() + '"><p class="markdown-alert-title">' +
      kind[0].toUpperCase() + kind.slice(1).toLowerCase() + "</p>" + body.replace(/^> ?/gm, "") + "</div>\\n")
    .replace(/\\0(\\d+)\\0/g, (_, index) => kept[index]);
  let output = Buffer.from(html);
  while (output.length > 0) {
    output = output.subarray(fs.writeSync(1, output));
  }
  return 0;
}

// On Windows this file is loaded by every node process of the build; only gh.exe and git.exe are fakes.
if (process.platform !== "win32") {
  process.exit(answer(process.argv.slice(2)));
} else if (path.basename(process.execPath).toLowerCase() === "gh.exe") {
  process.exit(answer([process.argv[1] && path.basename(process.argv[1]), ...process.argv.slice(2)]));
} else if (path.basename(process.execPath).toLowerCase() === "git.exe") {
  fs.writeFileSync(path.join(path.dirname(process.execPath), "git-started"), "");
  process.exit(1);
}
`;

const linkOrCopy = (from, to) => {
  try {
    fs.linkSync(from, to);
  } catch {
    fs.copyFileSync(from, to);
  }
};

const folders = (process.env.PATH ?? "").split(path.delimiter).filter((entry) => path.isAbsolute(entry));

// Writes a `gh` into binDir. On Windows it must be an .exe, because the build starts no other file: it is
// node itself under that name, and NODE_OPTIONS makes it load the fake.
export function installFakeGh(binDir) {
  const script = path.join(binDir, "fake-gh.cjs");
  fs.writeFileSync(script, SOURCE);
  if (isWindows) {
    linkOrCopy(process.execPath, path.join(binDir, "gh.exe"));
  } else {
    writeExecutable(path.join(binDir, "gh"), `#!/bin/sh\nexec '${process.execPath}' '${script}' "$@"\n`);
  }
  return {
    FAKE_GH_LOG: path.join(binDir, "requests.jsonl"),
    ...(isWindows ? { NODE_OPTIONS: `--require "${script.replaceAll("\\", "/")}"` } : {})
  };
}

// Writes a `git` into binDir that fails, and returns the file that it makes when it starts. On Windows it
// needs the NODE_OPTIONS of installFakeGh.
export function installFakeGit(binDir) {
  const started = path.join(binDir, "git-started");
  if (isWindows) {
    linkOrCopy(process.execPath, path.join(binDir, "git.exe"));
  } else {
    writeExecutable(path.join(binDir, "git"), `#!/bin/sh\n: > '${started}'\nexit 1\n`);
  }
  return started;
}

// A PATH folder with node and nothing else.
export function folderWithNode() {
  const binDir = makeTempDir("path-with-node-");
  if (isWindows) {
    linkOrCopy(process.execPath, path.join(binDir, "node.exe"));
  } else {
    writeExecutable(path.join(binDir, "node"), `#!/bin/sh\nexec '${process.execPath}' "$@"\n`);
  }
  return binDir;
}

// PATH folders with git and node, and never with the real gh.
export function foldersWithoutGh() {
  if (isWindows) {
    return folders.filter((folder) => !fs.existsSync(path.join(folder, "gh.exe")));
  }
  const binDir = folderWithNode();
  const git = folders.map((folder) => path.join(folder, "git")).find((file) => fs.existsSync(file));
  writeExecutable(path.join(binDir, "git"), `#!/bin/sh\nexec '${git}' "$@"\n`);
  return [binDir];
}

export function envWithPath(entries, extra = {}) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== "PATH"));
  return { ...env, ...extra, PATH: entries.join(path.delimiter) };
}

// The absolute path of a Python that build.py can use, or undefined.
export function findPython() {
  // Not uv: it can download a Python, and tests use no network. The Windows Store python3 stub fails
  // this probe, and so does a Python older than 3.9.
  return ["python3", "python"]
    .map((name) => run(name, ["-c", "import sys; sys.exit(1) if sys.version_info < (3, 9) else print(sys.executable)"]))
    .find((result) => result.status === 0)
    ?.stdout.trim();
}
