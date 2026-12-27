// Print the rejected-finding entries of a ticket's review round commits.
// Usage: node collect-rejected.mjs <issue number>
// Exit 0: the entries, as `rejected: <reviewer>: <finding>: <reason>` lines up to the next blank line
// (nothing when there are none). Exit 2: bad arguments (prints the usage line) or git failed (prints
// "git failed"). Exit 3, not a failure: the same list, with each entry that was in another form set
// into the right one; stderr names the commit and the line of each. From such an entry to the next blank
// line, an entry also ends at a record line, or at a list item that is less than two characters deeper
// than the line of the entry, and a blank line is printed there.
//
// Reads the same commits as REVIEW-LOOP.md "Code review round": the first-parent commits in
// origin/main..HEAD whose message matches `^\[#<n>\] Address review round [0-9]`.
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
if (args.length !== 1 || !/^[1-9]\d*$/.test(args[0])) {
  console.error("usage: node collect-rejected.mjs <issue number>");
  process.exit(2);
}
const issue = args[0];

let output;
try {
  output = execFileSync(
    "git",
    [
      // A signature check would print its text before a record and break the record split.
      "-c",
      "log.showSignature=false",
      "log",
      "--first-parent",
      `--grep=^\\[#${issue}\\] Address review round [0-9]`,
      "--format=%h%x00%s%x00%b%x1e",
      "origin/main..HEAD"
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }
  );
} catch (error) {
  console.error(`git failed: ${error.stderr?.trim() || error.message}`);
  process.exit(2);
}

const commits = output
  .split("\x1e")
  .filter((record) => record.trim() !== "")
  .map((record) => {
    const [sha, subject, ...body] = record.replace(/^\n/, "").split("\x00");
    return { sha, subject, lines: body.join("\x00").replace(/\r\n/g, "\n").split("\n") };
  });

// Round commits are never amended, so an entry behind a list marker or an indent is set right here.
const wrongForm = /^(?:\s+|\s*(?:[-*+]|\d+[.)])\s*)rejected:/i;
const problems = commits.flatMap((commit) =>
  commit.lines
    .filter((line) => wrongForm.test(line))
    .map((line) => `${commit.sha} "${commit.subject}": ${JSON.stringify(line)}`)
);
if (problems.length > 0) {
  console.error("collect-rejected: these lines hold an entry in another form:");
  for (const problem of problems) {
    console.error(`  ${problem}`);
  }
  console.error("Write each entry as `rejected: <reviewer>: <finding>: <reason>` at the start of a line.");
  process.exitCode = 3;
}

// `git log --format=%b` ends each body with a blank line, which ends its last entry.
// A list often has no blank lines, so after a wrong-form entry a record line ends the entry too, with any
// indent or list mark. So does a list item, but one that is two or more characters deeper than the line of
// the entry is a nested list of the entry and stays in it.
const recordLine = /^\s*(?:(?:[-*+]|\d+[.)])\s*)?(?:not applied|head moved|reviewed head|loop ended):/i;
const listItem = /^\s*(?:[-*+]|\d+[.)])\s/;
const indentOf = (line) => line.search(/\S/);
const printed = [];
for (const commit of commits) {
  let inEntry = false;
  let entryIndent = null; // the indent of the last entry; null until a wrong-form line, and after a blank line
  for (const raw of [...commit.lines, ""]) {
    if (raw === "") {
      entryIndent = null;
    } else if (wrongForm.test(raw)) {
      entryIndent = indentOf(raw);
    } else if (entryIndent !== null && raw.startsWith("rejected:")) {
      entryIndent = 0; // not null: an open item after this correct entry must still end it
    }
    const entryLine = raw.replace(wrongForm, "rejected:");
    const endsEntry =
      entryIndent !== null &&
      (recordLine.test(entryLine) || (listItem.test(entryLine) && indentOf(entryLine) < entryIndent + 2));
    const line = endsEntry ? "" : entryLine;
    if (line.startsWith("rejected:")) {
      inEntry = true;
    }
    if (inEntry) {
      printed.push(line);
    }
    if (line === "") {
      inEntry = false;
    }
  }
}
if (printed.length > 0) {
  process.stdout.write(`${printed.join("\n")}\n`);
}
