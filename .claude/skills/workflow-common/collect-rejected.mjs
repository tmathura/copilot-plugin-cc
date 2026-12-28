// Print the findings that a ticket's review round commits settled: do not raise them again.
// Usage: node collect-rejected.mjs <issue number>
// A body whose first line starts with `Code review round <k> (` is in the form of REVIEW-LOOP.md "The
// record of a round": its entries are the `rejected:` and `repeat:` lines, and the
// `not applied: <name>: <finding>: the owner's choice` lines, one line each. Any other body is in the old
// form: its entries are the `rejected: <reviewer>: <finding>: <reason>` lines, each up to the next blank line.
// Exit 0: the entries (nothing when there are none). Exit 2: bad
// arguments (prints the usage line) or git failed (prints "git failed"). Exit 3, not a failure: the
// same list, with each entry that was in another form set into the right one; stderr names the
// commit and the line of each.
// In the old form, from an entry in another form to the next blank line, an entry also ends at any list
// item or record line, and a blank line is printed there. This cuts a nested list too: a shorter reason is
// safer than an open finding printed as rejected.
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

// Round commits are never amended, so an entry behind a list marker or an indent is set right here.
const makeForm = (entry, hint) => ({
  entry: new RegExp(`^(?:${entry})`),
  wrong: new RegExp(`^(?:\\s+|\\s*(?:[-*+]|\\d+[.)])\\s*)(${entry})`, "i"),
  hint
});
const oldForm = makeForm(
  "rejected:",
  "Write each entry as `rejected: <reviewer>: <finding>: <reason>` at the start of a line."
);
// The two fields before `the owner's choice` hold no `: `: an open line can end with the same words.
const newForm = makeForm(
  "rejected:|repeat:|not applied:(?=(?: (?:(?!: ).)+:){2} the owner's choice\\s*$)",
  'Write each entry at the start of a line, in the form of REVIEW-LOOP.md "The record of a round".'
);

const commits = output
  .split("\x1e")
  .filter((record) => record.trim() !== "")
  .map((record) => {
    const [sha, subject, ...body] = record.replace(/^\n/, "").split("\x00");
    const lines = body.join("\x00").replace(/\r\n/g, "\n").split("\n");
    return { sha, subject, lines, form: /^Code review round \d+ \(/.test(lines[0]) ? newForm : oldForm };
  });

const problems = commits.flatMap(({ sha, subject, lines, form }) =>
  lines
    .filter((line) => form.wrong.test(line))
    .map((line) => ({ text: `${sha} "${subject}": ${JSON.stringify(line)}`, hint: form.hint }))
);
if (problems.length > 0) {
  console.error("collect-rejected: these lines hold an entry in another form:");
  for (const problem of problems) {
    console.error(`  ${problem.text}`);
  }
  for (const hint of new Set(problems.map((problem) => problem.hint))) {
    console.error(hint);
  }
  process.exitCode = 3;
}

// `git log --format=%b` ends each body with a blank line, which ends its last entry.
// In the old form a list often has no blank lines, so after a wrong-form entry a list item or a record line
// ends the entry too, at any indent. A nested list is cut on purpose: it can not be told from an open finding.
const recordLine = /^\s*(?:(?:[-*+]|\d+[.)])\s*)?(?:fixed|not applied|head moved|reviewed head|loop ended):/i;
const listItem = /^\s*(?:[-*+]|\d+[.)])\s/;
const printed = [];
for (const { lines, form } of commits) {
  let inEntry = false;
  let setRight = false;
  // An entry of the new form is one line, so a blank line after each line ends it there.
  for (const raw of form === newForm ? lines.flatMap((line) => [line, ""]) : [...lines, ""]) {
    setRight = raw !== "" && (setRight || form.wrong.test(raw));
    let entryLine = raw.replace(form.wrong, (match, entry) => entry.toLowerCase());
    if (form.wrong.test(raw)) {
      // Only the prefix and the closing words are set in lower case, never the finding.
      entryLine = entryLine.replace(/^(not applied:.*)the owner's choice(?=\s*$)/i, "$1the owner's choice");
    }
    const isEntry = form.entry.test(entryLine);
    const endsEntry = setRight && !isEntry && (listItem.test(entryLine) || recordLine.test(entryLine));
    const line = endsEntry ? "" : entryLine;
    if (isEntry) {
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
