// Print an issue body with its met acceptance criteria ticked. Nothing else in the body changes.
// Usage: node tick-criteria.mjs <body file> <criteria file>
// The criteria file is a JSON list of {"text", "met", "reason"?}. An entry with "met": false needs a
// reason. A text matches when only its white space is different.
// It ticks only the `- [ ] ` lines between `## Acceptance criteria` and the next `## ` heading, outside
// code fences.
// Exit 0: the new body. Exit 1: the body is empty or has no such heading. Exit 2: bad arguments (prints
// the usage line), a file that cannot be read, or a list in another form. Exit 3: an open criterion is
// not in the list; stderr names each one. Only exit 0 prints on stdout.
import fs from "node:fs";

const oneSpaced = (text) => text.replace(/\s+/g, " ").trim();
const hasText = (value) => typeof value === "string" && value.trim() !== "";

function stop(code, message) {
  console.error(message);
  process.exit(code);
}

function read(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    return stop(2, `tick-criteria: ${error.message}`);
  }
}

function parseCriteria(text) {
  let list;
  try {
    list = JSON.parse(text);
  } catch (error) {
    stop(2, `tick-criteria: the criteria file is not JSON: ${error.message}`);
  }
  const isRight = (entry) => hasText(entry?.text) && (entry.met === true || (entry.met === false && hasText(entry.reason)));
  if (!Array.isArray(list) || !list.every(isRight)) {
    stop(2, 'tick-criteria: the criteria file must be a list of {"text", "met", "reason"}; "met": false needs a reason');
  }
  return list.map((entry) => ({ text: oneSpaced(entry.text), met: entry.met }));
}

// The open criteria of the section, each with the index of its line. Null when there is no section.
function openCriteria(lines) {
  let found = null;
  let inSection = false;
  let fence = null;
  let current = null;
  for (const [at, line] of lines.entries()) {
    if (fence !== null) {
      if (/^\s*(`+|~+)\s*$/.exec(line)?.[1].startsWith(fence)) {
        fence = null;
      }
      continue;
    }
    fence = /^\s*(`{3,}(?=[^`]*$)|~{3,})/.exec(line)?.[1] ?? null;
    if (line.startsWith("## ")) {
      inSection = /^## Acceptance criteria\s*$/.test(line);
      found ??= inSection ? [] : null;
    }
    if (inSection && line.startsWith("- [ ] ")) {
      current = { at, text: line.slice("- [ ] ".length) };
      found.push(current);
    } else if (current !== null && fence === null && /^\s+\S/.test(line)) {
      current.text += ` ${line}`;
    } else {
      current = null;
    }
  }
  return found?.map(({ at, text }) => ({ at, text: oneSpaced(text) })) ?? null;
}

const args = process.argv.slice(2);
if (args.length !== 2) {
  stop(2, "usage: node tick-criteria.mjs <body file> <criteria file>");
}
const body = read(args[0]);
const criteria = parseCriteria(read(args[1]));
if (body.trim() === "") {
  stop(1, "tick-criteria: the body is empty");
}
const lines = body.split("\n");
const open = openCriteria(lines);
if (open === null) {
  stop(1, "tick-criteria: the body has no heading `## Acceptance criteria`");
}

const judged = open.map(({ at, text }) => ({ at, text, entries: criteria.filter((entry) => entry.text === text) }));
const missing = judged.filter(({ entries }) => entries.length === 0);
if (missing.length > 0) {
  stop(3, ["tick-criteria: these open criteria are not in the list:", ...missing.map(({ text }) => `  ${text}`)].join("\n"));
}
for (const { at, entries } of judged) {
  if (entries.every((entry) => entry.met)) {
    lines[at] = lines[at].replace("- [ ]", "- [x]");
  }
}
process.stdout.write(lines.join("\n"));
