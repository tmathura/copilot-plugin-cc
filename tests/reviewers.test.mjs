import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const ROOT = new URL("../", import.meta.url);
const COMMON = new URL(".claude/skills/workflow-common/", ROOT);
const reference = readFileSync(new URL("REFERENCE.md", COMMON), "utf8").replace(/\r\n/g, "\n");
const section = reference.split("\n## Reviewers\n")[1].split("\n## ")[0];
const online = section.indexOf("**Online reviewers**");

function files(text) {
  return [...text.matchAll(/^\|.*\| `(reviewers\/[\w-]+\.md)` \|/gm)].map((match) => match[1]);
}

function sections(kind) {
  const [, list] = section.match(new RegExp(`^- ${kind}: ([^.]+)\\.$`, "m"));
  return list.split(";").map((name) => name.replace(/\s+/g, " ").trim());
}

test("each reviewer file has exactly one row in the Reviewers tables, and each row has its file", () => {
  assert.ok(online > 0);
  const onDisk = readdirSync(new URL("reviewers/", COMMON)).map((name) => `reviewers/${name}`);
  assert.deepEqual(files(section).sort(), onDisk.sort());
});

test("each reviewer file has the fixed sections in order, each with text, and names only paths that exist", () => {
  for (const [kind, rows] of [
    ["Local", files(section.slice(0, online))],
    ["Online", files(section.slice(online))]
  ]) {
    assert.ok(rows.length > 0, kind);
    for (const file of rows) {
      const text = readFileSync(new URL(file, COMMON), "utf8").replace(/\r\n/g, "\n");
      const parts = text.split(/^## /m).slice(1);
      assert.deepEqual(parts.map((part) => part.split("\n")[0]), sections(kind), file);
      for (const part of parts) {
        assert.ok(part.split("\n").slice(1).join("").trim(), `${file}: empty section ${part.split("\n")[0]}`);
      }
      for (const [, path] of parts.at(-1).matchAll(/`((?:\.claude|\.specify|docs|tests|scripts|plugins)\/[^`]+)`/g)) {
        assert.ok(existsSync(new URL(path, ROOT)), `${file}: missing ${path}`);
      }
    }
  }
});
