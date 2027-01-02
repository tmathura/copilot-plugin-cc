// Keep the history of each change in the repo ("History" in docs/development.md).
// Usage: node scripts/history.mjs <command>
//   export [--full] [--finds <path>] [--acknowledged <path>] [--terms <path>] [--export-base <ref>]
//          read GitHub, write the raw copies under docs/history/github/, then build; it reads the
//          comments and reviews of the changed items only, or of all with --full or --export-base
//   build  write the entries and the generated pages from the raw copies (no network)
//   check [--terms <path>]
//          fail when a page is stale, an entry is malformed, a link is dead or text is sensitive
//   scan [--terms <path>] <file>...
//          the sensitive-text check for any file
// Exit 0: done. Exit 1: `check` or `scan` found something. Exit 2: bad arguments, or a read or
// write failed (run the command again to finish a write that stopped). Exit 4: `export` found a
// secret that is public on GitHub and wrote no history file. Exit 5: `export --export-base`
// found a change that the command did not generate.
import { isUtf8 } from "node:buffer";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = "tmathura/copilot-plugin-cc";
const OWNER = REPO.split("/")[0];
const HISTORY = "docs/history";
const RAW = `${HISTORY}/github`;
const DECISIONS = "docs/decisions";
const TYPE_LABELS = ["bug", "enhancement", "documentation"];

export const HEADER_MARK = "<!-- header: `npm run history` rewrites the lines down to the next marker -->";
export const FIELDS_MARK = "<!-- fields: `npm run history` fills a field only while it holds generated text -->";
export const NOT_RECORDED = "not recorded";
// Each entry field, and the sections of the PR body that hold it.
export const FIELDS = [
  ["What changed", ["Change"]],
  ["Why", ["Problem", "Change"]],
  ["Options dropped", ["Plan comparison"]],
  ["What was checked", ["Testing"]],
  ["Review result", ["Review rounds"]],
  ["Left open", ["State"]]
];

// ---------------------------------------------------------------------------------------------
// Sensitive text

// One `name=value` of a cookie header. Text in quotes or in brackets (a `[removed: ...]`
// marker, a placeholder such as `[my id]`) is part of the value also when it holds a space.
// A name, a quoted part and a bracket part have at most 200 characters each, so a long run of
// text with no `=`, or many `"` or `[` with no end, costs little time.
const COOKIE_PAIR = /([^\s=;,]{1,200})=((?:"[^"\n]{0,200}"|\[[^\]\n]{0,200}\]|[^\s;])*)/g;
// The attributes of a cookie in a `Set-Cookie` header. They are no secret.
const COOKIE_ATTRIBUTE = /^(?:Expires|Max-Age|Domain|Path|SameSite|Priority)$/i;

// It needs a letter and a digit, because a UUID of digits only is a sample or an empty id.
const UUID = /(?=[\d-]{0,35}[a-f])(?=[a-f-]{0,35}\d)[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}/gi;
// In a made-up sample each letter and each digit is the same as the one before, the next one, or a
// start again (`abc123def456`, `a1b2c3a1b2c3`).
const inOrder = (chars, starts) =>
  [...chars].every((char, at) => at === 0 || starts.includes(char) || [0, 1].includes(char.charCodeAt() - chars.charCodeAt(at - 1)));
const isSample = (part) => inOrder(part.toLowerCase().replace(/[^a-z]/g, ""), "a") && inOrder(part.replace(/\D/g, ""), "01");
const isOneCaseRandom = (part) =>
  part.length >= 12 && /^(?:[a-z\d]+|[A-Z\d]+)$/.test(part) && /[a-z]/i.test(part) && part.match(/\d+/g)?.length > 2 && !isSample(part);
const isMixedCase = (part) => /[a-z]/.test(part) && /[A-Z]/.test(part) && /\d/.test(part) && !isSample(part);
// How often a new piece of the text starts, from 0 (never) to 1 (at each character).
const changeRate = (part, pieces) => (part.match(pieces).length - 1) / (part.length - 1);
// A name in code has a small letter, a capital and a digit too (`base64ToUtf8String`), but it is mostly made
// of short words with a vowel. A random value is not.
const isMostlyWords = (part) => {
  const words = part.match(/[A-Z]?[a-z]{2,}|[A-Z]{3,}/g) ?? [];
  return words.filter((word) => word.length > 2 && /[aeiou]/i.test(word)).join("").length / part.length >= 0.4;
};
const hasFewWords = (part) =>
  part.length >= 14 && !isMostlyWords(part) && changeRate(part, /[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+/g) >= 0.3;
// In a path or a link, a UUID or a hash is the name of a file or a commit. A written `\n`, `\r` or `\t` makes no path,
// but `keys\new.pem` is one, because it ends as a file name.
const PATH = /\/|\\[^\\nrt]|(?<![A-Za-z])[A-Za-z]:\\|%2[Ff]/;
const FILE_END = /\.[A-Za-z][A-Za-z\d]{0,9}$/;
// A written line break or tab with a next field after it (`KEY=<hash>\nURL=https://x.io`). After a folder it is the
// start of a folder name (`C:\data\run=1`). The limit keeps a long value fast.
const NEXT_FIELD = /(?<!(?:\\[^\\nrt]|(?<![A-Za-z])[A-Za-z]:\\)[^]{0,200})\\[nrt](?=[\w.-]+=)/;
// A long one is also read with a letter or a digit next to it (`v<hash>`).
const FILE_ID = /(?:[\da-f]-?){32,}|(?<![A-Za-z\d])[\da-f]+(?![A-Za-z\d])/gi;
// The new key entry reads more names than the first one, and code uses them a lot, so the value has to look
// random. Some random values look like a name in code and are missed: about one in five of 16 random bytes in base64
// or of 20 letters and digits, and about one in forty of 32 bytes. A marker of this script does not cut a path, and it
// adds no letter to a value. A value in the query of a link or in a connection string is no part of a path.
const looksRandom = (text) =>
  text
    .replace(OWN_MARKER, "_")
    .split(/\\*[\s"'`<>()[\]{}?&;,|]+/)
    .flatMap((piece) => (PATH.test(piece) ? piece.split(NEXT_FIELD) : piece))
    .some((piece) => {
      // When only its end makes it a path, the text before the last backslash can be a value (`<hash>\nexample.com`).
      const from = PATH.test(piece) ? 0 : FILE_END.test(piece) ? piece.lastIndexOf("\\") : -1;
      const rest = from < 0 ? piece : piece.slice(0, from) + piece.slice(from).replace(FILE_ID, "");
      return (
        (rest.match(UUID) ?? []).some((id) => !isSample(id)) ||
        rest.split(/[^\w!^/+#@%~-]+/).some((run) => {
          // A random value can have marks in it, so its parts are also read as one. A list of short codes
          // (`RS256/ES256`) has no part that looks random itself. But it has no `!` or `^`.
          const joined = run.replace(/[^A-Za-z\d]/g, "");
          const isOne =
            (/[!^]/.test(run) && !run.includes("/")) ||
            run.split(/[^A-Za-z\d]+/).some((part) => part.length >= 7 && isMixedCase(part) && !isMostlyWords(part));
          return (
            (isOne && isMixedCase(joined) && hasFewWords(joined)) ||
            run.split(/[^A-Za-z\d!^]+/).some(
              (part) =>
                isOneCaseRandom(part) ||
                (isMixedCase(part) &&
                  // A mark at the end can be the end of a sentence.
                  ((part.length >= 12 && /[!^][A-Za-z\d]/.test(part)) ||
                    hasFewWords(part) ||
                    (part.length >= 24 && changeRate(part, /[a-z]+|[A-Z]+|\d+/g) >= 0.45)))
            )
          );
        })
      );
    });

// What can stand around the scheme of an authorization header, also in a table, in HTML and in code. The
// limits keep a long line fast. A line can end only before or after a tag: the look around is one group,
// so a line break matches in one way only.
const MARK = /[ \t\u00a0"'`*_\\[\]]|&(?:nbsp|#(?:32|160|x20|xa0));|(?=(?<=>\s{0,100})|\s{1,100}<)[\r\n]/.source;
const SEPARATOR = /[|:=,>]|<[^<>]{0,100}>/.source;
const HEADER = `(?<![A-Za-z0-9])authorization(?:${MARK}){0,100}(?:${SEPARATOR})(?:${MARK}|${SEPARATOR}){0,100}`;
// What stands between the scheme and its value. After the end of a row or a block, the text is no value of it.
const GAP = `(?:${MARK}|(?!</(?:tr|p|li|div|table|h[1-6])\\b)(?:${SEPARATOR})){1,100}`;

// The parts of the pattern for a key name with a value that looks random. The limits for marks and spaces (up to 6 marks
// after a name, up to 20 spaces before each) keep a long line with many key names fast. More marks or spaces are missed.
const KEY_NAME = /(?:password|passwd|secret|(?<!PublicKey)token|(?:api|private|access|secret)[_-]?key)(?<!\[removed: [^\]\n]{0,40})/.source;
// The marks that close the name. An end tag (`</b>`) is one too, but not the `>` of `token >= x` or `token >> x`.
const NAME_END = /(?:[ \t]{0,20}(?:(?!(?<=[ \t])>[>=])["'`*_>)\]}\\]|<\/[a-z]\w{0,9}>)){0,6}[ \t]*/.source;
// A type before the sign (`token?: string | null =`). Before a value in quotes each name counts, but not a label for a
// hash or an id (`token: trace_id = "<hash>"`), so a type that ends in such a word (`Guid`) is missed. A mark or a short
// word can stand around it (`&'static str`, `*string`, `String?`). The value itself can stand there
// (`token: <value> = "x"`), so it is a group.
// Another name than `string` and `str` needs a space before the `=`: a log field (`token: session="<hash>"`) has none.
// Before any other value only `string` and `str` count, because `token: text=<hash>` looks the same.
const UNION = /(?:[ \t]?\|[ \t]?[\w.<>[\]]{1,40}){0,3}/.source;
const LABEL_END = /(?:commit|sha\d*|hash|id|rev|ref|md5|digest|checksum|etag|version|fingerprint)/.source;
const LABEL = `[\\w.<>[\\]]{0,40}${LABEL_END}(?![\\w.<>[\\]])`;
const QUOTED_TYPE = `(?:\\*|&(?:'[a-z]\\w{0,20}[ \\t]{1,4})?)?(?!${LABEL})([a-z][\\w.<>[\\]]{0,40}${UNION})\\??(?=[ \\t]{1,20}=[ \\t*_\\\\([{]{0,100}["'\`])`;
const TYPE = `\\??:[ \\t]{0,20}(?:${QUOTED_TYPE}|(?:string|str)${UNION})[ \\t]{0,20}=(?![=>])`;
// The start of a text block in YAML, down to its first line. A comment can stand after the sign, and up to 10 empty
// lines before that line. After an empty block that line is the next key. Only the first line is read, so a value on a
// later line is missed. A private key over more lines has its own pattern.
const TEXT_BLOCK = /:[ \t]{0,20}[|>](?:[+-]\d?|\d[+-]?)?[ \t]{0,20}(?:(?<=[ \t])#[^\r\n]{0,200})?\r?\n(?:[ \t]{0,100}\r?\n){0,10}[ \t]{1,100}(?![ \t]|\S*[ \t]{0,20}:(?:\s|$))/.source;
// The `>` of a tag (`<token>`) is a sign too, but not a `>` after a space with no `<` before the name (`if (token > x)`),
// and not the end of an end tag after the name (`<b>token</b> x`). The value has to follow directly: after a space or
// a closing mark, the tag is a placeholder or a type (`--auth <token> <hash>`). It is none when one value and then an end
// tag follow, unless it is an end tag itself or stands in marks of its own (`**<token>**`).
const TAG_END = `(?<=[^ \\t]>|<[\\w.:-]{1,60}[ \\t]{1,20}>)(?<!</(?!\\w{0,9}${KEY_NAME}>)[a-z]\\w{0,9}>)(?:(?!_{0,6}[ \\t"'\`*)\\]}>\\\\])|(?<!</[\\w.:-]{1,60}[ \\t]{0,20}>)(?!(?<=["'\`*_]<[\\w.:-]{1,60}[ \\t]{0,20}>)["'\`*_])(?=[ \\t]{0,100}[^\\s<>]{1,4500}[ \\t]{0,100}</[\\w.:-]{0,60}${KEY_NAME}>))`;
const SIGN = `(?:${TYPE}|${TEXT_BLOCK}|:=|=>|[=:]|${TAG_END})[ \\t]{0,100}(?:[*_\\\\][ \\t]{0,100}){0,6}`;
// The limit of a text in quotes. `findSensitive` extends a longer one to its closing quote, but judges only the run of
// characters at its start.
const QUOTED = /(?:[([{][ \t]{0,20}){0,2}(?:(?<!\\)"((?:[^"\\\n]|\\[^\n]){0,3000})"|(?<!\\)'((?:[^'\\\n]|\\[^\n]){0,3000})')/.source;
// The text of a Markdown link (`[<hash>](address)`, `[<hash>][name]`) is no value, also in quotes.
const NO_LINK = /(?!(?:[$({][ \t]{0,20}){0,2}\[[^\]\n]{0,1000}\][([])/.source;
const OPENING = /["'`]?[$({[]{0,3}(?:(?<=["'`$({[])[ \t]{1,20})?/.source;
// The next field of a query (`&name=x`, `&name[x]=y`) or a common entity of HTML (`&amp;`, `&#38;`). With no value after
// the `=`, or with another name before the `;`, it can be the end of a secret.
const NEXT = /&(?:[\w.%[\]-]{1,40}=(?=[\w+/@#%~$[{-])|(?:amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#x[\da-f]{1,6});)/.source;
// A value goes on after a `&`, `*` or `$`, but not into such a next part or a hex number in code (`flags&0x9e37`).
const VALUE_CHAR = `(?:[\\w+/!@#%^~-]|(?!${NEXT})[&*$](?=[\\w+/!@#%^~-])(?!0x[\\da-f]))`;
// A short first part of a value: some letters and a dot (`hvs.<value>`), or the number of a bot and a colon.
const SHORT_PART = /(?:[\w-]{1,11}\.|(?<!\d)\d{8,10}:)/.source;
// A label for a hash or an id (`sha.<hash>`) and the host of a link (`x.io/<id>`) are no such part. Missed on purpose:
// more than one short part, a part that ends in a label (`android.`), a value that starts with a few letters and a `/`,
// and a last part that looks like a file ending.
const SHORT_START = `(?:(?![\\w-]{0,11}${LABEL_END}\\.)(${SHORT_PART})(?![a-z]{2,10}/))?`;
// A host name with a path or a port after it. A random value nearly always has a capital, so a host name with one is
// not left out.
const HOST = /^[a-z\d.-]+\.[a-z]{2,24}(?:\/|:\d)/;
// It is no call.
const UNQUOTED = `${SHORT_START}(${VALUE_CHAR}{12,}={0,2})(?![\\w+/!@#%^~-]|=*\\()`;
const AFTER_DOTS = `${/((?:\.[\w+/!@#%^~-]+(?![\w+/!@#%^~(-]))*(?:\\[^\s"'`<>,;|(){}[\]]|:\d{1,5}(?:\/|(?!\w)))?)/.source}(?:(?!${NEXT})[^\\s"'\`<>,;|(){}[\\]]){0,4500}`;

// The parts of the pattern for a home folder. WSL has the drives of Windows under /mnt, and Windows has the files of
// WSL under \\wsl$ or \\wsl.localhost. A separator can be doubled, as in a path inside JSON text or a log.
// A run of separators is read only from the first one that can start a path: else a long run costs a lot of time.
const SLASHES = /(?<!(?:^|[^\w.])[\\/])[\\/]+/.source;
const WSL = /(?:[Ww][Ss][Ll](?:\$|\.[Ll][Oo][Cc][Aa][Ll][Hh][Oo][Ss][Tt])[\\/]+[\w.-]+[\\/]+)?/.source;
const MOUNT = `${WSL}(?:(?:mnt[\\\\/]+)?[a-z][\\\\/]+)?`;
const DRIVE_USERS = `(?:[A-Za-z]:|${SLASHES}${WSL}(?:mnt[\\\\/]+[a-z]|c))[\\\\/]+users`;
// Before a second home folder (`c:/users//home/<name>`) a small `users` is no find, because the name is in that one.
const SECOND_HOME = `[\\\\/]+(?:(?<=[\\\\/]{2})${MOUNT}|[A-Za-z]:[\\\\/]+)(?:Users|home)[\\\\/]`;

// In code, a string can end after the `=` or `:` of a key name (`"name=" + other`). Then its closing
// quote reads as the opening quote of a value that starts with one of these.
const AFTER_STRING = /^[\s.,;:)\]}+|&?=<>/*%"'\\-]/;

// A secret stops an export, because it is already public. A private detail is only replaced.
// `trim` cuts a match to the part that is the find. A match with an empty `rest` is no find: `rest` is optional so that
// the search goes on after a long run of characters, and does not read it again from each character in it.
// An entry with `ok` is searched after the others: `ok` judges the match in place of `allowed`, and gives the number of
// the group that holds the value, or 0 when it is no find. `stop` is what ends a value that is longer than the limit in its pattern.
export const PATTERNS = [
  // The whole block, so the key itself is replaced and its hash names this one key. A block with
  // no end line is taken to the end of the text: a key line can have any form (indented, quoted,
  // cut), so nothing after the first line is safe to keep.
  {
    kind: "private key",
    group: "secret",
    re: /-----BEGIN [A-Z ]*PRIVATE KEY-----(?:(?:(?!-----BEGIN )[\s\S])*?-----END [A-Z ]*PRIVATE KEY-----|[\s\S]*)/g
  },
  { kind: "Anthropic key", group: "secret", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/g },
  { kind: "OpenAI key", group: "secret", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/g },
  { kind: "GitHub token", group: "secret", re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/g },
  { kind: "AWS key id", group: "secret", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { kind: "Google key", group: "secret", re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { kind: "Slack token", group: "secret", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/g },
  { kind: "JWT", group: "secret", re: /\beyJ[A-Za-z0-9_-]{10,}(?<rest>\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})?/g },
  { kind: "URL with a password", group: "secret", re: /\b[a-z][a-z0-9+.-]*(?<rest>:\/\/[^\s/:@]+:[^\s/@]+@)?/gi },
  {
    kind: "signed URL",
    group: "secret",
    re: /[?&](?:X-Amz-Signature|X-Amz-Credential|X-Goog-Signature|Signature|sig|token|jwt|access_token)=[A-Za-z0-9%._+/-]{16,}/g
  },
  // The header to the end of the line of its first pair (the pair can start on a later line,
  // as in a pasted block), cut after its last `name=value`. `allowed` then looks at each value in it, so a short value, a
  // placeholder or an attribute does not hide a long value after it, and the find replaces
  // all of them.
  {
    kind: "cookie",
    group: "secret",
    re: /\b(?:Set-)?Cookie:\s*[^\n]*/gi,
    trim: (value) => {
      let end = value.indexOf(":") + 1;
      for (const pair of value.matchAll(COOKIE_PAIR)) {
        end = pair.index + pair[0].length;
      }
      return value.slice(0, end);
    }
  },
  // A value stops at a `[removed:` marker, so `Pwd=[removed: phone number]` in text that was
  // cleaned before is not read as a value. Any other `[` is part of the value. A value that
  // starts with `$` or `{` is a template (`Pwd=${DB_PASSWORD}`); one of them later is a character
  // of the value.
  {
    kind: "connection string",
    group: "secret",
    re: /\b(?:Password|Pwd|AccountKey|SharedAccessKey)=(?![${])(?:(?!\[removed:)[^;\s"'`<>]){6,}/gi
  },
  // A name can have a part before it with `_` (`COPILOT_PROVIDER_API_KEY`), and `_` is a word
  // character, so the name starts after any character that is not a letter or a digit.
  {
    kind: "password or key value",
    group: "secret",
    // A quoted value runs to its closing quote, spaces and escaped quotes too (or, when no quote
    // closes it that way, to the next quote: a `\` before the end is then a plain character, as
    // in a shell). An unquoted one starts and ends with a
    // character that is no punctuation, so a template (`${PASSWORD}`) and the comma after a word
    // in prose are not part of it; punctuation inside it is (`ab$cd,efgh`).
    re: /(?<![A-Za-z0-9])(?:password|passwd|secret[_-]?(?:access[_-]?)?key|secret|api[_-]?key|access[_-]?token|auth[_-]?token|bearer[_-]?token|client[_-]?secret|[A-Za-z0-9]+_token)["']?\s*[=:]\s*(?:"(?:[^"\\\n]|\\.){8,}"|'(?:[^'\\\n]|\\.){8,}'|"[^"\n]{8,}"|'[^'\n]{8,}'|["']?[^\s"'`<>${}[\]()|,;][^\s"'`<>]{6,}[^\s"'`<>${}[\]()|,;])/gi
  },
  // The token of an `Authorization: Bearer` header. A bare `token` name is no pattern here:
  // code names a variable that way, so an entry below reads it and judges the value. A lowercase
  // `bearer` counts only after an `authorization` name, as in prose it is a plain word.
  { kind: "bearer token", group: "secret", re: /(?:\bBearer|\bBEARER|\b(?:[Aa]uthorization|AUTHORIZATION)["']?[ \t]*[:=][ \t]*["']?bearer)[ \t]+[A-Za-z0-9._~+/-]{16,}=*/g },
  // The entries with `ok`: more names, signs and schemes than the ones above. A value of short parts or of words is left out,
  // because names in code and prose look the same.
  // The name can be the end of another one (`dbPassword`, `my-token`). A text in quotes is read whole, so a
  // space or a dot in it hides nothing. Any other value is no call, and it ends before a next field.
  // The parts after its dots are read too (`name.<value>`), but not the name of a call. The backslash or the port
  // after them is read with them, so that `looksRandom` sees a path (`name.<hash>\keys`, `host.<hash>:8443/app`).
  // A name inside a marker of this script is no key, and a PublicKeyToken is the public id of a .NET library.
  // An escaped quote opens no such text: in JSON inside JSON that text would hold the next fields too.
  // The limit at the end keeps a long line with many key names fast. Values can be lined up in a column, so many
  // spaces can stand before one.
  // A value in the query of a link with no quotes (`token: https://x.io/a?code=<value>`) is left out: an id there
  // (`trace_id=<hash>`) looks the same. A query field that has a key name itself is found.
  {
    kind: "password or key value",
    group: "secret",
    re: new RegExp(`${KEY_NAME}${NAME_END}${SIGN}${NO_LINK}(?:${QUOTED}|${OPENING}${UNQUOTED}${AFTER_DOTS})`, "dgi"),
    stop: new RegExp(`[\\s"'\`<>,;|(){}[\\]]|${NEXT}`, "gi"),
    ok: ([, type = "", double, single, short, plain, after]) => {
      if (looksRandom(type)) {
        return 1;
      }
      if (short) {
        // A hash, a UUID, a file name (`main.<hash>.js`) and a host name (`www.<id>.com/x`) after a short part look the
        // same as a value, so they are left out.
        const text = plain + after;
        return !FILE_END.test(text.replace(/:\d+$/, "")) && !HOST.test(short + text) && looksRandom(text.replace(FILE_ID, "")) ? 5 : 0;
      }
      if (plain) {
        if (!looksRandom(plain) && HOST.test(plain + after)) {
          return 0;
        }
        // The parts between `&`, `*` and `$` are judged alone, so a value with only short parts is missed: as one, code such
        // as `a*b*c*d` or `$ONE$TWO` would be a find. A path after a mark makes no path of the text before it.
        // In quotes `$` is not joined, because there it starts the name of a variable in code.
        return [plain, plain.split(/[*$]/, 1)[0], plain + after].some((text) => looksRandom(text)) ? 5 : 0;
      }
      const text = double ?? single;
      // After a string that ends at the name, only the run directly after the quote counts.
      // The marker of a home folder path stands for text that began like that.
      const code = AFTER_STRING.test(text) || /^\\?\[removed: home folder path/.test(text);
      const found =
        looksRandom(code ? text.trimStart().match(/^[^\s"'`<>${}[\]()|,;]*/)[0] : text) ||
        // Text with only the characters of a password is no code, so its short parts are also read as one,
        // but not when it is mostly words, or when each part is a word or a short code (`RS256&ES256`).
        (/^[\w+!@#%^~.&*-]+$/.test(text) &&
          text.split(/[^A-Za-z\d]+/).some((part) => part && !/^(?:(?:[A-Z]?[a-z]+|[A-Z]+)\d*[A-Za-z]?|\d+)$/.test(part)) &&
          !isMostlyWords(text.replace(/[^A-Za-z\d]/g, "")) &&
          looksRandom(text.replace(/[&*]/g, "!")));
      return found ? (double === undefined ? 3 : 2) : 0;
    }
  },
  // The header in a table, in HTML or in a hash. A header name with no sign after it (`authorization token <value>`) is left
  // out, because prose is written like that.
  {
    kind: "bearer token",
    group: "secret",
    re: new RegExp(`${HEADER}(?:bearer|token)${GAP}([A-Za-z0-9._~+/-]{16,}=*)`, "dgi"),
    ok: (match) => Number(looksRandom(match[1]))
  },
  {
    kind: "password or key value",
    group: "secret",
    re: new RegExp(`${HEADER}basic${GAP}([A-Za-z0-9+/]{4,}={0,2})(?![A-Za-z0-9+/=])`, "dgi"),
    // Prose and words in code can read as base64, but not as base64 of a name, a colon and a password.
    // A token of Azure DevOps has no name before the colon, and a key can be the name with no password. A number
    // and a short code can read as a name, a colon and a sign or two. The text of `echo` ends with a line break.
    ok: (match) => {
      const bytes = Buffer.from(match[1], "base64");
      // Old programs write the text in Latin-1. Of its signs only the letters count: with the others, words such as
      // `textOverflow` read as a login.
      const text = bytes.toString(isUtf8(bytes) ? "utf8" : "latin1");
      if (!isUtf8(bytes) && !/^[ -~\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff]*(?:\r?\n)?$/.test(text)) {
        return 0;
      }
      const isLogin = /^(?:[^\p{C}:]+:(?:[^\p{L}\p{N}\p{C}]*[\p{L}\p{N}]\P{C}*|\P{C}{4,})|[^\p{C}:]{16,}:|:\P{C}{8,})(?:\r?\n)?$/u.test(text);
      return Number(isLogin && /\D/.test(match[1]) && bytes.toString("base64") === match[1]);
    }
  },
  { kind: "email address", group: "private", re: /[A-Za-z0-9._%+-]+(?<rest>@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})?/g },
  { kind: "phone number", group: "private", re: /(?<![\w+])\+\d[\d ().-]{7,}\d/g },
  {
    kind: "home folder path",
    group: "private",
    // A small `users` counts only after a drive (`C:`, `/mnt/c`, `/c`). `/users/<name>` with no drive, or after another
    // letter (`/v/users/list`), is left out, because it is the usual form of a web address.
    re: new RegExp(
      `(?<![\\w.])(?:(?:[A-Za-z]:[\\\\/]+|${SLASHES}${MOUNT})(?:Users|home)|${DRIVE_USERS}(?!${SECOND_HOME}))[\\\\/]+[^\\\\/\\s"'\`<>:|*?()[\\]{},;]+`,
      "g"
    )
  }
];

// GitHub's own addresses, not a person's address at GitHub.
const ALLOWED_EMAIL = /@(?:users\.noreply\.github\.com|example\.(?:com|org|net))$|^(?:noreply|git|actions?)@github\.com$|^noreply@anthropic\.com$/i;
const GENERIC_HOME = /[\\/](?:runner|runneradmin|you|user|username|name|me|public|default|shared)$/i;

// `next` is the character of the text right after the value.
function allowed(kind, value, next = "") {
  // A value that is only a bracket placeholder, as in docs: `Password=[your-password]`, or a
  // Markdown link `[key](url)`. A value with more text than that is still a find.
  // The bracket must be the whole value, right after the name, and hold plain words only.
  const PLACEHOLDER = /^\[[A-Za-z][A-Za-z _-]*\](?:\([^)]*\))?$/;
  if (kind === "connection string" && PLACEHOLDER.test(value.slice(value.indexOf("=") + 1))) {
    return true;
  }
  if (kind === "cookie") {
    // Each value is looked at. In a `Set-Cookie` header the first pair is the cookie; a pair
    // after it with the name of an attribute (`Max-Age`, `Domain`) is no secret. A pair after a
    // comma starts another cookie, and an attribute value with a `=` in it can hold one (two
    // headers joined with no space: `Path=/,session=...`), so neither counts as an attribute.
    const set = /^Set-/i.test(value);
    let first = true;
    for (const pair of value.matchAll(COOKIE_PAIR)) {
      const cookie = first || value.slice(0, pair.index).trimEnd().endsWith(",");
      const attribute = set && !cookie && COOKIE_ATTRIBUTE.test(pair[1]) && !pair[2].includes("=");
      first = false;
      // A value counts without its `[removed: ...]` markers, and needs 8 characters to be a
      // find. A placeholder can be in quotes.
      const text = pair[2].replace(/\[removed: [^\]\n]*\]/g, "");
      if (!attribute && text.length >= 8 && !PLACEHOLDER.test(text.replace(/^"(.*)"$/, "$1"))) {
        return false;
      }
    }
    return true;
  }
  if (kind === "email address") {
    return ALLOWED_EMAIL.test(value);
  }
  if (kind === "phone number") {
    const digits = value.replace(/\D/g, "").length;
    return digits < 9 || digits > 15;
  }
  if (kind === "home folder path") {
    return GENERIC_HOME.test(value);
  }
  if (kind === "password or key value") {
    // Prose ("the secret: something") and code (`secret = path.join(...)`) are common. After a
    // colon, and after an equals sign with spaces and no quote, only a value that looks like a
    // key counts.
    // The first `=` or `:` ends the name; the value after it can hold either (in quotes).
    const match = /(\s*)([=:])\s*(["']?)/.exec(value);
    const rest = value.slice(match.index + match[0].length).replace(/["']$/, "");
    // A value that is only markers this script wrote holds nothing: else a later check fails on
    // the script's own output (a quoted password that holds only `[removed: private term]`). A letter or digit right
    // after the closing quote goes on with the value in a shell, so then the value is checked.
    const markers = rest.match(OWN_MARKER);
    if (markers !== null && rest.replace(OWN_MARKER, "").trim() === "" && !/^[\p{L}\p{N}]/u.test(next)) {
      return true;
    }
    const keyLike = rest.split(/\s+/).some((word) => word.length >= 12 && /\d/.test(word) && /[A-Za-z]/.test(word));
    const config = match[2] === "=" && (match[3] !== "" || match[1] === "");
    return !config && !keyLike;
  }
  return false;
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

// What names one find in the acknowledged list. It holds whether the text was public, so a find
// that the owner acknowledged in a draft does not hide the same value once it is published.
export const findKey = (kind, place, hash, isPublic) => `${kind}|${place}|${hash}|${isPublic === true}`;

// The words that make GitHub Actions skip the push run of a commit. With `PR_BODY` the PR body
// is the squash commit message, so such a word in it skips CI on `main`.
export const SKIP_WORDS = /\[(?:skip ci|ci skip|no ci|skip actions|actions skip)\]|skip-checks\s*:\s*true/gi;

// The finds in a text, in the order of the text. Finds that overlap become one find.
// The markers that this script writes in place of a value: `redact` and `leaveOutEncoded`. A
// built page escapes the brackets (`literal`), so a backslash before each is part of the marker.
const OWN_MARKER = new RegExp(
  `\\\\?\\[removed: (?:${[...PATTERNS.map((pattern) => pattern.kind), "private term"].map((kind) => kind.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\\\?\\]|\\\\?\\[left out: \\d+ characters of encoded text\\\\?\\]`,
  "g"
);

// An empty text too. A capital inside a word can be a part of a random value.
const isPlainWords = (text) => !/[^A-Za-z\s.,:]|[a-z][A-Z]|[A-Z]{2}/.test(text);

// The rest of a text in quotes, for each quote.
const TO_QUOTE = { '"': /(?:[^"\\\n]|\\[^\n])*"/y, "'": /(?:[^'\\\n]|\\[^\n])*'/y };

// Where a value ends that the limit in its pattern can have cut: at the closing quote on its line, when it has an
// opening one, else at the first character that `stop` names.
function endOfValue(text, start, end, stop) {
  const quote = new RegExp(`(?<!\\\\)["'][$({[ \\t]*${SHORT_PART}?$`).exec(text.slice(Math.max(0, start - 45), start))?.[0][0];
  if (quote) {
    const close = TO_QUOTE[quote];
    close.lastIndex = start;
    if (close.test(text)) {
      return close.lastIndex;
    }
  }
  stop.lastIndex = end;
  return stop.exec(text)?.index ?? text.length;
}

// A written escape: `\n`, `\r`, `\t`, or `\u00` or `%` with the two digits of a character that is no letter, no digit and
// no `_`. An encoded letter is a part of a word, as in `p%C3%A5sk-och-midsommar`. Missed on purpose: other escapes (`\b`,
// `\f`, `\x0a`) and a `%` that is encoded itself (`%252F`).
const ESCAPE = /(?:\\[nrt]|(?:\\u00|%)(?:[0-2][\dA-Fa-f]|3[A-Fa-f]|40|5[B-Eb-e]|60|7[B-Fb-f]))/.source;
const HAS_ESCAPE = new RegExp(ESCAPE, "i");
// An escape ends with a letter or a digit, so the `\b` at the start of a pattern does not match after it. The `\b` at the
// end of a pattern stays. The value of a connection string ends at the next written line break or tab: else a hash in a
// later field of a log on one line (`\nPWD=/app\nSHA=<hash>`) makes it look random.
const AFTER_ESCAPE = PATTERNS.filter(({ re, ok }) => !ok && re.source.includes("\\b")).map((pattern) => ({
  ...pattern,
  re: new RegExp(
    pattern.re.source.replace(/\\b(?!$)/g, `(?<=${ESCAPE})`).replace("(?!\\[removed:)", "(?!\\[removed:|\\\\(?:[nrt]|u000[9ad])|%0[9ad])"),
    pattern.re.flags
  )
}));
// What stands before the value in a match: the name, or the scheme and the user of a URL.
const BEFORE_VALUE = /^(?:(?:authorization["']?[ \t]*[:=][ \t]*["']?)?bearer[ \t]+|[a-z\d+.-]+:\/\/[^:]*:|\w+=)?/i;
const hasText = (text) => /[\p{L}\p{N}]/u.test(text);

// Finds that overlap become one find over the whole span. It is a secret when one of them is,
// so a private word can never hide a secret, and no part of either stays in the text.
function joinFinds(text, finds) {
  finds.sort((a, b) => a.index - b.index || b.value.length - a.value.length);
  const kept = [];
  for (const find of finds) {
    const last = kept[kept.length - 1];
    if (last && find.index < last.index + last.value.length) {
      const end = Math.max(last.index + last.value.length, find.index + find.value.length);
      if (find.group === "secret" && last.group !== "secret") {
        last.kind = find.kind;
        last.group = "secret";
      }
      last.value = text.slice(last.index, end);
    } else {
      kept.push({ ...find, line: (last?.line ?? 1) + text.slice(last?.index ?? 0, find.index).split("\n").length - 1 });
    }
  }
  return kept;
}

// The secrets directly after a written escape. The owner acknowledges a find by the hash of its text, so only the text
// outside the finds that are `known` is new. What a private find covers stays private (a token in an email address).
function findAfterEscape(text, known) {
  const finds = [];
  for (const { kind, group, re, trim } of AFTER_ESCAPE) {
    let at = 0;
    for (const match of text.matchAll(re)) {
      if (match.groups && match.groups.rest === undefined) {
        continue;
      }
      const value = trim ? trim(match[0]) : match[0];
      const end = match.index + value.length;
      while (at < known.length && known[at].index + known[at].value.length <= match.index) {
        at += 1;
      }
      const parts = [];
      let from = match.index;
      for (let next = at; next < known.length && known[next].index < end; next += 1) {
        parts.push({ kind, group, index: from, value: text.slice(from, known[next].index) });
        from = known[next].index + known[next].value.length;
      }
      parts.push({ kind, group, index: from, value: text.slice(from, end) });
      const start = BEFORE_VALUE.exec(value)[0].length;
      if (
        // The known finds count as markers, as in a cleaned text.
        allowed(kind, parts.map((part) => part.value).join("[removed: private term]")) ||
        (parts.length > 1 && !parts.some((part) => hasText(part.value.slice(Math.max(0, match.index + start - part.index))))) ||
        // Prose (`\nBearer authentication-related`) and a file name (`C:\tPwd=notes.md`) look the same, so these values
        // have to look random. About one in five short random values is missed. `looksRandom` reads a run of backslashes
        // again from each one in it, and this value has no limit, so a run counts as two.
        (["bearer token", "connection string"].includes(kind) && !looksRandom(value.slice(start).replace(/\\{3,}/g, "\\\\")))
      ) {
        continue;
      }
      finds.push(parts.filter((part) => hasText(part.value)));
    }
  }
  return finds.flat();
}

export function findSensitive(text, terms = []) {
  let finds = [];
  // The secrets that `allowed` let pass.
  const passed = [];
  for (const { kind, group, re, trim } of PATTERNS.filter((pattern) => !pattern.ok)) {
    const search = new RegExp(re.source, re.flags);
    // A value that is let pass can hold a key with its own name (`secret: "use api_key=..."`).
    // Then the whole outer value is the find: removing only the inner key could move the end of
    // the outer value, and a check of the cleaned text would find more.
    let outer = null;
    let match;
    while ((match = search.exec(text)) !== null) {
      if (match.groups && match.groups.rest === undefined) {
        continue;
      }
      const value = trim ? trim(match[0]) : match[0];
      const inside = outer !== null && match.index < outer.index + outer.value.length;
      if (!allowed(kind, value, text.charAt(match.index + value.length))) {
        const index = inside ? outer.index : match.index;
        finds.push({ kind, group, index, value: text.slice(index, Math.max(match.index + value.length, inside ? outer.index + outer.value.length : 0)) });
      } else if (kind === "password or key value") {
        if (!inside) {
          outer = { index: match.index, value };
          passed.push(outer);
        } else if (match.index + value.length > outer.index + outer.value.length) {
          // A value let pass inside it that runs past its end makes the outer span longer.
          outer.value = text.slice(outer.index, match.index + value.length);
        }
        search.lastIndex = match.index + 1;
      } else if (group === "secret") {
        passed.push({ index: match.index, value });
      }
    }
  }
  const secrets = finds.filter((find) => find.group === "secret");
  for (const { kind, group, re, stop, ok } of PATTERNS.filter((pattern) => pattern.ok)) {
    const search = new RegExp(re.source, re.flags);
    // A value that starts inside a long value ends where that one ends, so the end is looked for once.
    let longEnd = 0;
    let match;
    while ((match = search.exec(text)) !== null) {
      // A value can hold another key, also one whose own value goes on after the end of this one.
      search.lastIndex = match.index + 1;
      const number = ok(match);
      if (number === 0) {
        continue;
      }
      const [start] = match.indices[number];
      let end = match.index + match[0].length;
      // A value that ends with its closing quote is complete.
      if (stop && end > longEnd && !/["']/.test(text[end - 1])) {
        longEnd = endOfValue(text, start, end, stop);
      }
      end = Math.max(end, longEnd);
      // The owner acknowledges a find by the hash of its text. So a find that only starts earlier than one of the first
      // entries is left out, also with plain words before that one in the value. Any other text there can be a part of a
      // secret, so then the find grows. The marks after that one can be the end of a sentence, of bold text or of a quote.
      const covers = (find) => {
        const last = find.index + find.value.length;
        return find.index < end && start < last && !/[^\s.:!?*_\\"']/.test(text.slice(last, end)) && isPlainWords(text.slice(start, find.index));
      };
      if (secrets.some(covers)) {
        continue;
      }
      // Inside a value that was let pass, the whole of it is the find, for the reason above.
      const around = passed.find((outer) => outer.index <= match.index && match.index < outer.index + outer.value.length);
      // Else the lines before the value stay: without a line break, two quotes of other text could come onto one line.
      const line = text.lastIndexOf("\n", start) + 1;
      const index = around?.index ?? (line > match.index ? line + /^[ \t]*/.exec(text.slice(line, start))[0].length : match.index);
      finds.push({ kind, group, index, value: text.slice(index, Math.max(end, around ? around.index + around.value.length : 0)) });
    }
  }
  if (HAS_ESCAPE.test(text)) {
    // Only a joined copy is `known`: the last join needs the finds as they are, else a find with a private word can get
    // another kind.
    finds = finds.concat(findAfterEscape(text, joinFinds(text, [...finds])));
  }
  // An empty word would match at every position, with no end. The search runs on the text
  // itself: a lower-case copy can have another length, so its indexes would be wrong.
  // A word inside a marker that this script writes is no find: else a listed word such as
  // `home` would make every later check fail on the script's own `[removed: home folder path]`.
  const markers = [...text.matchAll(OWN_MARKER)].map((match) => [match.index, match.index + match[0].length]);
  for (const term of terms.filter((word) => word.trim() !== "")) {
    const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
    for (const match of text.matchAll(re)) {
      const end = match.index + match[0].length;
      if (markers.some(([from, to]) => match.index >= from && end <= to)) {
        continue;
      }
      finds.push({ kind: "private term", group: "private", index: match.index, value: match[0] });
    }
  }
  return joinFinds(text, finds);
}

export function redact(text, finds) {
  let out = "";
  let at = 0;
  for (const find of finds) {
    out += `${text.slice(at, find.index)}[removed: ${find.kind}]`;
    at = find.index + find.value.length;
  }
  return out + text.slice(at);
}

// A text file as the checks read it: UTF-8, or UTF-16 with its byte order mark. Any other bytes
// (another encoding, UTF-32, UTF-16 with no mark) cannot be checked for sensitive text, and a
// clean result would be wrong, so they are an error. A NUL character marks the last two.
export function decodeText(bytes) {
  const mark = bytes.subarray(0, 2).toString("hex");
  let text = null;
  try {
    text = new TextDecoder(mark === "fffe" ? "utf-16le" : mark === "feff" ? "utf-16be" : "utf-8", { fatal: true }).decode(bytes);
  } catch {
    // not text in that encoding
  }
  if (text === null || text.includes("\0")) {
    throw new Error("it is not UTF-8 or UTF-16 text; check it by hand");
  }
  return text;
}

const readText = (file) => decodeText(fs.readFileSync(file));

export function readTerms(file) {
  return readText(file)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

// ---------------------------------------------------------------------------------------------
// Small helpers

const pad = (n) => String(n).padStart(3, "0");
const month = (iso) => `${iso.slice(0, 4)}/${iso.slice(5, 7)}`;
const day = (iso) => iso.slice(0, 10);
const lf = (text) => (text ?? "").replace(/\r\n?/g, "\n");
// A long run of encoded characters (a bot's hidden state) is left out: nobody can read it, so
// nobody can check it for sensitive text before it is public. This runs after the sensitive
// check, so a long token is still found as a secret first.
const leaveOutEncoded = (text) =>
  text.replace(/[A-Za-z0-9+/=_-]{1000,}/g, (run) => `[left out: ${run.length} characters of encoded text]`);
export const countOf = (n, noun, plural = `${noun}s`) => `${n} ${n === 1 ? noun : plural}`;
const posix = (p) => p.split(path.sep).join("/");
// A file name from a tag or a version. Lower case, so that a tag that changes only in the case
// of its letters keeps its file, on a disk that ignores case, on one that keeps it, and in git.
const safeTag = (tag) => tag.replace(/[^\w.+-]/g, "-").toLowerCase();
// The fields of a top block that the build reads, by kind, with their types: a file that lacks
// one is named, and the other files are still read.
const TOP_FIELDS = {
  issue: { number: "number", title: "string", state: "string", labels: "list", created_at: "string", closed_at: "string?", url: "string", headings: "list" },
  pull: { number: "number", title: "string", state: "string", labels: "list", created_at: "string", closed_at: "string?", merged_at: "string?", merge_commit: "string?", url: "string", headings: "list" },
  "release-run": { version: "string", pr: "number", date: "string", merge_commit: "string?" },
  release: { tag: "string" }
};
const fieldIs = (value, type) =>
  type === "list" ? Array.isArray(value) && value.every((item) => typeof item === "string")
    : type.endsWith("?") ? value === null || typeof value === type.slice(0, -1)
      : typeof value === type;

// Whether a raw copy's or run entry's file name gives the number, tag or version of its top block.
// A name that holds a removed private word cannot be compared, so it passes.
const namesItem = (file, top) => {
  const base = path.posix.basename(file, ".md");
  if (top.kind === "release-run" || top.kind === "release") {
    const value = top.kind === "release" ? top.tag : top.version;
    if (typeof value !== "string") {
      // The export reports a release with no tag by itself; a run entry has no other check.
      return top.kind === "release";
    }
    return base === `${top.kind}-${safeTag(value)}` || (base.includes("[removed: ") && base === `${top.kind}-${value.toLowerCase()}`);
  }
  return Number(/-(\d+)$/.exec(base)?.[1]) === top.number;
};

// Text from GitHub (a title or tag) as plain text of a page. Each backslash, backtick and square
// bracket is escaped, so the text starts no code span, link or definition that `check` would then
// follow, ends no link text early and ends in no escape; a `#` run at the end is escaped, so a
// heading keeps it. GitHub shows the text as it is.
const literal = (text) => text.replace(/[\\`[\]]/g, "\\$&").replace(/([ \t])(#+)([ \t]*)$/, "$1\\$2$3");

// Text from GitHub (a label) as a code span: the backtick run around it is longer than any run in
// it, so the span holds the whole label.
const codeSpan = (text) => {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  return longest > 0 ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
};

// A hand-written link text: a backslash at its end must not escape the `]` that closes the link.
const closeSafe = (text) => ((/\\+$/.exec(text)?.[0].length ?? 0) % 2 === 1 ? `${text}\\` : text);

// A message for a log, cleaned: it can repeat text of a file, a key name or the error text of a
// tool. A path is cleaned like any text, because a file name can hold the value (a release tag).
// The finds come from the whole line, so no find is cut in two.
const tidy = (line, terms) => redact(line, findSensitive(line, terms));

// With `code`, the text is a path that the script made, shown as code.
function link(fromFile, toPath, text, { code = false } = {}) {
  const rel = posix(path.posix.relative(path.posix.dirname(fromFile), toPath));
  return `[${code ? `\`${text}\`` : literal(text)}](${rel})`;
}

// The `##` sections of a Markdown text, outside code fences, each with its lines. The text
// before the first heading is a section with the name null. Fences as CommonMark reads them: an
// opener is 3 or more of one character with at most 3 spaces before it (a backtick opener has no
// backtick after it); its closer is the same character, at least as long, with at most 3 spaces
// before it and only spaces or tabs after it.
// Each section has its `lines`, and the `shown` lines: those that GitHub shows, without an HTML
// comment. A comment block starts with `<!--` after at most 3 spaces, outside a fence, and ends
// at the line that holds `-->` (CommonMark), unless that line opens another `<!--` after its
// last `-->`; a heading inside it is no heading. An indented
// `<!--` line, or one after a list or quote mark, can be code or a comment in a list item or a
// quote: in doubt its block shows no text up to its `-->` or a heading that ends it. After a list
// or quote mark, a heading left of the `<!--` ends it, as it ends the list item; with no mark, only
// a heading at the left margin does, so text hidden deep in a list item stays hidden.
// A code span: a run of backticks, then the next run of the same length.
const CODE_SPAN = /(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/gs;
const CODE_OR_COMMENT = new RegExp(`${CODE_SPAN.source}|<!---?>|<!--.*?-->`, "gs");
// A code fence after a list or quote mark: it ends with its item. Each space is read by one part
// of the pattern only, so a line of many marks with no fence takes linear time.
const LIST_FENCE = /^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t])))+[ \t]*(?:`{3,}|~{3,})/;
// The start of a raw HTML block that ends at a blank line (CommonMark 0.29, which GitHub follows:
// type 6, the block tags, but for h1 to h6: a line that starts with a heading tag puts the rest of
// the text in doubt).
const HTML_BLOCK = /^ {0,3}<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|section|source|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:[ \t]|\/?>|$)/i;
// An HTML heading element on one line: GitHub shows it as a heading, so its text is no text of
// the section.
const HEADING_ELEMENT = /<h([1-6])\b(?:[^"'>]|"[^"]*"|'[^']*')*>.*?<\/h\1\s*>/gi;
const LINK_TITLE = /^[ \t]*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^)\\]|\\.)*\))[ \t]*$/s;
// A URL ends at a space or a tab only: `\S` would also stop at U+2028 and U+2029, which a URL can hold.
const LINK_DESTINATION = /^[ \t]*(?:<[^>]*>|[^ \t]+)(?:[ \t]+(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^)\\]|\\.)*\)))?[ \t]*$/s;
// A label may hold an escaped bracket (`[a\]b]`); a `^` first makes it a footnote, which shows.
// A definition can also follow a list or quote mark (`- [a]: url`), as in `deadLinks`.
const LINK_DEFINITION = /^[ \t]*(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]))[ \t]*)*\[(?!\^)(?:[^\]\\]|\\.)+\]:[ \t]*(?:<[^>]*>|[^ \t]+)(?:[ \t]+(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^)\\]|\\.)*\)))?[ \t]*$/s;

// With `levelOne` (for the text of a PR or an issue, not an entry), a level-one heading ends a
// section too: the text under it is not that section's, so it starts a section with no name, as
// an empty `##` does. An entry keeps such a line as text of its field.
function sections(text, { levelOne = false } = {}) {
  const found = [{ name: null, lines: [], shown: [] }];
  let fence = null;
  let comment = false;
  let hidden = false; // inside an indented comment block: no text, but headings still count
  let column = 0; // where the `<!--` of that block starts: a heading left of it ends the block
  let prev = ""; // the line before, as it is
  let lost = false; // in a PR or an issue: the rest of the text is in doubt and shows nothing
  let inline = false; // the open comment started after text, in a paragraph
  let tick = false; // the paragraph so far has a backtick that pairs with none on its line
  let html = false; // in a PR or an issue, inside a raw HTML block that ends at a blank line
  // In a PR or an issue, from a line that the reader cannot follow: the paragraph above it and
  // the rest of the text show nothing.
  const loseRest = (line) => {
    const last = found[found.length - 1];
    last.shown.fill("", last.paragraph ?? 0);
    last.lines.push(line);
    lost = true;
  };
  let titleEnd = null; // the quote that closes a link definition title still open
  // Whether `part` holds `end` with no backslash before it.
  const closes = (part, end) => [...part].some((char, at, all) => char === end && all[at - 1] !== "\\");
  let afterLabel = false; // the line before was `[label]:` with no URL
  let afterDefinition = false; // the line before ended a link reference definition with its URL
  // A comment is still open after the line when the line has no `-->`, or opens another after it.
  const open = (line) => !line.includes("-->") || line.slice(line.lastIndexOf("-->") + 3).includes("<!--");
  const after = (line) => (open(line) ? "" : stripMarks(hideComments(line.slice(line.indexOf("-->") + 3))));
  // The `s` flag on a line pattern: `.` must also take U+2028 and U+2029, which GitHub shows as text.
  const heading = (line) => /^ {0,3}##(?:[ \t]+#*[ \t]*|[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*)?$/s.exec(line);
  for (const line of lf(text).split("\n")) {
    const before = prev;
    prev = line;
    if (lost) {
      found[found.length - 1].lines.push(line);
      continue;
    }
    const wasLabel = afterLabel;
    const wasDefinition = afterDefinition;
    const wasTick = tick;
    tick = false;
    afterLabel = false;
    afterDefinition = false;
    if (comment && inline && /^[ \t]*$/.test(line)) {
      // A blank line ends the paragraph before any `-->`: its `<!--` was plain text, and the
      // lines hidden since then started with a letter, so they opened no block.
      comment = false;
      inline = false;
    }
    if (comment) {
      // A line of a comment that opened after text, in a PR or an issue: GitHub reads a line that
      // starts with a letter (or `-->`) as more of the paragraph. Any other line can end that
      // paragraph or underline it as a heading, which only a full CommonMark parser tells: in
      // doubt the paragraph and the rest of the text show nothing.
      if (inline && !/^[ \t]*(?:-->|\p{L})/u.test(line)) {
        loseRest(line);
        continue;
      }
      comment = open(line);
      found[found.length - 1].lines.push(line);
      if (!comment) {
        tick = inline; // in doubt, the code spans of the rest of the paragraph are not trusted
        inline = false;
        found[found.length - 1].shown.push(after(line));
      }
      continue;
    }
    // An HTML heading tag that its line does not close, in a PR or an issue (in a block, a list
    // item or a quote too): its text can go on over the next lines, which only a full parser
    // follows. In doubt the rest of the text shows nothing. One closed on its line is no text.
    // A heading tag in a code span also puts the rest in doubt: whether a backtick is code there
    // depends on raw HTML that only a full parser follows.
    if (levelOne && fence === null && !hidden && /<h[1-6](?:[\s/>]|$)/i.test(line.replace(HEADING_ELEMENT, ""))) {
      loseRest(line);
      continue;
    }
    // A raw HTML block of block tags, in a PR or an issue: no heading and no fence opens in it, and
    // its text between the tags shows. A comment that it leaves open puts the rest in doubt.
    if (html && /^[ \t]*$/.test(line)) {
      html = false;
    }
    if (html || (levelOne && fence === null && !hidden && HTML_BLOCK.test(line))) {
      html = true;
      const visible = hideComments(line);
      if (visible.includes("<!--")) {
        loseRest(line);
        continue;
      }
      found[found.length - 1].lines.push(line);
      found[found.length - 1].shown.push(visible); // realLine drops the tags
      continue;
    }
    // Any other line that starts with an HTML tag, in a PR or an issue: GitHub can read it as the
    // start of another kind of raw HTML block, where a `##` line is no heading, or as text of a
    // paragraph, which only a full CommonMark parser tells. In doubt the rest of the text shows
    // nothing.
    if (levelOne && fence === null && !hidden && /^ {0,3}<(?:\/?[A-Za-z]|\?|![A-Za-z[])/.test(line)) {
      loseRest(line);
      continue;
    }
    if (fence === null && /^ {0,3}<!--/.test(line) && open(line)) {
      comment = true;
      found[found.length - 1].lines.push(line);
      continue;
    }
    // An in-doubt block: no text, and no fence opens in it; a heading ends it.
    if (fence === null && (hidden || (/^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+|>[ \t]*|\[[ xX]\][ \t]+)*<!--/.test(line) && open(line)))) {
      // A heading left of the `<!--` ends the list item (CommonMark); one indented into it stays.
      if (hidden && heading(line) && line.search(/\S/) < column) {
        hidden = false;
        found.push({ name: heading(line)[1] ?? "", lines: [], shown: [] });
        continue;
      }
      // After a list or quote mark, the `<!--` stands at the content column of its item. With no
      // mark of its own, the line can be code or a line deep in an item: in doubt, only a heading
      // at the margin ends the block, so the hidden text stays hidden.
      if (!hidden) {
        column = /^[ \t]*<!--/.test(line) ? 1 : line.indexOf("<!--");
      }
      hidden = open(line);
      found[found.length - 1].lines.push(line);
      found[found.length - 1].shown.push(hidden ? "" : after(line));
      continue;
    }
    if (fence !== null) {
      const close = /^( *)(`{3,}|~{3,})[ \t]*$/.exec(line);
      const closer = close !== null && close[2][0] === fence.char && close[2].length >= fence.length;
      if (levelOne && fence.indent > 0 && !/^[ \t]*$/.test(line) &&
        ((closer && close[1].length > 3 && close[1].length <= fence.indent + 3) || /^ *\t/.test(line) || line.search(/\S/) < fence.indent)) {
        // An indented fence can be in a list item, whose column is not known here: this line can
        // close the fence or end the item, or be code. In doubt the rest of the text shows nothing.
        loseRest(line);
        continue;
      }
      if (closer && close[1].length <= 3) {
        fence = null;
      }
    } else {
      // A fence also opens after an open link title: it ends the paragraph, so the title is text.
      const open = /^( {0,3})(`{3,}|~{3,})(.*)$/s.exec(line);
      if (open && !(open[2][0] === "`" && open[3].includes("`"))) {
        fence = { char: open[2][0], length: open[2].length, indent: open[1].length };
      } else {
        // A fence after a list or quote mark ends with its item, which only a full CommonMark
        // parser finds: in a PR or an issue the rest of the text is in doubt and shows nothing.
        if (LIST_FENCE.test(line)) {
          if (levelOne) {
            loseRest(line);
            continue;
          }
          found[0].listFence = true;
        }
        // Up to three spaces may come before a heading (CommonMark).
        // An empty level-two heading (`##`, `## #`) starts a section with no name.
        const match = heading(line);
        if (match) {
          found.push({ name: match[1] ?? "", lines: [], shown: [] });
          continue;
        }
        if (levelOne && /^ {0,3}#(?:[ \t]|$)/.test(line)) {
          found.push({ name: "", lines: [], shown: [] });
          continue;
        }
        // A `===` or `---` line right under a line with text can be a setext heading. In doubt
        // it ends the section, and the text from the last blank line above it shows nothing. The
        // section after it is in doubt: its text fills no field, not even the whole-text one. So a
        // section can only look emptier than it is, and its field shows as a gap, never the reverse.
        if (levelOne && !/^[ \t]*$/.test(before) && /^ {0,3}(?:=+|-+)[ \t]*$/.test(line)) {
          const last = found[found.length - 1];
          last.shown.fill("", last.paragraph ?? 0);
          found.push({ name: "", lines: [], shown: [], doubt: true });
          continue;
        }
      }
    }
    const section = found[found.length - 1];
    section.lines.push(line);
    if (/^[ \t]*$/.test(line)) {
      section.paragraph = section.shown.length + 1; // a paragraph starts after this line
    }
    // A fence is shown as it is. Any other line is read as text: an indented line too, as an
    // indented line can be code or a line of a list item, and only a full CommonMark parser
    // tells them apart. When in doubt a section counts as empty, so its field shows as a gap in
    // gaps.md, where a person checks it; no gap is hidden. A thematic break or a subheading is
    // no text: a template leaves both, and its text is what is under them.
    // A link reference definition (`[a]: url "title"`) shows nothing, also when its URL or its
    // title is on the next line; a footnote does show.
    // A title can also go on over more lines, up to its closing quote; a blank line ends it.
    const inTitle = titleEnd !== null && fence === null && !/^[ \t]*$/.test(line);
    if (inTitle) {
      titleEnd = closes(line, titleEnd) ? null : titleEnd;
    } else {
      titleEnd = null;
    }
    const definition = fence === null && LINK_DEFINITION.test(line);
    afterLabel = fence === null && /^[ \t]*(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]))[ \t]*)*\[(?!\^)(?:[^\]\\]|\\.)+\]:[ \t]*$/s.test(line);
    // The URL or title on the line after a label or a definition in a quote has the quote marks
    // first (`> [a]:` then `> http://x`).
    const rest = line.replace(/^[ \t]*(?:>[ \t]?)+/, "");
    const destination = wasLabel && fence === null && LINK_DESTINATION.test(rest);
    const title = wasDefinition && fence === null && LINK_TITLE.test(rest);
    // The start of a title that is not closed on its line: after a label and its URL, after a
    // URL on its own line, or alone on the line after them.
    const start = inTitle || fence !== null
      ? null
      : (/^[ \t]*(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]))[ \t]*)*\[(?!\^)(?:[^\]\\]|\\.)+\]:[ \t]*(?:<[^>]*>|[^ \t]+)[ \t]+(["'(])(.*)$/s.exec(line) ??
        (wasLabel ? /^[ \t]*(?:<[^>]*>|[^ \t]+)[ \t]+(["'(])(.*)$/s.exec(rest) : null) ??
        (wasDefinition ? /^[ \t]*(["'(])(.*)$/s.exec(rest) : null));
    const opens = start !== null && !closes(start[2], start[1] === "(" ? ")" : start[1]);
    if (opens) {
      titleEnd = start[1] === "(" ? ")" : start[1];
    }
    afterDefinition = definition || destination;
    const skip = inTitle || opens || afterLabel || definition || destination || title;
    const text = !skip && fence === null && !/^ {0,3}(?:([-*_])(?:[ \t]*\1){2,}[ \t]*|#{1,6}(?:[ \t].*)?)$/s.test(line);
    let shown = text ? stripMarks(hideComments(line)) : !skip && fence !== null ? line : "";
    // A comment that opens after text and is not closed on its line hides the rest of the line
    // and the lines up to its `-->`, in a PR or an issue (an entry keeps them as text).
    // Code spans are found on the line alone. A backslash before a backtick, or a backtick of an
    // earlier line of the paragraph that pairs with none there, can pair the backticks in another
    // way: then a `<!--` in a code span counts as a comment too, so less text shows, never more.
    if (levelOne && text) {
      const escaped = /\\`/.test(line);
      const trust = !wasTick && !escaped;
      const plain = line.replace(trust ? CODE_OR_COMMENT : /<!---?>|<!--.*?-->/gs,(part) => " ".repeat(part.length));
      tick = wasTick || escaped || line.replace(CODE_SPAN, "").includes("`");
      const opener = plain.indexOf("<!--");
      if (opener !== -1) {
        shown = stripMarks(hideComments(line.slice(0, opener)));
        comment = true;
        inline = true;
      }
    }
    // A heading or a thematic break after a quote or list mark (also after a tab, or the up to
    // four spaces that the mark takes) is no text
    // either. A `===` or `---` line there, or an indented one, can be a setext underline: in
    // doubt the paragraph above it shows nothing too.
    if (text && /^[ \t]*(?:=+|-+)[ \t]*$/.test(shown)) {
      section.shown.fill("", section.paragraph ?? 0);
      shown = "";
    } else if (text && /^[ \t]{0,4}(?:([-*_])(?:[ \t]*\1){2,}[ \t]*|#{1,6}(?:[ \t].*)?)$/s.test(shown)) {
      shown = "";
    }
    section.shown.push(shown);
  }
  return found;
}

// The `## ` headings of the text below a top block that ends at line index `end`.
function bodyHeadings(lines, end) {
  return new Set(sections(lines.slice(end + 1).join("\n")).slice(1).map((section) => section.name));
}

// The list, quote and task-box marks before the text are no text.
function stripMarks(line) {
  return line.replace(/^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)]|\[[ xX]\])(?=[ \t]|$)))*/, "");
}

// A comment on one line is not shown (`<!-->` and `<!--->` are comments too). A comment in a code
// span is hidden too: in doubt less text is shown, never more.
function hideComments(line) {
  return line.replace(/<!---?>|<!--.*?-->/gs, "");
}

export const headings = (text) => sections(text).slice(1).map((section) => section.name);

// A line with real text: not blank, not a code fence line, and not only markers that this script
// writes or the `Closes #<n>` footer of a PR body.
const realLine = (line) =>
  !/^\s*Closes #\d+\s*$/i.test(line) &&
  !/^ {0,3}(?:`{3,}[^`]*|~{3,}.*)$/s.test(line) &&
  // Emphasis, code or escape marks left around a removed value (`**[removed: ...]**`) are no text either.
  // An HTML tag (also one that a quoted value or a line break splits) and an entity such as
  // `&nbsp;` are no text: GitHub can show nothing for them, so in doubt they count as none.
  line
    .replace(/\[removed: [^\]\n]*\]|\[left out: [^\]\n]*\]|_\(empty\)_/g, "")
    // A link or an image shows its label, not its target: a link whose label was removed is no text.
    .replace(/!?\[([^\]\n]*)\](?:\((?:"[^"\n]*"|'[^'\n]*'|\\.|\([^()\n]*\)|[^()"'\\\n])*\)|\([^)\n]*\)|\[[^\]\n]*\])/gs, "$1")
    .replace(/&[#A-Za-z0-9]+;/g, "")
    .replace(HEADING_ELEMENT, "")
    .replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:[^"'>]|"[^"]*"|'[^']*')*>/g, "")
    // A declaration, a processing instruction and CDATA show nothing either. A closing tag that
    // GitHub does not take as one (`</ div>`, `</>`) shows nothing in a raw HTML block; in a
    // paragraph or a list item GitHub shows it as text, so dropping it there is an accepted gap.
    .replace(/<\?.*?\?>|<![A-Za-z[][^>]*>|<\/[^>]*>/gs, "")
    .replace(/<[!?/]?[A-Za-z].*$/s, "")
    .replace(/^[^<]*>/, "")
    .replace(/[*_`~\\\s]/g, "") !== "";

// The sections that hold real text, and whether the text outside the sections that other entry
// fields read holds real text (the fallback for a PR with no ticket).
export function filled(text) {
  const all = sections(text, { levelOne: true });
  const other = new Set(FIELDS.slice(2).flatMap(([, names]) => names));
  // An HTML comment is not shown, so it is no text of a section.
  const hasText = (section) => !section.doubt && section.shown.some(realLine);
  return {
    headings: all.slice(1).filter((section) => section.name !== "" && hasText(section)).map((section) => section.name),
    body_text: all.some((section) => !other.has(section.name) && hasText(section))
  };
}

// The top block: `key: <JSON value>` lines between two `---` lines.
export function renderTop(values) {
  // JSON keeps U+2028 and U+2029 as they are, but they end a line for the readers of the block:
  // they are written as escapes, which JSON.parse reads back.
  const lines = Object.entries(values).map(([key, value]) => `${key}: ${JSON.stringify(value).replace(/[\u2028\u2029]/g, (mark) => `\\u${mark.charCodeAt(0).toString(16)}`)}`);
  return `---\n${lines.join("\n")}\n---\n`;
}

export function parseTop(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") {
    throw new Error("the file does not start with a top block");
  }
  const end = lines.indexOf("---", 1);
  if (end === -1) {
    throw new Error("the top block has no end line");
  }
  const values = {};
  for (const [index, line] of lines.slice(1, end).entries()) {
    const match = /^([a-z_]+): (.*)$/.exec(line);
    if (!match) {
      // The line number, not the text of the line: the text can hold a sensitive value.
      throw new Error(`line ${index + 2} of the top block is not \`key: value\``);
    }
    try {
      values[match[1]] = JSON.parse(match[2]);
    } catch {
      throw new Error(`the value of \`${match[1]}\` in the top block is not JSON`);
    }
  }
  if (typeof values.kind !== "string") {
    throw new Error("the top block has no `kind`");
  }
  return values;
}

// The sensitive finds of a file on disk, each with its kind and its line.
//
// A file whose top block this script wrote (its first line is one of this script's `kind:`
// lines) is read as the export wrote it: each text value of the block on its own, decoded from
// its JSON form, then the text below the block. So `check` and the export agree on what a find
// is, and on how many there are. The key names, numbers and flags of such a block are fixed
// words of this script, not text from GitHub, so a private word that equals one is no find.
//
// Every other file, also one with a block between `---` lines that a person wrote, is scanned
// as one text: there a key name, a number and a value over two lines can all hold a find.
const OWN_BLOCK = /^kind: "(?:issue|pull|release|release-run)"$/;
// The key names that this script writes. A line with another key was added by a person.
export const OWN_KEYS = new Set(
  (
    "kind number id title state state_reason labels author created_at updated_at closed_at merged_at merge_commit head base url " +
    "headings body_text body_lines version_set release_runs tag name draft prerelease published_at target tag_commit version pr ticket date gone"
  ).split(" ")
);

// The values this script writes: text, a number, a flag, nothing, or a list of those.
const plainValue = (value) => (Array.isArray(value) ? value.every(plainValue) : value === null || typeof value !== "object");
const stringsOf = (value) => {
  if (typeof value === "string") {
    return [value];
  }
  return value !== null && typeof value === "object" ? Object.values(value).flatMap(stringsOf) : [];
};

// The lines of a top block that this script does not write: a key added by hand, a value that
// is not plain, or each line of a key that is given more than once.
function handLines(text) {
  const lines = text.split("\n");
  const end = lines.indexOf("---", 1);
  const first = new Map();
  const hand = new Set();
  for (let index = 1; index < end; index += 1) {
    const match = /^([a-z_]+): (.*)$/.exec(lines[index]);
    let parsed;
    try {
      parsed = match ? JSON.parse(match[2]) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!match || !OWN_KEYS.has(match[1]) || parsed === undefined || !plainValue(parsed)) {
      hand.add(index + 1);
    }
    if (match && first.has(match[1])) {
      hand.add(first.get(match[1])).add(index + 1);
    } else if (match) {
      first.set(match[1], index + 1);
    }
  }
  return [...hand].sort((a, b) => a - b);
}

function scanFile(input, terms) {
  const text = input.replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  const end = lines[0] === "---" && OWN_BLOCK.test(lines[1] ?? "") ? lines.indexOf("---", 1) : -1;
  if (end === -1) {
    return findSensitive(text, terms).map(({ kind, line }) => ({ kind, line }));
  }
  const strings = stringsOf;
  const plain = plainValue;
  const finds = [];
  for (let index = 1; index < end; index += 1) {
    const match = /^([a-z_]+): (.*)$/.exec(lines[index]);
    let parsed;
    try {
      parsed = match ? JSON.parse(match[2]) : undefined;
    } catch {
      parsed = undefined;
    }
    if (match && OWN_KEYS.has(match[1]) && parsed !== undefined && plain(parsed)) {
      strings(parsed).forEach((value) => findSensitive(value, terms).forEach((find) => finds.push({ kind: find.kind, line: index + 1 })));
      continue;
    }
    // Any other line was added or changed by hand: all of it is scanned, with its key name,
    // which a pattern can need, and its decoded text too, because the JSON form doubles each
    // backslash of a path. Each kind counts once for the line.
    const kinds = new Set([lines[index], ...strings(parsed)].flatMap((value) => findSensitive(value, terms).map((find) => find.kind)));
    kinds.forEach((kind) => finds.push({ kind, line: index + 1 }));
  }
  findSensitive(lines.slice(end + 1).join("\n"), terms).forEach((find) => finds.push({ kind: find.kind, line: find.line + end + 1 }));
  return finds;
}

// What names one item, whatever path its file has.
// A release is named by GitHub's number of it, which stays when its tag is renamed. A copy from
// before that number was kept has only its tag.
// A release run is named by its version with no letter case, as its file name is.
const itemId = (top) => {
  if (top.kind === "release" && top.id != null) {
    return `release|#${top.id}`;
  }
  return top.kind === "release-run" ? `release-run|${String(top.version).toLowerCase()}` : `${top.kind}|${top.number ?? top.tag ?? top.version}`;
};

// A file is told by its folder, not only by its name: a release with the tag `run-1` has the
// raw copy `github/YYYY/MM/release-run-1.md`, which is no release run entry. Letter case does not
// count in a name: a kept `Issue-001.md` is the same file as `issue-001.md` on a disk that ignores
// it, so it must reach the export's stop for a capital letter.
const isRawCopy = (file) => file.startsWith(`${RAW}/`) && /\/(?:issue|pull|release)-[^/]+$/i.test(file);
const isRawRelease = (file) => file.startsWith(`${RAW}/`) && /\/release-[^/]+$/i.test(file);
const isRunEntry = (file) => file.startsWith(`${HISTORY}/`) && !file.startsWith(`${RAW}/`) && /\/release-run-[^/]+$/i.test(file);

function setGone(text, gone) {
  const lines = text.split("\n");
  const end = lines.indexOf("---", 1);
  const kept = lines.slice(1, end).filter((line) => line !== "gone: true");
  if (gone) {
    kept.push("gone: true");
  }
  return ["---", ...kept, ...lines.slice(end)].join("\n");
}

function listFiles(dir, { links = false } = {}) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => (links ? entry.isSymbolicLink() : entry.isFile()))
    .map((entry) => posix(path.join(entry.parentPath, entry.name)))
    .sort();
}

// The error text of a tool can repeat what it was asked for (a tag, a path, a branch name), so
// it is cleaned before it is shown.
function errorText(error, find = (text) => findSensitive(text)) {
  const text = String(error.stderr || error.message).trim();
  return redact(text, find(text));
}

class Failure extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// The release run table in the copy of a merged PR, as a list of comments: empty when the copy names
// no release run, and null when the table is not clear. A comment can hold text in the form of a
// raw copy, so a second match means that only GitHub can tell which one is the owner's table. The
// pattern consumes nothing, because a false header could otherwise hide the real one in its text.
// A header that the table itself quotes cuts the match off, so it must be the whole table of the
// release run entry on disk.
function keptRuns(root, text, top) {
  if (!Array.isArray(top.release_runs)) {
    return null;
  }
  if (top.release_runs.length === 0) {
    return [];
  }
  const found = [...text.matchAll(/(?=\n\*\*\*\n\n\*\*Comment\*\* by `([^`\n]+)`, (\S+), (\S+)\n\n([\s\S]*?)(?:\n\n\*\*\*\n\n\*\*[^\n]+\*\* by `|\n$))/g)]
    .map(([, author, created_at, url, body]) => ({ author, created_at, url, body }))
    .filter((comment) => comment.author === OWNER && comment.body.split("\n")[0] === `Release run ${top.release_runs[0]}`);
  if (found.length !== 1) {
    return null;
  }
  const table = found[0].body.split("\n").slice(1).join("\n").trim();
  try {
    const entry = readText(path.join(root, runEntryFile(top, top.release_runs[0]))).replace(/\r\n/g, "\n");
    return entry.endsWith(`rewrites this file.\n\n${table}\n`) ? found : null;
  } catch {
    return null; // no entry, or one that the loop over the files on disk names
  }
}

// The fields of the top block of an issue or a PR that come from GitHub's list, without the time.
const listFields = (kind, item) => ({
  title: item.title,
  labels: item.labels.map((label) => label.name).sort(),
  author: item.user?.login ?? "ghost",
  created_at: item.created_at,
  closed_at: item.closed_at,
  url: item.html_url,
  ...(kind === "issue"
    ? { state: item.state, state_reason: item.state_reason ?? null }
    : {
        state: item.merged_at ? "merged" : item.state,
        draft: item.draft,
        merged_at: item.merged_at,
        merge_commit: item.merged_at ? item.merge_commit_sha : null,
        head: item.head.ref,
        base: item.base.ref
      })
});

// A copy can be changed by hand, and a pattern alone also accepts a list with one time.
const isTime = (value) => typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value);

// The raw copy on disk of an issue or a PR in GitHub's list: its top block, its release run table,
// and its `text` when the item did not change, so that its details need no read (else null). Null
// when there is no copy that this script can use; the export then writes it again.
function copyOnDisk(root, kind, item, terms) {
  let text;
  let top;
  try {
    text = readText(path.join(root, rawFile(kind, item))).replace(/\r\n/g, "\n");
    top = parseTop(text);
  } catch {
    return null; // the loop over the files on disk names a file that cannot be read
  }
  const types = { ...TOP_FIELDS[kind], ...(kind === "pull" ? { version_set: "string?" } : {}) };
  if (top.kind !== kind || top.number !== item.number || handLines(text).length > 0 || Object.entries(types).some(([key, type]) => !fieldIs(top[key], type))) {
    return null;
  }
  const runs = kind === "pull" ? keptRuns(root, text, top) : [];
  // A copy with no real stored time counts as changed. GitHub gives no new time for
  // a renamed label or user, so the values count too. A redacted value differs: one more read.
  const same =
    isTime(top.updated_at) &&
    item.updated_at <= top.updated_at &&
    !top.gone &&
    Object.entries(listFields(kind, item)).every(([key, value]) => JSON.stringify(top[key]) === JSON.stringify(value));
  return { top, runs, text: same && runs !== null && scanFile(text, terms).length === 0 ? text : null };
}

// The raw copy on disk when it differs from `text`, its new text, only by an older `updated_at`; else null.
function olderCopy(root, file, text) {
  try {
    const disk = readText(path.join(root, file));
    const [was, now] = [parseTop(disk).updated_at, parseTop(text).updated_at];
    const older = isTime(was) && was < now;
    return older && text.replace(`\nupdated_at: "${now}"\n`, `\nupdated_at: "${was}"\n`) === disk ? disk : null;
  } catch {
    return null; // no copy, or one that the loop over the files on disk names
  }
}

// ---------------------------------------------------------------------------------------------
// Read GitHub

const THREADS_QUERY = `query($owner:String!,$repo:String!,$n:Int!,$after:String){ repository(owner:$owner,name:$repo){ pullRequest(number:$n){
  reviewThreads(first:100,after:$after){ pageInfo{ hasNextPage endCursor } nodes{ id isResolved isOutdated path line
    comments(first:100){ pageInfo{ hasNextPage } nodes{ author{ login } createdAt url body state } } } } } } }`;
// The comments of one thread, for a thread with more than one page of them.
const COMMENTS_QUERY = `query($id:ID!,$after:String){ node(id:$id){ ... on PullRequestReviewThread {
  comments(first:100,after:$after){ pageInfo{ hasNextPage endCursor } nodes{ author{ login } createdAt url body state } } } } }`;

// Only a branch of this repo, merged or open into `main`, can be an export PR: a fork can use
// the same branch name, and a deleted fork has no head repo.
const exportCandidate = (pull) => pull.head_repo === REPO && pull.base === "main" && /^export\/\d+-history$/.test(pull.head);

function isExportPull(pull, files) {
  const match = /^export\/(\d+)-history$/.exec(pull.head);
  return (
    exportCandidate(pull) &&
    pull.title === `[#${match[1]}] Export the history of #${match[1]}` &&
    files.every((file) => file.startsWith(`${HISTORY}/`) || file === `${DECISIONS}/README.md`)
  );
}

// Everything that only GitHub holds, as plain objects. `gh` and `git` take an argument list and
// return the output text, or throw.
// `find(text)` gives the sensitive finds of a text, with the private word list of the caller. A
// tag with a find is not looked up, and each error text is cleaned with the same rule.
// `copyOf(kind, item)` gives the raw copy of a listed item (`copyOnDisk`), or null when it has none.
// With no `copyOf`, every item is read.
export function readGitHub({ gh, git, find = (text) => findSensitive(text), copyOf = null }) {
  const safe = (error) => errorText(error, find);
  const json = (args, what) => {
    let out;
    try {
      out = gh(args);
    } catch (error) {
      throw Object.assign(new Failure(2, `gh failed (${what}): ${safe(error)}`), {
        notFound: /HTTP 404/.test(String(error.stderr || error.message))
      });
    }
    try {
      return JSON.parse(out);
    } catch {
      throw new Failure(2, `gh gave text that is not JSON (${what})`);
    }
  };
  const pages = (apiPath) => json(["api", "--paginate", "--slurp", `repos/${REPO}/${apiPath}`], apiPath).flat();
  const gitText = (args, what) => {
    try {
      return git(args);
    } catch (error) {
      throw new Failure(2, `git failed (${what}): ${safe(error)}`);
    }
  };

  // Both lists are read before any comment, so a stored time is never newer than the comments.
  const listedIssues = pages("issues?state=all&per_page=100").filter((item) => !item.pull_request);
  const listed = pages("pulls?state=all&per_page=100");
  // A read of every item takes all comments of the repo in one call.
  const all = new Map();
  for (const comment of copyOf === null ? pages("issues/comments?per_page=100") : []) {
    const number = Number(comment.issue_url.split("/").pop());
    all.set(number, [...(all.get(number) ?? []), comment]);
  }
  const commentsOf = (number) =>
    (copyOf === null ? (all.get(number) ?? []) : pages(`issues/${number}/comments?per_page=100`)).map((comment) => ({
      id: comment.id,
      author: comment.user?.login ?? "ghost",
      created_at: comment.created_at,
      url: comment.html_url,
      body: lf(comment.body)
    }));
  // `kept` is the text of a copy that stays as it is. The time is that of the list, which is read
  // before the details: an item that changes in between is read again by the next export.
  const common = (kind, item, copy) => ({
    number: item.number,
    ...listFields(kind, item),
    updated_at: item.updated_at,
    body: lf(item.body),
    kept: copy?.text ?? null,
    comments: copy?.text ? copy.runs : commentsOf(item.number)
  });

  const issues = listedIssues.map((item) => common("issue", item, copyOf?.("issue", item)));

  // The early commits of this repo have no package.json: that is no version, not a failure.
  const version = (ref) => {
    if (gitText(["ls-tree", ref, "--", "package.json"], `ls-tree ${ref} package.json`).trim() === "") {
      return null;
    }
    const text = gitText(["show", `${ref}:package.json`], `show ${ref}:package.json`);
    try {
      return JSON.parse(text).version ?? null;
    } catch {
      throw new Failure(2, `package.json at ${ref} is not JSON`);
    }
  };
  const pulls = [];
  // After the list: a PR merged while the export reads GitHub then has its commit here too.
  gitText(["fetch", "origin", "main"], "fetch origin main");
  for (const item of listed) {
    const copy = copyOf?.("pull", item);
    const pull = {
      ...common("pull", item, copy),
      head_repo: item.head.repo?.full_name ?? null,
      reviews: [],
      threads: [],
      version_set: null
    };
    pulls.push(pull);
    // An export PR is left out of the copies, but its text is read and checked as any PR's: a
    // secret posted on it later is public too.
    if (exportCandidate(pull)) {
      // GitHub gives a renamed file as one entry: its old path counts too.
      const files = pages(`pulls/${pull.number}/files?per_page=100`).flatMap((file) =>
        file.previous_filename ? [file.filename, file.previous_filename] : [file.filename]
      );
      pull.exported = isExportPull(pull, files);
    }
    // Only `main` is fetched. A PR that merged into another branch has no commit here to read.
    if (pull.merge_commit && pull.base === "main" && !pull.exported) {
      pull.version_set =
        copy?.top.merge_commit === pull.merge_commit ? copy.top.version_set : raisedVersion(version(pull.merge_commit), version(`${pull.merge_commit}^`));
    }
    if (pull.kept !== null) {
      continue;
    }
    // A pending review is a draft that only its author can see. It is checked as text that is
    // not public, and is not copied.
    pull.reviews = pages(`pulls/${pull.number}/reviews?per_page=100`).map((review) => ({
      author: review.user?.login ?? "ghost",
      state: review.state,
      submitted_at: review.submitted_at,
      commit: review.commit_id,
      url: review.html_url,
      body: lf(review.body),
      pending: review.state === "PENDING"
    }));
    // The threads, and the comments of a thread, come 100 to a page: a PR with many review
    // rounds can have more.
    const graphPages = (args, pick, what) => {
      const nodes = [];
      for (let after = null, more = true; more; ) {
        const list = pick(json(["api", "graphql", ...args, ...(after === null ? [] : ["-f", `after=${after}`])], what));
        if (!list) {
          throw new Failure(2, `gh gave no ${what}`);
        }
        nodes.push(...list.nodes);
        more = list.pageInfo.hasNextPage;
        if (more && (!list.pageInfo.endCursor || list.pageInfo.endCursor === after)) {
          throw new Failure(2, `gh gave no next page of ${what}`);
        }
        after = list.pageInfo.endCursor;
      }
      return nodes;
    };
    const nodes = graphPages(
      ["-F", `owner=${OWNER}`, "-F", `repo=${REPO.split("/")[1]}`, "-F", `n=${pull.number}`, "-f", `query=${THREADS_QUERY}`],
      (data) => data?.data?.repository?.pullRequest?.reviewThreads,
      `review threads for #${pull.number}`
    );
    for (const thread of nodes.filter((node) => node.comments.pageInfo.hasNextPage)) {
      thread.comments.nodes = graphPages(
        ["-F", `id=${thread.id}`, "-f", `query=${COMMENTS_QUERY}`],
        (data) => data?.data?.node?.comments,
        `thread comments for #${pull.number}`
      );
    }
    // A pending comment belongs to a review that was not sent. It is checked as text that is not
    // public; the copy leaves it out, and a thread that holds nothing else.
    pull.threads = nodes.map((thread) => ({
      path: thread.path,
      line: thread.line,
      resolved: thread.isResolved,
      outdated: thread.isOutdated,
      comments: thread.comments.nodes.map((comment) => ({
        author: comment.author?.login ?? "ghost",
        created_at: comment.createdAt,
        url: comment.url,
        body: lf(comment.body),
        pending: comment.state === "PENDING"
      }))
    }));
  }

  // The tags on GitHub, to tell whether the tag of a draft release is public already.
  const publicTags = new Set(
    gitText(["ls-remote", "--tags", "origin"], "ls-remote --tags origin")
      .split(/\r?\n/)
      .map((line) => /\trefs\/tags\/(.+?)(?:\^\{\})?$/.exec(line)?.[1])
      .filter(Boolean)
  );
  const releases = pages("releases?per_page=100").map((item) => {
    let tagCommit = null;
    // A tag with sensitive text stops the export later, when all text is checked. It is not
    // looked up, so that no tool call and no error message holds it.
    const tagName = item.tag_name ?? "";
    if (!item.draft && tagName !== "" && find(tagName).length === 0) {
      try {
        // Each part of the tag is encoded: a `#` or `%` in it must not change the path.
        const tagPath = tagName.split("/").map(encodeURIComponent).join("/");
        const ref = json(["api", `repos/${REPO}/git/ref/tags/${tagPath}`], `the tag of release ${item.id}`);
        // Only the exact tag counts: a list (other tags that start with this name) is no tag.
        let object = !Array.isArray(ref) && ref?.ref === `refs/tags/${tagName}` ? ref.object : null;
        // An annotated tag can point to another annotated tag: follow them to the commit.
        while (object?.type === "tag") {
          object = json(["api", `repos/${REPO}/git/tags/${object.sha}`], `the tag object of release ${item.id}`)?.object ?? null;
        }
        tagCommit = object?.type === "commit" && typeof object.sha === "string" ? object.sha : null;
      } catch (error) {
        if (!error.notFound) {
          throw error;
        }
      }
    }
    return {
      id: item.id ?? null,
      tag: tagName,
      name: item.name ?? "",
      draft: item.draft,
      prerelease: item.prerelease,
      author: item.author?.login ?? "ghost",
      created_at: item.created_at,
      published_at: item.published_at,
      target: item.target_commitish,
      tag_commit: tagCommit,
      tag_public: publicTags.has(tagName),
      url: item.html_url,
      body: lf(item.body)
    };
  });
  return { issues, pulls, releases };
}

// The version that a merge set: the new version when it is `X.Y.Z` and higher than the one
// before, or when there was none before. A lowered or unchanged version sets none.
export function raisedVersion(after, before) {
  const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
  const a = SEMVER.exec(after ?? "");
  const b = SEMVER.exec(before ?? "");
  if (!a) {
    return null;
  }
  if (!b) {
    return after;
  }
  for (let index = 1; index <= 3; index += 1) {
    if (Number(a[index]) !== Number(b[index])) {
      return Number(a[index]) > Number(b[index]) ? after : null;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Render the raw copies

const RAW_NOTE = "Raw copy from GitHub. Do not edit: `npm run history -- export` rewrites this file.";

const rawFile = (kind, item) => `${RAW}/${month(item.created_at)}/${kind}-${pad(item.number)}.md`;
const runEntryFile = (pull, version) => `${HISTORY}/${month(pull.merged_at)}/release-run-${safeTag(version)}.md`;

// The stored form of a text: blank lines at the start and white space at the end go. The indent
// of the first line stays, so the headings read from it are those that the copy holds.
const stored = (text) => text.replace(/^(?:[ \t]*\n)+/, "").trimEnd();

function part(label, who, when, url, cleanText) {
  const text = stored(cleanText);
  return `***\n\n**${label}** by \`${who}\`, ${when}${url ? `, ${url}` : ""}\n\n${text === "" ? "_(empty)_" : text}\n`;
}

// The text of a raw copy below its top block, with the body as its first part. `body_lines` is
// the first and the last line of the body, counted from the line after the top block, so the
// body is found again in a kept copy, and a `gone: true` line in the block does not move it.
function rawText(heading, body, author, when, url, rest) {
  const head = `\n${heading}\n\n${RAW_NOTE}\n\n`;
  const first = part("Body", author, when, url, body);
  const start = head.split("\n").length + 4; // `***`, a blank line, the `**Body**` line, a blank line
  const end = start + first.split("\n").length - 6;
  return { text: `${head}${[first, ...rest].join("\n")}`, body_lines: [start, end] };
}

// The files of one export: path -> text. `clean(text, place, options)` replaces sensitive text;
// `options.public` is false for text that only its author can see (a draft release, a pending
// review), which is checked and never copied.
export function renderRaw(data, clean, refused = []) {
  const files = new Map();
  // Two items must never share a file, also not on a disk that ignores the case of letters.
  // A clash is reported at the end, so that all text is checked for sensitive content first.
  const taken = new Map();
  let clash = null;
  const put = (file, text) => {
    const key = file.toLowerCase();
    if (taken.has(key)) {
      clash ??= `two items give the same file (${taken.get(key)} and ${file}); no file of this run was written`;
      return;
    }
    taken.set(key, file);
    files.set(file, text);
  };
  const hidden = { public: false };
  const runDates = new Map();
  for (const issue of data.issues) {
    const file = rawFile("issue", issue);
    const title = clean(issue.title, issue.url);
    const body = stored(clean(issue.body, issue.url));
    const author = clean(issue.author, issue.url);
    const comments = issue.comments.map((c) => part("Comment", clean(c.author, c.url), c.created_at, c.url, clean(c.body, c.url)));
    const raw = rawText(`# Issue #${issue.number}: ${title}`, body, author, issue.created_at, issue.url, comments);
    const top = renderTop({
      kind: "issue",
      number: issue.number,
      title,
      state: issue.state,
      state_reason: issue.state_reason,
      labels: issue.labels.map((name) => clean(name, issue.url)),
      author,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
      closed_at: issue.closed_at,
      url: issue.url,
      ...filled(body),
      body_lines: raw.body_lines
    });
    put(file, issue.kept ?? `${top}${raw.text}`);
  }

  for (const pull of data.pulls) {
    const file = rawFile("pull", pull);
    const title = clean(pull.title, pull.url);
    const body = stored(clean(pull.body, pull.url));
    const author = clean(pull.author, pull.url);
    const labels = pull.labels.map((name) => clean(name, pull.url));
    const head = clean(pull.head, pull.url);
    const base = clean(pull.base, pull.url);
    const rest = [
      ...pull.comments.map((c) => part("Comment", clean(c.author, c.url), c.created_at, c.url, clean(c.body, c.url))),
      ...pull.reviews.flatMap((r) => {
        const options = r.pending ? hidden : {};
        const text = part(`Review (${r.state}, on commit \`${r.commit}\`)`, clean(r.author, r.url, options), r.submitted_at ?? "no date", r.url, clean(r.body, r.url, options));
        return r.pending ? [] : [text];
      }),
      ...pull.threads.flatMap((thread) => {
        const sent = thread.comments.filter((c) => !c.pending);
        // The path is checked with the place of the first comment, sent or not.
        const where = `\`${clean(thread.path, thread.comments[0]?.url ?? pull.url, sent.length > 0 ? {} : hidden)}\`${thread.line ? ` line ${thread.line}` : ""}`;
        const state = `${thread.resolved ? "resolved" : "not resolved"}${thread.outdated ? ", outdated" : ""}`;
        thread.comments.filter((c) => c.pending).forEach((c) => [c.author, c.body].forEach((text) => clean(text, c.url, hidden)));
        return sent.map((c, index) =>
          part(index === 0 ? `Review thread on ${where} (${state})` : "Reply in the thread", clean(c.author, c.url), c.created_at, c.url, clean(c.body, c.url))
        );
      })
    ];
    // An export PR is checked, then left out: no copy, no entry, no release run.
    if (pull.exported) {
      continue;
    }
    const runs = releaseRuns(pull);
    const raw = rawText(`# PR #${pull.number}: ${title}`, body, author, pull.created_at, pull.url, rest);
    const top = renderTop({
      kind: "pull",
      number: pull.number,
      title,
      state: pull.state,
      draft: pull.draft,
      labels,
      author,
      created_at: pull.created_at,
      updated_at: pull.updated_at,
      closed_at: pull.closed_at,
      merged_at: pull.merged_at,
      merge_commit: pull.merge_commit,
      head,
      base,
      url: pull.url,
      ...filled(body),
      body_lines: raw.body_lines,
      version_set: pull.version_set,
      release_runs: runs.map((run) => run.version)
    });
    put(file, pull.kept ?? `${top}${raw.text}`);

    for (const run of runs) {
      const runFile = runEntryFile(pull, run.version);
      const ticket = /^\[#(\d+)\]/.exec(pull.title);
      const runTop = renderTop({
        kind: "release-run",
        version: run.version,
        pr: pull.number,
        ticket: ticket ? Number(ticket[1]) : null,
        merge_commit: pull.merge_commit,
        date: run.created_at,
        url: run.url
      });
      const table = clean(run.body.split("\n").slice(1).join("\n"), run.url).trim();
      // One version has one release run entry. If two PRs set the same version (a revert, then
      // the change again), the newest table is the result of that version.
      const earlier = [...runDates].find(([, other]) => other.version.toLowerCase() === run.version.toLowerCase());
      if (earlier) {
        if (earlier[1].date >= run.created_at) {
          continue;
        }
        files.delete(earlier[0]);
        taken.delete(earlier[0].toLowerCase());
        runDates.delete(earlier[0]);
      }
      runDates.set(runFile, { version: run.version, date: run.created_at });
      put(
        runFile,
        `${runTop}\n# Release run ${run.version}\n\nThe result of the release run for ${link(runFile, file, `PR #${pull.number}`)}, ` +
          `copied from its table comment on GitHub (${run.url}). Do not edit: \`npm run history -- export\` rewrites this file.\n\n${table}\n`
      );
    }
  }

  for (const release of data.releases) {
    // The place of a find in a release does not use the release URL, because that URL holds the tag.
    const place = releasePlace(release.id, release.created_at);
    const tag = release.tag;
    // A draft is seen only by people with push access. All its text is checked as text that is
    // not public, except a tag that GitHub already has; it gets no copy, and its tag (empty, or
    // with a find) stops nothing.
    if (release.draft) {
      [release.name, release.author, release.target, release.body].forEach((text) => clean(text, place, hidden));
      clean(tag, place, release.tag_public ? {} : hidden);
      continue;
    }
    // The tag names the release, its file and its URL, so it cannot be replaced in the copy. A
    // tag with sensitive text stops the export: the owner renames the tag, or changes the list.
    // Every text of the release is checked, also when its tag stops the export.
    const name = clean(release.name, place);
    const author = clean(release.author, place);
    const target = clean(release.target, place);
    const notes = clean(release.body, place);
    if (clean(tag, place) !== tag) {
      refused.push(place);
      continue;
    }
    // GitHub gives each release a tag. Without one there is no file name for its copy. The
    // stop comes at the end, as for a clash, so that all text is checked first.
    if (tag === "") {
      clash ??= `release ${release.id} has no tag; no file of this run was written`;
      continue;
    }
    const file = `${RAW}/${month(release.created_at)}/release-${safeTag(tag)}.md`;
    const top = renderTop({
      kind: "release",
      id: release.id,
      tag,
      name,
      draft: release.draft,
      prerelease: release.prerelease,
      author,
      created_at: release.created_at,
      published_at: release.published_at,
      target,
      tag_commit: release.tag_commit,
      url: release.url
    });
    // Two tags can give one file: by letter case, or by a character that a file name cannot hold.
    put(
      file,
      `${top}\n# Release ${tag}${name && name !== tag ? `: ${name}` : ""}\n\n${RAW_NOTE}\n\n` +
        part("Notes", author, release.published_at ?? release.created_at, release.url, notes)
    );
  }
  if (clash !== null) {
    throw new Failure(2, clash);
  }
  return files;
}

// GitHub gives a release the date of its commit as `created_at`, so two releases on one commit
// share it: the number of the release names it, when there is one.
const releasePlace = (id, createdAt) =>
  `https://github.com/${REPO}/releases (${id == null ? `the release that was created at ${createdAt}` : `the release with GitHub's number ${id}`})`;

// The newest release run table on a merged PR, for the version that this PR set. Only the
// owner's comments count. A table for another version, or on a PR that set no version, is no
// release run of this PR. As in RELEASE.md "Table": the whole first line matches, and the newest
// is the highest comment id (two comments can share a second).
function releaseRuns(pull) {
  if (pull.state !== "merged" || !pull.version_set) {
    return [];
  }
  const byVersion = new Map();
  for (const comment of pull.comments) {
    const match = /^Release run (v\S+)$/.exec(comment.body.split("\n")[0]);
    if (match && comment.author === OWNER && match[1] === `v${pull.version_set}`) {
      const earlier = byVersion.get(match[1]);
      if (!earlier || earlier.id < comment.id) {
        byVersion.set(match[1], { ...comment, version: match[1] });
      }
    }
  }
  return [...byVersion.values()];
}

// ---------------------------------------------------------------------------------------------
// Build the entries and the generated pages

const KNOWN_NAMES = [
  /^(?:README|current-state|open|gaps)\.md$/,
  /^\d{4}\/\d{2}\/(?:README|ticket-\d{3,}|pr-\d{3,}|release-run-[a-z0-9_.+-]+)\.md$/,
  /^github\/\d{4}\/\d{2}\/(?:README|issue-\d{3,}|pull-\d{3,}|release-[a-z0-9_.+-]+)\.md$/
];
// The build error for a release run entry outside a month folder; `check` looks for it.
const STRAY_RUN = "a release run entry that is not in a YYYY/MM folder";
const STRAY_RAW = "a raw copy that is not in a YYYY/MM folder";
const ENTRY_NAME = /^\d{4}\/\d{2}\/(?:ticket|pr)-\d{3,}\.md$/;
const GENERATED_FIELD = /^See (?:`## ([^`]+)`(?: and `## ([^`]+)`)? in|the text of) \[PR #(\d+)\]\(([^)\s]*)\)\.$/;

// Whether a field holds text that the build wrote. With the entry's PR and the field's name, only
// a pointer that the build can write for that field counts: to the entry's own PR, to the field's
// own sections (or to the whole text, for the first two fields), and to the PR's raw copy with
// the link the build writes: an entry is always two folders below `docs/history/`, so the link is
// `../../github/YYYY/MM/pull-N.md` wherever the entry moves. A person's citation of another PR,
// section or place in the same form is hand-written text, which the build keeps.
// A generated value with an indent is still generated, so the build fills it again.
export const isGenerated = (field_text, pr = null, field = null) => {
  const text = field_text.trim();
  if (text === NOT_RECORDED) {
    return true;
  }
  const match = GENERATED_FIELD.exec(text);
  if (match === null || pr === null) {
    return match !== null;
  }
  const index = FIELDS.findIndex(([name]) => name === field);
  const named = [match[1], match[2]].filter(Boolean);
  return (
    Number(match[3]) === pr &&
    new RegExp(`^\\.\\./\\.\\./github/\\d{4}/\\d{2}/pull-0*${pr}\\.md$`).test(match[4]) &&
    index !== -1 &&
    (named.length === 0 ? index < 2 : named.every((name) => FIELDS[index][1].includes(name)))
  );
};

// The parts of an entry file. Throws when a marker or a field is missing or out of order.
export function parseEntry(text) {
  const lines = text.split("\n");
  const header = lines.indexOf(HEADER_MARK);
  const fields = lines.indexOf(FIELDS_MARK);
  if (header === -1 || fields === -1 || fields < header) {
    throw new Error("a marker line is missing");
  }
  // A `##` line inside a code fence of a field is text of that field, not a heading. A fence
  // after a list or quote mark ends with its item, which this reader does not follow: refuse it.
  const [notes, ...parts] = sections(lines.slice(fields + 1).join("\n"));
  if (notes.listFence) {
    throw new Error("a field has a code fence after a list or quote mark, which the build does not read; put the fence at the left margin");
  }
  const wanted = FIELDS.map(([name]) => name);
  if (parts.map((part) => part.name).join("|") !== wanted.join("|")) {
    throw new Error(`the fields are not ${wanted.map((name) => `"${name}"`).join(", ")} in this order`);
  }
  // Only blank lines and the space at the end are taken away: the indent of the first line is
  // part of the text (an indented fence line is no fence).
  const fieldText = (from) => from.lines.join("\n").replace(/^(?:[ \t]*\n)+/, "").trimEnd();
  const values = {};
  for (const part of parts) {
    // A blank field holds no fact: it is a gap, as is an indented gap. Any other text is kept as
    // it is written: only the build knows the PR, and so whether a citation is generated
    // (`isGenerated` reads it trimmed).
    const bare = fieldText(part).trim();
    values[part.name] = bare === "" || bare === NOT_RECORDED ? NOT_RECORDED : fieldText(part);
  }
  return { notes: fieldText(notes), fields: values };
}

// The number of the PR that an entry is for, from its header (between the two marker lines):
// a `- PR:` line in a field is text, not the entry's PR. No such line, or two, gives null. With a
// marker line gone, the first such line of the file counts, so that the build goes on to name the
// missing marker.
function entryPull(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const header = lines.indexOf(HEADER_MARK);
  const fields = lines.indexOf(FIELDS_MARK);
  const marked = header !== -1 && fields > header;
  const found = (marked ? lines.slice(header + 1, fields) : lines).map((line) => /^- PR: \[#(\d+)\]/.exec(line)).filter(Boolean);
  return found.length === 1 || (!marked && found.length > 1) ? Number(found[0][1]) : null;
}

// A field points to a section of the PR body only when that section holds text (`headings` of
// the raw copy lists only those), and to the whole body only when it holds text of its own.
function generatedField(sections, pull, pullFile, entryFile, wholeText) {
  const present = sections.filter((name) => pull.headings.includes(name));
  const target = link(entryFile, pullFile, `PR #${pull.number}`);
  if (present.length > 0) {
    return `See ${present.map((name) => `\`## ${name}\``).join(" and ")} in ${target}.`;
  }
  return wholeText && pull.body_text === true ? `See the text of ${target}.` : NOT_RECORDED;
}

// The first tickets of the port were planned in the shared port spec, and one ticket recorded its
// manual run there only: the folder does not carry their numbers, so the list below names them.
const SHARED_SPEC = ".specify/specs/005-copilot-plugin-port";
const IN_SHARED_SPEC = new Set([6, 7, 8, 9, 10, 11, 12, 31]);

function planningFolder(root, number) {
  for (const folder of [".specify/specs", ".specify/bugs"]) {
    const dir = path.join(root, folder);
    if (fs.existsSync(dir)) {
      const name = fs.readdirSync(dir).sort().find((entry) => entry.startsWith(`${pad(number)}-`));
      if (name) {
        return `${folder}/${name}/`;
      }
    }
  }
  return IN_SHARED_SPEC.has(number) && fs.existsSync(path.join(root, SHARED_SPEC)) ? `${SHARED_SPEC}/` : null;
}

// What `build` writes: `files` (path -> text), `remove` (generated pages that have no content
// any more) and `errors` (files that `build` cannot read).
export function computeBuild(root) {
  const errors = [];
  const read = (file) => readText(path.join(root, file)).replace(/\r\n/g, "\n");
  // The kind of a file is the first word of its name: a top block with another kind is broken,
  // as it would leave the file out of the pages that count its kind.
  const tops = (dir, names, skip = null) => {
    const found = [];
    for (const file of listFiles(path.join(root, dir)).map((full) => posix(path.relative(root, full)))) {
      const name = skip !== null && file.startsWith(skip) ? null : names.exec(path.posix.basename(file));
      if (name !== null) {
        try {
          const top = parseTop(read(file));
          if (top.kind !== name[1]) {
            throw new Error(`the top block gives the kind ${JSON.stringify(String(top.kind))}, but the file name gives "${name[1]}"`);
          }
          if (!namesItem(file, top)) {
            throw new Error("the top block names another item than the file name");
          }
          const bad = Object.entries(TOP_FIELDS[top.kind] ?? {}).find(([key, type]) => !fieldIs(top[key], type));
          if (bad !== undefined) {
            throw new Error(`the top block has no valid \`${bad[0]}\``);
          }
          if (top.kind === "pull" && (top.state === "merged" || top.merged_at !== null) && (typeof top.merged_at !== "string" || typeof top.merge_commit !== "string")) {
            throw new Error("the top block of a merged PR has no `merged_at` or no `merge_commit`");
          }
          found.push({ file, ...top });
        } catch (error) {
          errors.push(`${file}: ${error.message}`);
        }
      }
    }
    return found;
  };
  const raw = tops(RAW, /^(issue|pull|release)-.*\.md$/);
  const issues = raw.filter((item) => item.kind === "issue");
  const pulls = raw.filter((item) => item.kind === "pull");
  const releases = raw.filter((item) => item.kind === "release");
  // A raw copy of a release whose tag starts with `run-` is a release, not a run entry.
  const runs = tops(HISTORY, /^(release-run)-.*\.md$/, `${RAW}/`);

  const files = new Map();
  const entries = [];
  const movedEntries = [];
  const entryByPull = new Map();
  for (const full of listFiles(path.join(root, HISTORY))) {
    const file = posix(path.relative(root, full));
    if (ENTRY_NAME.test(file.slice(HISTORY.length + 1))) {
      let pr;
      try {
        pr = entryPull(read(file));
      } catch (error) {
        errors.push(`${file}: ${error.message}`);
        continue;
      }
      if (pr !== null) {
        entryByPull.set(pr, [...(entryByPull.get(pr) ?? []), file]);
      } else {
        // The PR line says whose entry the file is. Without it the command cannot move the
        // entry with its PR, and could take its text for another PR.
        errors.push(`${file}: an entry with no \`- PR: [#n]\` line in its header, or with two; keep one such line, or delete the file`);
      }
    }
  }
  // An entry says that a change is on `main`. A PR that merged into another branch has its raw
  // copy and no entry: its change reaches `main` only with the PR of that branch.
  const merged = pulls
    .filter((pull) => pull.state === "merged" && pull.base === "main")
    .sort((a, b) => (a.merged_at < b.merged_at ? -1 : a.merged_at > b.merged_at ? 1 : a.number - b.number));
  const taken = new Set();
  for (const pull of merged) {
    const match = /^\[#(\d+)\]/.exec(pull.title);
    const ticket = match && !taken.has(Number(match[1])) ? Number(match[1]) : null;
    if (ticket !== null) {
      taken.add(ticket);
    }
    const issue = match ? issues.find((item) => item.number === Number(match[1])) : null;
    const file = `${HISTORY}/${month(pull.merged_at)}/${ticket !== null ? `ticket-${pad(ticket)}` : `pr-${pad(pull.number)}`}.md`;

    let state = "merged, not a release";
    if (pull.version_set) {
      const tag = `v${pull.version_set}`;
      const release = releases.find((item) => item.tag === tag && !item.draft && !item.gone && item.tag_commit === pull.merge_commit);
      const run = runs.find((item) => item.version === tag && item.pr === pull.number && !item.gone);
      const runText = run ? link(file, run.file, "release run") : null;
      state = release
        ? `released as ${tag} (${link(file, release.file, "release")}, ${runText ?? "no release run table on the PR"})`
        : `merged with version ${pull.version_set}, not released${runText ? ` (${runText})` : ""}`;
    }
    let planning = "none";
    let issueLine = "none (a PR with no ticket)";
    if (match) {
      const number = Number(match[1]);
      const folder = planningFolder(root, number);
      planning = folder
        ? link(file, folder, folder, { code: true })
        : issue?.headings.includes("Plan comparison")
          ? `the \`## Plan comparison\` of ${link(file, issue.file, `issue #${number}`)}`
          : "none in the repo";
      const label = issue?.labels.find((name) => TYPE_LABELS.includes(name));
      issueLine = issue
        ? `${link(file, issue.file, `#${number}`)}, ${label ? `label ${codeSpan(label)}` : "no type label"}`
        : `#${number} (no raw copy)`;
    }
    // A later PR of the same ticket has its own entry, under its own number and title.
    const title =
      ticket !== null ? `#${ticket} ${issue?.title ?? pull.title.replace(/^\[#\d+\]\s*/, "")}` : `PR #${pull.number} ${pull.title}`;
    const header = [
      `- Issue: ${issueLine}`,
      `- PR: ${link(file, pull.file, `#${pull.number}`)}, merged ${day(pull.merged_at)}`,
      `- Commit on \`main\`: \`${pull.merge_commit}\``,
      `- State: ${state}`,
      `- Planning notes: ${planning}`
    ];

    // The entry of this PR can be at another path: its path comes from the PR title, and a title
    // can be edited after the merge. Its notes and fields move with it, and the old file goes.
    // The PR that the file at the target path names: a number, null (no PR line), or undefined (no file).
    let at;
    try {
      at = fs.existsSync(path.join(root, file)) ? entryPull(read(file)) : undefined;
    } catch (error) {
      // The loop over the entries above names a file it read; a folder at this path it never saw.
      if (!errors.some((problem) => problem.startsWith(`${file}: `))) {
        errors.push(`${file}: ${error.message}`);
      }
      continue;
    }
    const paths = entryByPull.get(pull.number) ?? [];
    // Two files for this PR, and neither is at the target path: the command cannot know which
    // one holds the text to keep, so a person must remove one.
    if (at !== pull.number && paths.length > 1) {
      errors.push(`${paths.join(" and ")}: both are an entry of PR #${pull.number}; keep one and delete the other`);
      continue;
    }
    const prior = at === pull.number ? file : (paths[0] ?? null);
    // A file at the target path that names another PR is not this entry: its text belongs to
    // that PR. A file with no PR line is an error of its own (above), and is never replaced.
    if (at === null) {
      continue;
    }
    // A file that names a PR with no entry of its own in this build (not merged into `main`, or
    // no raw copy) will not move away, so its text would be lost.
    if (typeof at === "number" && at !== pull.number && !merged.some((other) => other.number === at)) {
      errors.push(`${file}: the entry of PR #${at} is in the way of the entry of PR #${pull.number}`);
      continue;
    }
    const source = prior;
    let old = { notes: "", fields: {} };
    if (source !== null) {
      try {
        old = parseEntry(read(source));
      } catch (error) {
        errors.push(`${source}: ${error.message}`);
        continue;
      }
    }
    // Each other file that names this PR goes: the old path of a move, also when an earlier run
    // stopped after it wrote the new path and before it removed the old one. Such a file holds
    // the same hand-written text. A file with other hand-written text is not removed on a
    // guess: a person keeps one.
    const byHand = (entry) => JSON.stringify([entry.notes, FIELDS.map(([name]) => (isGenerated(entry.fields[name] ?? "", pull.number, name) ? null : entry.fields[name]))]);
    const others = paths.filter((other) => other !== file);
    const differs = others.filter((other) => {
      try {
        return byHand(parseEntry(read(other))) !== byHand(old);
      } catch {
        return true;
      }
    });
    if (differs.length > 0) {
      errors.push(`${[file, ...differs].join(" and ")}: both are an entry of PR #${pull.number} with other text; keep one and delete the other`);
      continue;
    }
    movedEntries.push(...others);
    const fields = FIELDS.map(([name, sections], index) => {
      const fresh = generatedField(sections, pull, pull.file, file, !match && index < 2);
      const kept = old.fields[name];
      return [name, kept !== undefined && !isGenerated(kept, pull.number, name) ? kept : fresh];
    });
    files.set(
      file,
      [
        `# ${literal(title)}`,
        "",
        HEADER_MARK,
        ...header,
        FIELDS_MARK,
        ...(old.notes ? [old.notes] : []),
        ...fields.flatMap(([name, text]) => ["", `## ${name}`, "", text]),
        ""
      ].join("\n")
    );
    entries.push({ file, title, pull, state, fields, date: pull.merged_at });
  }

  // The index of each month.
  const months = new Map();
  const inMonth = (key) => months.get(key) ?? months.set(key, { entries: [], runs: [], raw: [] }).get(key);
  entries.forEach((entry) => inMonth(month(entry.date)).entries.push(entry));
  for (const run of runs) {
    // The month of a release run entry is its folder, where the export put it.
    const key = /^(\d{4}\/\d{2})\/release-run-[^/]+$/.exec(run.file.slice(HISTORY.length + 1))?.[1];
    if (key === undefined) {
      errors.push(`${run.file}: ${STRAY_RUN} of ${HISTORY}`);
    } else {
      inMonth(key).runs.push(run);
    }
  }
  for (const item of raw) {
    const key = /^(\d{4}\/\d{2})\/[^/]+$/.exec(item.file.slice(RAW.length + 1))?.[1];
    if (key === undefined) {
      errors.push(`${item.file}: ${STRAY_RAW} of ${RAW}`);
    } else {
      inMonth(key).raw.push(item);
    }
  }
  const plain = (text) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  for (const [key, group] of months) {
    const file = `${HISTORY}/${key}/README.md`;
    // By time; the full time stamp keeps #5 before #10 on one day.
    const lines = [
      ...group.entries.map((entry) => [
        entry.date,
        `- ${day(entry.date)}: ${link(file, entry.file, entry.title)}. Commit \`${entry.pull.merge_commit.slice(0, 7)}\`, ` +
          `PR #${entry.pull.number}, ${plain(entry.state)}.`
      ]),
      ...group.runs.map((run) => [run.date, `- ${day(run.date)}: ${link(file, run.file, `Release run ${run.version}`)}, PR #${run.pr}${run.gone ? ", no longer on GitHub" : ""}.`])
    ]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
      .map(([, line]) => line);
    if (lines.length > 0) {
      files.set(
        file,
        `# History of ${key.replace("/", "-")}\n\nBuilt by \`npm run history\`. Do not edit.\n\n${lines.join("\n")}\n` +
          // A month can hold a merge or a release run and no item that was created in it.
          (group.raw.length > 0 ? `\nThe raw copies of this month: ${link(file, `${RAW}/${key}/README.md`, "list")}.\n` : "")
      );
    }
    if (group.raw.length > 0) {
      const rawFile = `${RAW}/${key}/README.md`;
      const rawLines = group.raw.map((item) => `- ${link(rawFile, item.file, rawTitle(item))}, ${rawState(item)}`);
      files.set(rawFile, `# Raw copies of ${key.replace("/", "-")}\n\nBuilt by \`npm run history\`. Do not edit.\n\n${rawLines.join("\n")}\n`);
    }
  }

  // Decision records.
  const decisions = [];
  const numbers = new Map();
  for (const full of listFiles(path.join(root, DECISIONS))) {
    const name = path.posix.basename(full);
    const match = /^(\d{4})-.+\.md$/.exec(name);
    // A record is a file of the folder itself; a subfolder holds no record.
    if (match && path.posix.dirname(posix(path.relative(root, full))) === DECISIONS) {
      let text;
      try {
        text = read(`${DECISIONS}/${name}`);
      } catch (error) {
        errors.push(`${DECISIONS}/${name}: ${error.message}`);
        continue;
      }
      const status = /^- Status: (.+)$/m.exec(text)?.[1] ?? "no status line";
      decisions.push({
        name,
        title: /^# (.+)$/m.exec(text)?.[1] ?? name,
        status: plain(status),
        date: /^- Date: (.+)$/m.exec(text)?.[1] ?? "no date line"
      });
      numbers.set(match[1], [...(numbers.get(match[1]) ?? []), name]);
    }
  }
  for (const [number, names] of numbers) {
    if (names.length > 1) {
      errors.push(`${DECISIONS}: ${names.join(" and ")} have the same number ${number}`);
    }
  }
  files.set(
    `${DECISIONS}/README.md`,
    "# Decision records\n\nBuilt by `npm run history`. Do not edit. The rules for a record are in " +
      `${link(`${DECISIONS}/README.md`, "docs/development.md", "docs/development.md")} ("History").\n\n` +
      `${decisions.map((d) => `- [${closeSafe(d.title)}](${d.name}): ${d.status}, ${d.date}`).join("\n")}\n`
  );

  // The gap list.
  const gapsFile = `${HISTORY}/gaps.md`;
  const gaps = entries.flatMap((entry) =>
    entry.fields
      .filter(([, text]) => text === NOT_RECORDED)
      .map(([name]) => `- ${link(gapsFile, entry.file, entry.title)}: ${name}`)
  );
  files.set(
    gapsFile,
    "# Gaps\n\nBuilt by `npm run history`. Do not edit. Each line is a field of an entry that says `not recorded`: " +
      `no source gives the fact yet.\n\n${gaps.length > 0 ? gaps.join("\n") : "No gaps."}\n`
  );

  // The open list and the current state.
  const live = (item) => !item.gone;
  const openIssues = issues.filter((item) => live(item) && item.state === "open").sort((a, b) => a.number - b.number);
  const openPulls = pulls.filter((item) => live(item) && item.state === "open").sort((a, b) => a.number - b.number);
  const openLine = (from, item, prefix = "") =>
    `- ${link(from, item.file, `${prefix}#${item.number} ${item.title}`)}` +
    `${item.labels.length > 0 ? ` (${item.labels.map(codeSpan).join(", ")})` : ""}` +
    `${item.labels.includes("question") ? ": waits for the owner" : ""}`;
  const openFile = `${HISTORY}/open.md`;
  const openList = (from, items) => (items.length > 0 ? items.map((item) => openLine(from, item)).join("\n") : "None.");
  files.set(
    openFile,
    "# Open issues and PRs\n\nBuilt by `npm run history`. Do not edit. The state is that of the last export.\n\n" +
      `## Issues\n\n${openList(openFile, openIssues)}\n\n## PRs\n\n${openList(openFile, openPulls)}\n`
  );

  const stateFile = `${HISTORY}/current-state.md`;
  // The newest event that the raw copies hold. GitHub's own "updated" time is not used: it also
  // changes when an export PR refers to the issue, so each export would change the page again.
  const stamp =
    [...raw, ...runs]
      .flatMap((item) => [item.created_at, item.closed_at, item.merged_at, item.published_at, item.date])
      .filter((value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value))
      .sort()
      .pop() ?? "";
  // A hand edit can take the publish time away; the time the release was made stands in.
  const time = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value);
  const published = (item) => (time(item.published_at) ? item.published_at : time(item.created_at) ? item.created_at : "");
  const lastRelease = releases
    .filter((item) => live(item) && !item.draft)
    .sort((a, b) => (published(a) < published(b) ? -1 : published(a) > published(b) ? 1 : (Number(a.id) || 0) - (Number(b.id) || 0)))
    .pop();
  // The page fits on about one screen: the 10 newest open items, issues and PRs together. The
  // full lists are in open.md.
  const openItems = [...openIssues, ...openPulls].sort((a, b) =>
    a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : b.number - a.number
  );
  const openShown =
    openItems.length > 0 ? openItems.slice(0, 10).map((item) => openLine(stateFile, item, item.kind === "pull" ? "PR " : "")).join("\n") : "None.";
  const recent = [...entries].reverse().slice(0, 5);
  files.set(
    stateFile,
    [
      "# Current state",
      "",
      "Built by `npm run history`. Do not edit. Read this page first, then check the files it links to: notes get old.",
      "",
      `- Newest event in the raw copies: ${stamp === "" ? "no export yet" : stamp}`,
      `- Last release: ${lastRelease ? `${link(stateFile, lastRelease.file, lastRelease.tag)}, published ${day(published(lastRelease))}` : "none"}`,
      `- Decision records: ${decisions.length} (${link(stateFile, `${DECISIONS}/README.md`, "list")})`,
      `- Gaps in the record: ${gaps.length} (${link(stateFile, gapsFile, "list")})`,
      `- All entries by month: ${link(stateFile, `${HISTORY}/README.md`, "index")}`,
      "",
      "## Last merged changes",
      "",
      recent.length > 0
        ? recent.map((entry) => `- ${day(entry.date)}: ${link(stateFile, entry.file, entry.title)}, ${plain(entry.state)}`).join("\n")
        : "None.",
      "",
      `## Open (${openIssues.length} issues, ${openPulls.length} PRs)`,
      "",
      openShown,
      "",
      `The newest ${Math.min(openItems.length, 10)} of ${openItems.length}. All of them: ${link(stateFile, openFile, "open issues and PRs")}.`,
      ""
    ].join("\n")
  );

  const indexFile = `${HISTORY}/README.md`;
  const monthLines = [...months.keys()].sort().map((key) => {
    const group = months.get(key);
    const entryPart =
      group.entries.length + group.runs.length > 0
        ? `${link(indexFile, `${HISTORY}/${key}/README.md`, key.replace("/", "-"))}: ${countOf(group.entries.length, "merged change")}, ${countOf(group.runs.filter((run) => !run.gone).length, "release run")}`
        : `${key.replace("/", "-")}: no merged change`;
    return `- ${entryPart}${group.raw.length > 0 ? `; ${link(indexFile, `${RAW}/${key}/README.md`, countOf(group.raw.length, "raw copy", "raw copies"))}` : ""}`;
  });
  files.set(
    indexFile,
    [
      "# History",
      "",
      "Built by `npm run history`. Do not edit. What this folder holds and who writes it: " +
        `${link(indexFile, "docs/development.md", "docs/development.md")} ("History").`,
      "",
      `- ${link(indexFile, stateFile, "Current state")}: where the work stands now.`,
      `- ${link(indexFile, openFile, "Open issues and PRs")}.`,
      `- ${link(indexFile, gapsFile, "Gaps")}: facts that no source gives yet.`,
      `- ${link(indexFile, `${DECISIONS}/README.md`, "Decision records")}.`,
      "",
      "## Months",
      "",
      monthLines.length > 0 ? monthLines.join("\n") : "None.",
      ""
    ].join("\n")
  );

  const remove = listFiles(path.join(root, HISTORY))
    .map((full) => posix(path.relative(root, full)))
    .filter((file) => !files.has(file) && (path.posix.basename(file) === "README.md" || movedEntries.includes(file)));
  return { files, remove, errors, entries };
}

function rawTitle(item) {
  if (item.kind === "issue") {
    return `Issue #${item.number}: ${item.title}`;
  }
  return item.kind === "pull" ? `PR #${item.number}: ${item.title}` : `Release ${item.tag}`;
}

function rawState(item) {
  if (item.gone) {
    return "no longer on GitHub";
  }
  return item.kind === "release" ? (item.draft ? "draft" : "published") : item.state;
}

// Two steps: first each changed file is written in full beside its target, then all of them
// take their names. So a write that fails leaves every old file as it was. That matters when
// entries change places: one entry's new text must not replace another entry's old text
// before that one is safe too.
//
// Between the two steps a marker file says that every pending file is complete. From then on
// the pending files are the only copy of some new text, so they are never deleted: when a
// rename fails, or the process stops, the next run finds the marker and finishes the renames.
const MARKER = `${HISTORY}/.all-pending-files-are-complete`;

// The first folder on the way to a file of the repo that is a link (or a Windows junction), or
// null. A write or a delete through it could reach a file outside the repo.
function linkedFolder(root, file) {
  let at = root;
  for (const part of path.posix.dirname(file).split("/").filter((name) => name !== "" && name !== ".")) {
    at = path.join(at, part);
    if (fs.lstatSync(at, { throwIfNoEntry: false })?.isSymbolicLink()) {
      return posix(path.relative(root, at));
    }
  }
  return null;
}

function writeAll(root, files, write, rename = fs.renameSync, remove = []) {
  for (const file of [...files.keys(), ...remove, MARKER]) {
    const link = linkedFolder(root, file);
    if (link !== null) {
      throw new Failure(2, `${link}: a link, not a folder, on the way to ${file}; no file of this run was written. Replace it with a folder, then run the command again.`);
    }
  }
  const pending = [];
  try {
    for (const [file, text] of files) {
      const full = path.join(root, file);
      if (!fs.existsSync(full) || fs.readFileSync(full, "utf8") !== text) {
        try {
          write(`${full}.pending`, text);
        } catch (error) {
          throw new Failure(2, `cannot write ${file}: ${error.message}`);
        }
        pending.push(full);
      }
    }
  } catch (error) {
    for (const full of pending) {
      fs.rmSync(`${full}.pending`, { force: true });
    }
    throw error;
  }
  if (pending.length === 0 && remove.length === 0) {
    return;
  }
  // The marker also holds the old paths to delete, so a later run of any command can finish.
  const marker = path.join(root, MARKER);
  try {
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    write(marker, JSON.stringify(remove)); // written whole, or not at all
  } catch (error) {
    for (const full of pending) {
      fs.rmSync(`${full}.pending`, { force: true });
    }
    throw new Failure(2, `cannot write ${MARKER}: ${error.message}`);
  }
  finishPending(root, pending, rename);
}

// Give each complete pending file its name, delete the old paths that the marker lists, then
// remove the marker.
function finishPending(root, targets, rename = fs.renameSync) {
  for (const full of targets) {
    try {
      rename(`${full}.pending`, full);
    } catch (error) {
      throw new Failure(2, `cannot write ${posix(path.relative(root, full))}: ${error.message}. Run the command again to finish.`);
    }
  }
  const marker = path.join(root, MARKER);
  let remove;
  try {
    remove = JSON.parse(fs.readFileSync(marker, "utf8"));
    if (!Array.isArray(remove)) {
      throw new Error("it holds no list");
    }
  } catch (error) {
    // The list of old paths is lost. Nothing is deleted on a guess: `check` names what is left.
    throw new Failure(2, `cannot read ${MARKER}: ${error.message}. Delete that file, then run \`npm run history -- check\`.`);
  }
  for (const file of remove) {
    // Only a file of the history folder, whatever the marker says.
    if (typeof file === "string" && file.startsWith(`${HISTORY}/`) && !file.includes("\\") && path.posix.normalize(file) === file) {
      const link = linkedFolder(root, file);
      if (link !== null) {
        // The marker stays, so the delete is done after the link is replaced by a folder.
        throw new Failure(2, `${link}: a link, not a folder, on the way to ${file}; replace it with a folder, then run the command again to finish`);
      }
      try {
        fs.rmSync(path.join(root, file), { force: true });
      } catch (error) {
        throw new Failure(2, `cannot delete ${file}: ${error.message}. Run the command again to finish.`);
      }
    }
  }
  fs.rmSync(marker, { force: true });
}

// The text goes to a file next to the target, which then takes the target's name. A write that
// stops half-way leaves the old file whole: an entry can hold text that no export can make again.
export function defaultWrite(full, text, writeFile = fs.writeFileSync) {
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const partial = `${full}.partial`;
  // The partial file is made new ("wx"): a file or link of that name that this call did not make
  // stops the write, and is neither written through nor removed.
  let made = false;
  try {
    try {
      fs.closeSync(fs.openSync(partial, "wx"));
    } catch (error) {
      if (error.code === "EEXIST") {
        error.message = `${partial} is there already: a run that stopped left it, or it is another file; delete it if it is a leftover`;
      }
      throw error;
    }
    made = true;
    writeFile(partial, text);
    fs.renameSync(partial, full);
  } catch (error) {
    if (made) {
      fs.rmSync(partial, { force: true });
    }
    throw error;
  }
}

// What an earlier run left when it stopped. A `.partial` file is half-written: it goes. With the
// marker, every `.pending` file is complete and the renames are finished here. Without the
// marker the set of `.pending` files is not complete, so they go and the old files stay.
// Only the command writes in `docs/history/`. In `docs/decisions/` it writes the top `README.md`
// alone, so a person's own draft with such a name, or in a subfolder, is left there.
function dropLeftovers(root, rename = fs.renameSync) {
  const left = [
    ...listFiles(path.join(root, HISTORY)),
    // Only the index at the top of the folder: a draft in a subfolder is a person's.
    ...[".partial", ".pending", ".pending.partial"].map((end) => path.join(root, DECISIONS, `README.md${end}`)).filter((name) => fs.lstatSync(name, { throwIfNoEntry: false })?.isFile())
  ];
  // The listing goes into a folder that is a link: nothing is deleted or renamed through one,
  // also not the marker or the index of the decision records.
  for (const file of [MARKER, `${DECISIONS}/README.md`, ...left.filter((name) => /\.(?:partial|pending)$/.test(name)).map((full) => posix(path.relative(root, full)))]) {
    const link = linkedFolder(root, file);
    if (link !== null) {
      throw new Failure(2, `${link}: a link, not a folder, on the way to ${file}; no file of this run was written. Replace it with a folder, then run the command again.`);
    }
  }
  for (const full of left.filter((name) => name.endsWith(".partial"))) {
    fs.rmSync(full, { force: true });
  }
  const pending = left.filter((name) => name.endsWith(".pending"));
  if (fs.existsSync(path.join(root, MARKER))) {
    finishPending(root, pending.map((name) => name.slice(0, -".pending".length)), rename);
  } else {
    for (const full of pending) {
      fs.rmSync(full, { force: true });
    }
  }
}

export function build(root, { write = defaultWrite, rename = fs.renameSync } = {}) {
  dropLeftovers(root, rename);
  const result = computeBuild(root);
  if (result.errors.length > 0) {
    // Cleaned by the patterns: the build command has no word list.
    throw new Failure(2, result.errors.map((error) => tidy(error, [])).join("\n"));
  }
  writeAll(root, result.files, write, rename, result.remove);
  return result;
}

// ---------------------------------------------------------------------------------------------
// Check

// Whether a path of the repo names a file or folder in exactly this letter case: GitHub's paths
// are case-sensitive, and a disk on Windows or macOS is not.
function existsExactly(root, rel) {
  let dir = root;
  for (const part of rel.split("/").filter((name) => name !== "" && name !== ".")) {
    let names;
    try {
      names = fs.readdirSync(dir);
    } catch {
      return false;
    }
    if (!names.includes(part)) {
      return false;
    }
    dir = path.join(dir, part);
  }
  return true;
}

function deadLinks(root, file, input) {
  const dead = [];
  // Text in a code block or a code span is no link in Markdown (an example, or a label name
  // that holds `](`): it is blanked. A backtick opener with a backtick after it opens no block.
  // shortcut: a code block after a quote or list mark, or an indented one, is still read, so a
  // link in it can be reported as dead (check fails, nothing is hidden); read those too if a
  // record ever needs such an example.
  let fence = null;
  const unfenced = input.split("\n").map((line) => {
    const mark = /^ {0,3}(`{3,}(?!.*`)|~{3,})/s.exec(line);
    if (fence !== null) {
      if (mark !== null && mark[1][0] === fence[0] && mark[1].length >= fence.length && /^ {0,3}[`~]+[ \t]*$/.test(line)) {
        fence = null;
      }
      return "";
    }
    if (mark !== null) {
      fence = mark[1];
      return "";
    }
    return line;
  }).join("\n");
  const text = blankCode(unfenced);
  // An inline link (with a title, or its target in angle brackets, also over two lines) and a
  // reference definition (not a footnote, `[^1]:`). A `](` that neither form reads is reported,
  // so that no link is skipped unread.
  const title = String.raw`(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\((?:[^)\\\n]|\\.)*\))`;
  const inline = new RegExp(String.raw`\]\([ \t]*(?:\n[ \t]*)?(?:<([^>\n]*)>|([^) \t\n]+))(?:[ \t]*(?:\n[ \t]*)?${title})?[ \t]*(?:\n[ \t]*)?\)`, "g");
  // A definition after a quote or list mark counts too.
  // Each space belongs to one part of the pattern, so a long row of marks cannot make it slow.
  const reference = /^[ \t]*(?:(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]))[ \t]*)*\[(?!\^)[^\]\n]+\]:[ \t]*(?:\n[ \t]*)?(?:<([^>\n]*)>|([^ \t\n]+))/gm;
  const inlines = [...text.matchAll(inline)];
  const read = new Set(inlines.map((match) => match.index));
  for (const open of text.matchAll(/\]\(/g)) {
    if (!read.has(open.index)) {
      dead.push(`${file}: a link that check cannot read, at line ${text.slice(0, open.index).split("\n").length}; write it as [text](target)`);
    }
  }
  for (const match of [...inlines, ...text.matchAll(reference)]) {
    // CommonMark drops the backslash of an escaped punctuation mark; any other backslash stays
    // in the URL on GitHub, so the link goes nowhere.
    const link = (match[1] ?? match[2]).replace(/\\([!-/:-@[-`{-~])/g, "$1");
    const target = link.split("#")[0];
    if (target.includes("\\")) {
      dead.push(`${file}: the link to ${link} holds a backslash, which GitHub keeps in the URL`);
    } else if (/^(?:\/\/|[a-z]:|file:)/i.test(target)) {
      // `//host/path` names another site, and `C:/...` or `file:` a path on one disk.
      dead.push(`${file}: the link to ${link} points outside the repo`);
    } else if (target !== "" && !/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      // As GitHub reads it: a link that starts with `/` is from the root of the repo, any other
      // from the file's folder.
      const rel = path.posix.normalize(target.startsWith("/") ? target.slice(1) || "." : path.posix.join(path.posix.dirname(file), target));
      // A link that leaves the repo goes nowhere on GitHub, even when a file is there on this
      // disk (a worktree sits inside the main checkout), and also when it comes back in by the
      // name of the checkout's folder.
      if (rel === ".." || rel.startsWith("../")) {
        dead.push(`${file}: the link to ${link} points outside the repo`);
      } else if (!existsExactly(root, rel)) {
        dead.push(`${file}: the link to ${link} points to no file`);
      }
    }
  }
  return dead;
}

// The text with each code span blanked, read from left to right as CommonMark does: a backslash
// escapes the next character outside a code span, never in one, and a run of backticks opens a
// span that the next run of the same length in its paragraph closes. A paragraph ends at a blank
// line or at a line that starts another block (a list item, a heading, a quote, a table row, a
// thematic break). An escaped backtick, `[` or `]` is blanked, as it opens no span and no link;
// any other escape stays, for the link reader.
function blankCode(text) {
  const blockStart = /\n(?=[ \t]*(?:\n|$|[-*+][ \t]|\d{1,9}[.)][ \t]|#{1,6}(?:[ \t]|\n|$)|>|\||(?:[-*_][ \t]*){3,}(?:\n|$)|(?:=+|-+)[ \t]*(?:\n|$)))/g;
  let out = "";
  let at = 0;
  let doubtUntil = -1; // the end of a paragraph in which a run found no closing run
  while (at < text.length) {
    if (text[at] === "\\" && /[\\`[\]]/.test(text[at + 1] ?? "")) {
      out += text[at + 1] === "\\" ? "\\\\" : "  ";
      at += 2;
      continue;
    }
    if (text[at] === "`") {
      let end = at;
      while (text[end] === "`") {
        end += 1;
      }
      const run = end - at;
      const close = new RegExp(`(?<!\`)\`{${run}}(?!\`)`, "g");
      close.lastIndex = end;
      const found = close.exec(text);
      blockStart.lastIndex = end;
      const paragraphEnd = blockStart.exec(text)?.index ?? text.length;
      // After a run that no run closed, GitHub can pair the later backticks of the paragraph in
      // another way: a span there that holds `](` is read as it is, as the link in it can be
      // real, and a link read in true code only makes check fail.
      const unsure = at < doubtUntil && text.slice(end, found?.index ?? end).includes("](");
      if (found !== null && found.index < paragraphEnd && !unsure) {
        out += " ".repeat(found.index + run - at);
        at = found.index + run;
      } else {
        if (found === null || found.index >= paragraphEnd) {
          const blank = /\n[ \t]*(?:\n|$)/g;
          blank.lastIndex = end;
          doubtUntil = Math.max(doubtUntil, blank.exec(text)?.index ?? text.length);
        }
        out += text.slice(at, end);
        at = end;
      }
      continue;
    }
    out += text[at];
    at += 1;
  }
  return out;
}

// The problems that `check` reports. `gitShow(ref, file)` gives a file's text at a ref, or null;
// `changedPaths(ref)` gives the paths that differ from the ref.
export function check(root, { terms = [], exportBase = null, gitShow = null, changedPaths = null, dropped = new Set() } = {}) {
  const { files, remove, errors } = computeBuild(root);
  const problems = [...errors];
  const onDisk = (file) => {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) {
      return null;
    }
    try {
      return readText(full).replace(/\r\n/g, "\n");
    } catch (error) {
      const problem = `${file}: ${error.message}`; // once, also when the build named it
      if (!problems.includes(problem)) {
        problems.push(problem);
      }
      return "";
    }
  };
  for (const [file, text] of files) {
    const now = onDisk(file);
    if (now === null) {
      problems.push(`${file}: missing; run \`npm run history -- build\``);
    } else if (now !== text) {
      problems.push(`${file}: stale; run \`npm run history -- build\``);
    }
  }
  for (const file of remove) {
    problems.push(`${file}: a file that \`build\` would remove; run \`npm run history -- build\``);
  }
  // A link is no file of the record: `check` does not follow it, so it would not be checked.
  for (const dir of [HISTORY, DECISIONS]) {
    listFiles(path.join(root, dir), { links: true }).forEach((full) => problems.push(`${posix(path.relative(root, full))}: a link, not a file`));
  }
  const historyFiles = listFiles(path.join(root, HISTORY)).map((full) => posix(path.relative(root, full)));
  const decisionFiles = listFiles(path.join(root, DECISIONS)).map((full) => posix(path.relative(root, full)));
  for (const file of historyFiles) {
    const name = file.slice(HISTORY.length + 1);
    // A release run entry outside a month folder has its own message already.
    if (!KNOWN_NAMES.some((re) => re.test(name)) && !errors.some((error) => error.startsWith(`${file}: ${STRAY_RUN}`) || error.startsWith(`${file}: ${STRAY_RAW}`))) {
      problems.push(`${file}: a file name that the history folder does not use`);
    }
  }
  for (const file of [...historyFiles, ...decisionFiles]) {
    const text = onDisk(file);
    const name = file.slice(HISTORY.length + 1);
    const copied = file.startsWith(`${RAW}/`) && !file.endsWith("/README.md");
    const run = isRunEntry(file);
    if (!copied && !run) {
      problems.push(...deadLinks(root, file, text));
    }
    // An entry that the build refused, or whose PR copy it refused, has its own message already.
    const pr = entryPull(text ?? "");
    const refusedEntry = errors.some((error) => error.includes(file) || (pr !== null && new RegExp(`/pull-0*${pr}\\.md: `).test(error)));
    if (file.startsWith(`${HISTORY}/`) && ENTRY_NAME.test(name) && !files.has(file) && !remove.includes(file) && !refusedEntry) {
      problems.push(`${file}: an entry with no merged PR in the raw copies`);
    }
    for (const find of scanFile(text, terms)) {
      problems.push(`${file}:${find.line}: ${find.kind}`);
    }
  }

  if (exportBase !== null) {
    // A raw copy is named by its top block, an entry by the PR in its header.
    const idOf = (text) => {
      try {
        const top = parseTop(text.replace(/\r\n/g, "\n"));
        return itemId(top);
      } catch {
        const pr = entryPull(text);
        return pr === null ? null : `entry|${pr}`;
      }
    };
    const idsOnDisk = new Set(historyFiles.map((file) => idOf(onDisk(file))).filter(Boolean));
    // The base text of each entry whose file changed, by its PR. An entry can move to a path
    // that another entry held, so the compare below goes by the PR, not by the path.
    const baseEntries = new Map();
    for (const file of changedPaths(exportBase)) {
      if (!file.startsWith(`${HISTORY}/`) && file !== `${DECISIONS}/README.md`) {
        problems.push(`${file}: changed, but an export changes only ${HISTORY}/ and ${DECISIONS}/README.md`);
        continue;
      }
      // The base text is needed for a file that is gone and for an entry; a new raw copy has none.
      const isEntry = ENTRY_NAME.test(file.slice(HISTORY.length + 1));
      const gone = onDisk(file) === null;
      // Also for a release copy: its file name comes from a tag, so another release can take it.
      const isRelease = isRawRelease(file);
      const before =
        path.posix.basename(file) === "README.md" || (!gone && !isEntry && !isRelease) ? null : gitShow(exportBase, file);
      const id = before === null ? null : idOf(before);
      if (id?.startsWith("entry|")) {
        baseEntries.set(id, before);
      }
      // An export deletes a file only when its item moved to another path, or when it is the copy
      // of an export PR (`dropped`).
      if (before !== null && gone && (id === null || (!idsOnDisk.has(id) && !dropped.has(id)))) {
        problems.push(`${file}: deleted, but an export deletes only the old path of an item that moved, or the copy of an export PR`);
      } else if (before !== null && !gone && id !== null && !idsOnDisk.has(id)) {
        // The file is still there, but it now holds another item.
        problems.push(
          id.startsWith("entry|")
            ? `${file}: the entry of PR #${id.slice(6)} is gone, and its file holds another entry`
            : `${file}: the copy of the item in ${exportBase} is gone, and its file holds another item`
        );
      }
    }
    for (const file of historyFiles.filter((name) => ENTRY_NAME.test(name.slice(HISTORY.length + 1)))) {
      let head;
      try {
        head = parseEntry(onDisk(file));
      } catch {
        continue; // already in `errors`
      }
      // The base text of the same PR: from a changed path, or from this path when it did not move.
      const id = idOf(onDisk(file));
      let baseText = baseEntries.get(id) ?? null;
      if (baseText === null) {
        const same = gitShow(exportBase, file);
        baseText = same !== null && idOf(same) === id ? same : null;
      }
      let base = null;
      try {
        base = baseText === null ? null : parseEntry(baseText.replace(/\r\n/g, "\n"));
      } catch {
        base = null;
      }
      if (head.notes !== (base?.notes ?? "")) {
        problems.push(`${file}: the note lines changed by hand`);
      }
      const pr = entryPull(onDisk(file));
      for (const [name] of FIELDS) {
        const before = base?.fields[name];
        const byHand = !isGenerated(head.fields[name], pr, name) || (before !== undefined && !isGenerated(before, pr, name));
        // A field that a person completed must stay as it is: an export may not add, change or remove one.
        if (byHand && head.fields[name] !== before) {
          problems.push(`${file}: the field "${name}" changed by hand`);
        }
      }
    }
  }
  // A problem can repeat text of a file (a link target, a key name): each one is cleaned here,
  // so no caller prints a sensitive value.
  return problems.map((problem) => tidy(problem, terms));
}

// ---------------------------------------------------------------------------------------------
// Export

// The path with each symbolic link in it followed. A part that does not exist yet (a file that
// the command will write) stays as it is, after the real path of the folder that exists.
function realPath(file) {
  let at = path.resolve(file);
  const rest = [];
  while (!fs.existsSync(at) && path.dirname(at) !== at) {
    rest.unshift(path.basename(at));
    at = path.dirname(at);
  }
  // The native form also follows a Windows short name. A root that cannot be read (a drive
  // that does not exist) stays as text; the read of the file then fails with its own message.
  try {
    return path.join(fs.realpathSync.native(at), ...rest);
  } catch {
    return path.join(at, ...rest);
  }
}

// True when the path is inside the repo and git does not ignore it. The real paths are
// compared, so a path through a symbolic link (the temp folder on macOS) is seen as it is.
// A file that is a symbolic link itself counts in two places: where it points, and where the
// link is, because a write replaces the link with a file there.
function inRepo(root, file, git) {
  const base = realPath(root);
  const full = path.resolve(file);
  return [realPath(full), path.join(realPath(path.dirname(full)), path.basename(full))].some((place) => {
    const rel = path.relative(base, place);
    // Outside the repo: the path goes up a folder. A name that only starts with two dots
    // (`..local`) is a name inside the repo.
    if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      return false;
    }
    try {
      git(["check-ignore", "-q", posix(rel)]);
      return false;
    } catch {
      return true;
    }
  });
}

// What `check` needs to compare the checkout with a ref. The compare is with the commit where
// the branch left the ref, not with the tip of the ref: a file that `main` got after that is no
// change of this branch.
export function baseTools(git, ref, find) {
  let start;
  try {
    start = git(["merge-base", ref, "HEAD"]).trim();
  } catch (error) {
    throw new Failure(2, `git failed (merge-base for --export-base): ${errorText(error, find)}`);
  }
  return {
    exportBase: start,
    gitShow: (at, file) => {
      try {
        // A file saved with a UTF-8 byte order mark is read without it, as on disk. Only UTF-8:
        // a base file in UTF-16 is not read, so it counts as a new file, whose hand-written
        // fields the compare still names.
        return git(["show", `${at}:${file}`]).replace(/^﻿/, "");
      } catch (error) {
        // Null only when the tree of that commit has no such path. A read that fails or hangs
        // must not look like a missing file, which would let a deleted kept copy pass.
        let listed;
        try {
          listed = git(["ls-tree", "-z", "--full-tree", at, "--", `:(literal)${file}`]);
        } catch (inner) {
          throw new Failure(2, `git failed (a file at the export base): ${errorText(inner, find)}`);
        }
        if (listed === "") {
          return null;
        }
        throw new Failure(2, `git failed (a file at the export base): ${errorText(error, find)}`);
      }
    },
    changedPaths: (at) => {
      try {
        // No rename detection: a file that moved must show as its old path and its new path.
        // `-z`: git then never quotes a path (a name with a letter outside ASCII).
        return [
          ...git(["diff", "--name-only", "--no-renames", "-z", at]).split("\0"),
          ...git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0")
        ].filter((line) => line !== "");
      } catch (error) {
        throw new Failure(2, `git failed (the changed paths for --export-base): ${errorText(error, find)}`);
      }
    }
  };
}

// Returns the exit code. `log` gets each message.
export function exportHistory({
  root,
  gh,
  git,
  finds: findsPath = null,
  acknowledged: acknowledgedPath = null,
  terms: termsPath = null,
  exportBase = null,
  full = false,
  write = defaultWrite,
  rename = fs.renameSync,
  log: print = console.error
}) {
  // Each message is cleaned before it is printed: a file name, a key name or the error text of
  // a tool can hold a listed word or a secret. This one place keeps them from the log.
  let terms = [];
  const log = (line) => print(tidy(line, terms));
  try {
    for (const [name, file] of [["--finds", findsPath], ["--acknowledged", acknowledgedPath], ["--terms", termsPath]]) {
      if (file !== null && inRepo(root, file, git)) {
        throw new Failure(2, `${name} must name a file outside the repo, or one that git ignores`);
      }
    }
    let acknowledged = new Set();
    try {
      terms = termsPath === null ? [] : readTerms(termsPath);
      if (acknowledgedPath !== null) {
        const list = JSON.parse(readText(acknowledgedPath));
        acknowledged = new Set(list.map((find) => findKey(find.kind, find.place, find.sha256, find.public)));
      }
    } catch (error) {
      throw new Failure(2, `cannot read the --terms or --acknowledged file: ${unquoted(error)}`);
    }

    const finishing = fs.existsSync(path.join(root, MARKER));
    // The proof for an export PR reads all, so that it finds a copy that was changed by hand. A
    // cut-off run can have left newer copies than those at their paths, so then all is read too.
    const readAll = full || exportBase !== null || finishing;
    const data = readGitHub({
      gh,
      git,
      find: (text) => findSensitive(text, terms),
      copyOf: readAll ? null : (kind, item) => copyOnDisk(root, kind, item, terms)
    });
    const fresh = [];
    const reportKeys = new Set();
    let blocked = false;
    // `public: false` is text that only its author sees: its secret is listed and stops nothing.
    // `line` is the file line of a find in a kept copy (the line of its top-block key), and `at`
    // the file line where the text starts. The report keeps one find for each place, line, kind
    // and value; the acknowledged key has no line.
    const clean = (text, place, { public: isPublic = true, line = null, at = null } = {}) => {
      const found = findSensitive(text ?? "", terms);
      for (const find of found) {
        const hash = sha256(find.value);
        const key = findKey(find.kind, place, hash, isPublic);
        const where = line ?? (at === null ? null : at + find.line - 1);
        // The run table of a PR is read twice (the PR file and the release run entry).
        if (!acknowledged.has(key) && !reportKeys.has(`${key}|${where}`)) {
          reportKeys.add(`${key}|${where}`);
          fresh.push({ kind: find.kind, group: find.group, place, ...(where === null ? {} : { line: where }), sha256: hash, public: isPublic });
          blocked ||= find.group === "secret" && isPublic;
        }
      }
      return leaveOutEncoded(redact(text ?? "", found));
    };
    // The same replacement for text that an earlier export wrote: it lists no find, because
    // that text was checked when it was written. It applies a word that came to the list later.
    const scrub = (text) => leaveOutEncoded(redact(text, findSensitive(text, terms)));
    // A whole copy: only the text values of its top block and the copied text below it. The
    // key names, the numbers and the flags of the top block stay, so the block stays readable.
    // With a `place`, the finds of the copy are listed there, each with its file line.
    // The body of an issue or a PR is replaced on its own, as are the text before and after it:
    // a replacement can join lines, and must not reach past the body. Its sections and lines are
    // then worked out again from the replaced body.
    const scrubCopy = (text, top, place = null) => {
      const replace = (value, options) => (place === null ? scrub(value) : clean(value, place, options));
      const lines = text.split("\n");
      const end = lines.indexOf("---", 1);
      const keyLine = new Map(lines.slice(1, end).map((line, index) => [/^([a-z_]+):/.exec(line)?.[1], index + 2]));
      const scrubValue = (value, line) => {
        if (typeof value === "string") {
          return replace(value, { line });
        }
        if (Array.isArray(value)) {
          return value.map((item) => scrubValue(item, line));
        }
        // A person can write an object into the block; `check` reads its strings too.
        return value !== null && typeof value === "object"
          ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, scrubValue(item, line)]))
          : value;
      };
      // Every value is checked. A heading is also in the body, where its find is listed, so here
      // it is only replaced. A kept copy with a line that this script does not write stops before
      // this point (`handLines`).
      const inBody = bodyHeadings(lines, end);
      const values = Object.fromEntries(
        Object.entries(top).map(([key, value]) => [
          key,
          key === "headings" && Array.isArray(value)
            ? value.map((item) => (typeof item === "string" && inBody.has(item) ? scrub(item) : scrubValue(item, keyLine.get(key) ?? null)))
            : scrubValue(value, keyLine.get(key) ?? null)
        ])
      );
      const below = lines.slice(end + 1);
      const [first, last] = Array.isArray(top.body_lines) ? top.body_lines : [];
      if (!(Number.isInteger(first) && Number.isInteger(last) && first >= 2 && last >= first && last < below.length)) {
        return `${renderTop(values)}${replace(below.join("\n"), { at: end + 2 })}`;
      }
      let at = end + 2;
      const pieces = [below.slice(0, first - 1), below.slice(first - 1, last), below.slice(last)].map((piece) => {
        const out = replace(piece.join("\n"), { at });
        at += piece.length;
        return out;
      });
      const start = pieces[0].split("\n").length + 1;
      Object.assign(values, filled(pieces[1]), { body_lines: [start, start + pieces[1].split("\n").length - 1] });
      return `${renderTop(values)}${pieces.join("\n")}`;
    };
    // A kept file is checked as `check` reads it (`scanFile`): each value of a line that this
    // script writes, decoded; any other line also whole, with its key name; then the text below
    // the block. A file without a block of this script is one text.
    const listedAsCheck = (text, place) => {
      const lines = text.split("\n");
      const end = lines[0] === "---" && OWN_BLOCK.test(lines[1] ?? "") ? lines.indexOf("---", 1) : -1;
      if (end === -1) {
        clean(text, place, { at: 1 });
        return;
      }
      for (let index = 1; index < end; index += 1) {
        const match = /^([a-z_]+): (.*)$/.exec(lines[index]);
        let parsed;
        try {
          parsed = match ? JSON.parse(match[2]) : undefined;
        } catch {
          parsed = undefined;
        }
        const own = match && OWN_KEYS.has(match[1]) && parsed !== undefined && plainValue(parsed);
        // A heading that is also in the body is listed there.
        const skip = own && match[1] === "headings" ? bodyHeadings(lines, end) : new Set();
        for (const value of own ? stringsOf(parsed).filter((item) => !skip.has(item)) : [lines[index], ...stringsOf(parsed)]) {
          clean(value, place, { line: index + 1 });
        }
      }
      clean(lines.slice(end + 1).join("\n"), place, { at: end + 2 });
    };
    // Where a find in a kept copy is: its source on GitHub, not its file name, which can hold
    // the value (a release tag). A file with no readable top block is named by its cleaned path.
    const keptPlace = (file, top) => {
      const source = top?.kind === "release" ? releasePlace(top.id, top.created_at) : typeof top?.url === "string" ? top.url : null;
      // A source that holds a find itself is not used: the place would show the value.
      return source !== null && scrub(source) === source ? source : `the kept copy ${scrub(file)}`;
    };
    const refused = [];
    // A failed render (two items with one file name) must not hide a secret that was found
    // before it: the finds are reported first, and exit 4 wins.
    let files = new Map();
    // The failure of a step that must not stop the report of the finds, or null.
    const failureOf = (step) => {
      try {
        step();
        return null;
      } catch (error) {
        if (!(error instanceof Failure)) {
          throw error;
        }
        return error;
      }
    };
    // A merged export PR that an export copied while its title was another can have an entry
    // built from that copy: the copy stays, written again from GitHub as for any merged PR. When
    // the marker of a cut-off run is there, `dropLeftovers` below finishes that run: a `.pending`
    // copy counts, and a copy that the marker lists for deletion does not.
    let deleting = [];
    try {
      deleting = finishing ? JSON.parse(fs.readFileSync(path.join(root, MARKER), "utf8")) : [];
    } catch {
      // `dropLeftovers` stops on a marker it cannot read.
    }
    const copied = new Set(
      listFiles(path.join(root, RAW))
        .filter((full) => !(Array.isArray(deleting) && deleting.includes(posix(path.relative(root, full)))))
        .map((full) => Number(new RegExp(`^pull-0*(\\d+)\\.md${finishing ? "(?:\\.pending)?" : ""}$`, "i").exec(path.posix.basename(full))?.[1]))
    );
    for (const pull of data.pulls) {
      if (pull.exported && pull.merge_commit && copied.has(pull.number)) {
        pull.exported = false;
      }
    }
    const renderFailure = failureOf(() => {
      files = renderRaw(data, clean, refused);
    });
    // GitHub moves the time of an issue when a commit or a PR names it, so each push of an export PR
    // does. The proof for that PR keeps such a copy, or it would never end with no change.
    if (exportBase !== null) {
      for (const [file, text] of files) {
        files.set(file, olderCopy(root, file, text) ?? text);
      }
    }

    // Lists every new find, then stops on a secret. It runs again when a kept copy adds a find.
    let reported = 0;
    // A finds file that cannot be written stops the export only after the kept copies are
    // checked (`final`): a public secret in one of them must still give exit 4.
    let writeFailure = null;
    const reportFinds = (final = false) => {
      if (fresh.length === reported) {
        if (final && writeFailure !== null) {
          throw writeFailure;
        }
        return;
      }
      const again = reported > 0;
      reported = fresh.length;
      const text = `${JSON.stringify(fresh, null, 2)}\n`;
      try {
        if (findsPath === null) {
          throw new Error("no --finds file was given");
        }
        write(path.resolve(findsPath), text);
        // The file now holds every find, so an earlier failed write no longer counts.
        writeFailure = null;
        const count = (group) => fresh.filter((find) => find.group === group).length;
        // The second message, after the kept copies, gives the total, not a number to add.
        log(
          `${countOf(fresh.length, "new sensitive find")}${again ? " in all, with the kept copies" : ""} ` +
            `(${count("secret")} secret, ${count("private")} private): see the --finds file.`
        );
      } catch (error) {
        for (const find of fresh) {
          log(`find: ${find.kind} (${find.group}) at ${find.place}${find.line === undefined ? "" : `, line ${find.line}`}, public: ${find.public}`);
        }
        // A public secret keeps its own exit code, so the workflow still stops and tells the owner.
        writeFailure = new Failure(2, `cannot write the finds file: ${error.message}. No file of this run was written.`);
        log(`cannot write the finds file: ${error.message}`);
      }
      if (blocked) {
        throw new Failure(4, "A secret is public, on GitHub or in a kept copy in the repo. No file of this run was written. Tell the owner now.");
      }
      if (final && writeFailure !== null) {
        throw writeFailure;
      }
    };
    // A public secret on GitHub stops the export here. Any other stop of the render waits until
    // the kept copies are checked, as above.
    reportFinds();
    const stopOnRefused = () => {
      if (refused.length > 0) {
        refused.forEach((place) => log(`a release tag holds sensitive text: ${place}`));
        throw new Failure(
          2,
          "A release tag holds sensitive text, and a tag cannot be replaced in the copy. No file of this run was written. " +
            "For a release on GitHub, the owner renames the tag there. For a kept copy of a release that GitHub " +
            "no longer has, or of a release that is a draft on GitHub, remove its file in a ticket of its own. " +
            "Or take the word from the list."
        );
      }
    };
    // The rest of an earlier run that was cut off is finished first, before any stop below; the
    // stop messages speak of the files of this run.
    dropLeftovers(root, rename);
    // The releases on GitHub whose tag was refused. Their copy on disk (one with no `id` is
    // matched by its tag) is checked below and left as it is.
    const refusedLive = data.releases.filter((release) => refused.includes(releasePlace(release.id, release.created_at)));
    // Files on disk that this run did not write: a moved item is deleted, a missing one is kept.
    const ids = new Map();
    for (const [file, text] of files) {
      const top = parseTop(text);
      ids.set(itemId(top), file);
    }
    // An export PR gets no copy. A copy that an export wrote while its title was another is
    // deleted, as an old path is, and step 10 accepts that delete. A merged one whose copy is on
    // disk is no longer `exported` here: it is written again (above).
    const exportPulls = new Set(data.pulls.filter((pull) => pull.exported).map((pull) => itemId({ kind: "pull", number: pull.number })));
    const kept = [];
    const moved = [];
    const candidates = listFiles(path.join(root, HISTORY))
      .map((full) => posix(path.relative(root, full)))
      .filter((file) => isRawCopy(file) || isRunEntry(file));
    // A failure in this loop must not hide a secret that a kept copy before it holds: the finds
    // are reported first, and exit 4 wins.
    const eachCandidate = (file) => {
      // A file that the export stops on, or writes again, is in the history of `main`: it is
      // checked first, so that a secret in it gives exit 4.
      const listed = (value, top = null) => listedAsCheck(value, keptPlace(file, top));
      // A read error goes to the handler of the loop. The export writes plain UTF-8, so a copy
      // in another encoding stops it, after its text is checked as well as it can be read: a
      // secret in it still gives exit 4.
      const readKept = (name) => {
        const bytes = fs.readFileSync(path.join(root, name));
        let text;
        let plain = true;
        try {
          text = decodeText(bytes);
        } catch {
          // Without NUL bytes, UTF-16 with no mark and UTF-32 read as their letters.
          text = bytes.toString("latin1").replace(/\0/g, "");
          plain = false;
        }
        // A UTF-8 byte order mark is still UTF-8: the export writes the file without it.
        const body = bytes.subarray(0, 3).toString("hex") === "efbbbf" ? bytes.subarray(3) : bytes;
        if (!plain || !body.equals(Buffer.from(text, "utf8"))) {
          let top = null;
          try {
            top = parseTop(text.replace(/\r\n/g, "\n"));
          } catch {
            // no top block to place the find at: the file is its place
          }
          listed(text.replace(/\r\n/g, "\n"), top);
          throw new Failure(2, `${name}: it is not plain UTF-8 text, as the export writes it; save it as UTF-8, or check it by hand`);
        }
        return text.replace(/\r\n/g, "\n");
      };
      if (files.has(file)) {
        // A file that cannot be read stops the export (the handler of the loop): it could hold a
        // secret, or be the last copy of a release.
        const diskText = readKept(file);
        let onDisk = null;
        try {
          onDisk = parseTop(diskText);
        } catch {
          // A broken file is written again. Its text is in the history of `main`: it is checked
          // as one text before it goes.
          listed(diskText);
        }
        // The old text of a file that is written again stays in the history of `main`. When it
        // differs from the new text, it is checked too: a pattern can be new, or the text was
        // edited on GitHub after the copy was made.
        if (onDisk !== null && diskText !== files.get(file)) {
          listed(diskText, onDisk);
        }
        // Two release tags can give one file name. The copy on disk can be the last copy of a
        // release that GitHub no longer has, so it is not replaced by another release. GitHub's
        // number of the release tells the two cases apart: the same number is the same release
        // (its tag was renamed), another number is another release. A copy from before the
        // number was kept is compared by its tag. Only release files can clash this way.
        if (isRawRelease(file)) {
          // A copy whose top block cannot be read could be the last copy of another release.
          if (onDisk === null) {
            throw new Failure(
              2,
              `${file}: its top block cannot be read, so it could be the copy of another release; no file of this run was written. ` +
                "Repair or remove that file in a ticket of its own, then run the export again."
            );
          }
          const incoming = parseTop(files.get(file));
          const same = onDisk.id != null && incoming.id != null ? onDisk.id === incoming.id : onDisk.tag === incoming.tag;
          // The release on disk can still be on GitHub under a new tag, with its copy in this
          // export at another path. Then this file is its old path, and nothing is lost.
          if (!same && !ids.has(itemId(onDisk))) {
            // The copy on disk is a kept copy: it is checked first, so that a secret in it
            // gives exit 4 and is not hidden by this failure.
            listed(diskText, onDisk);
            throw new Failure(
              2,
              `${file} holds the copy of another release with the same file name; no file of this run was written. ` +
                "Remove that file in a ticket of its own if the old release is not needed, then run the export again."
            );
          }
        }
        return;
      }
      const text = readKept(file);
      let top;
      try {
        top = parseTop(text);
      } catch (error) {
        // A file with a broken top block is in the history of `main` too: its text is checked
        // as one text before the export stops on it, so that a secret in it gives exit 4.
        listed(text);
        throw new Failure(2, `${file}: ${error.message}`);
      }
      // The kind is the first word of the file name. Another kind would give the id of another
      // item, and the copy could go as its old path: stop on it, as the build does.
      const nameKind = isRawCopy(file) ? /^(issue|pull|release)-/.exec(path.posix.basename(file).toLowerCase())?.[1] : "release-run";
      if (top.kind !== nameKind) {
        listed(text, top);
        throw new Failure(2, `${file}: the top block gives another kind than the file name`);
      }
      // So would another number, tag or version than the file name gives.
      // A capital letter is named by the capital-letter stop in the candidate loop below, which
      // runs first for each file, so the name is compared in lowercase here.
      if (!namesItem(file.toLowerCase(), top)) {
        listed(text, top);
        throw new Failure(2, `${file}: the top block names another item than the file name`);
      }
      if (ids.has(itemId(top)) || exportPulls.has(itemId(top))) {
        // An old path goes, but its text stays in the history of `main`: it is checked first.
        listed(text, top);
        moved.push(file);
        return;
      }
      // A kept copy is written again from its parsed block, so a line that this script does not
      // write would be changed or lost. Its text is checked as `check` reads it (a secret gives
      // exit 4), and the export stops on it. The message names only the line: a key can hold the
      // private word.
      const hand = handLines(text);
      if (hand.length > 0) {
        listed(text, top);
        throw new Failure(2, `${file}: line ${hand.join(", ")} of the top block was not written by this script; move its text below the block, or remove it`);
      }
      // The copy of a release that GitHub still has, whose tag was refused: its text is checked,
      // and the stop after this loop names the tag. A secret in a kept copy then still wins.
      if (top.kind === "release" && refusedLive.some((release) => (top.id != null ? release.id === top.id : release.tag === top.tag))) {
        listed(text, top);
        return;
      }
      // A kept release whose tag holds a word that is on the list now: as for a live release.
      if (top.kind === "release" && typeof top.tag !== "string") {
        listed(text, top);
        throw new Failure(2, `${file}: the top block of a release has no \`tag\``);
      }
      // A find in a kept copy is new since the copy was written (a new pattern, a new word). It
      // is in the history of `main`, so it is listed, and a secret stops the export, as for
      // text from GitHub.
      if (top.kind === "release" && scrub(top.tag) !== top.tag) {
        // The release is named by GitHub's number of it: its file name holds the tag.
        const draft = data.releases.some((release) => (top.id != null ? release.id === top.id : release.tag === top.tag));
        refused.push(`the kept copy of release ${top.id ?? "(no number)"}, which ${draft ? "is a draft on GitHub" : "GitHub no longer has"}`);
        // The copy is still checked, so that a secret in it is not hidden by the refused tag.
        scrubCopy(text, top, keptPlace(file, top));
        return;
      }
      files.set(file, setGone(scrubCopy(text, top, keptPlace(file, top)), true));
      kept.push(file);
    };
    // Every file is read, also after a failure, so that the order of the files hides no find.
    // Each failure is named in the log as it happens, so one run names every file to repair.
    // After a failed render there are no rendered files, so the loop cannot tell the copy of an
    // item that GitHub still has (which a good run writes again) from a kept one: it only checks
    // the text, and names no file. The run after the fix names any file that is left to repair.
    let loopFailure = null;
    const logStop = (failure) => {
      if (renderFailure === null) {
        log(failure.message);
      }
    };
    for (const file of candidates) {
      // The export writes file names in lowercase. On a disk that ignores letter case, a kept
      // name with a capital letter is the same file as the one written, which the move of an old
      // path would then delete: stop before any file is written. It is named apart from any
      // other fault of the file, so one run names every file to repair.
      const base = path.posix.basename(file);
      if ((isRawCopy(file) || isRunEntry(file)) && base !== base.toLowerCase()) {
        const capital = new Failure(2, `${file}: a file name with a capital letter, which the export never writes; rename it in lowercase`);
        logStop(capital);
        loopFailure ??= capital;
      }
      // A read error of the system is a failure of this file too, so the finds before it are
      // still reported. The message names the file only: the system's text holds the full path.
      const failure = failureOf(() => {
        try {
          eachCandidate(file);
          // A kept file outside a month folder would be written, and then the build would stop on
          // it: stop here, before any file is written. A copy of an item that GitHub still has is
          // an old path, and it goes.
          const inMonth = (folder) => /^\d{4}\/\d{2}\/[^/]+$/.test(file.slice(folder.length + 1));
          const stray = isRawCopy(file) ? !inMonth(RAW) && `${STRAY_RAW} of ${RAW}` : isRunEntry(file) && !inMonth(HISTORY) && `${STRAY_RUN} of ${HISTORY}`;
          if (stray && !moved.includes(file)) {
            throw new Failure(2, `${file}: ${stray}`);
          }
        } catch (error) {
          // Only an error of the system has a `syscall`; a bug in this script is not a read error.
          throw error instanceof Failure || typeof error?.syscall !== "string" ? error : new Failure(2, `${file}: cannot read the file (${error.code})`);
        }
      });
      if (failure !== null) {
        logStop(failure);
        loopFailure ??= failure;
      }
    }
    reportFinds(true);
    if (renderFailure !== null) {
      throw renderFailure;
    }
    if (loopFailure !== null) {
      // One run names every thing to repair: a refused tag too.
      refused.forEach((place) => log(`a release tag holds sensitive text: ${place}`));
      throw new Failure(loopFailure.code, "The export stopped on the files that are named above. No file of this run was written.");
    }
    stopOnRefused();
    // The old path of a moved item goes only after every new file has its name.
    writeAll(root, files, write, rename, moved);
    build(root, { write, rename });

    if (exportBase !== null) {
      const base = baseTools(git, exportBase, (text) => findSensitive(text, terms));
      const problems = [];
      for (const file of kept) {
        const before = base.gitShow(base.exportBase, file);
        // A private word that was added to the list since the base is replaced in both texts.
        let cleaned = null;
        try {
          const text = before.replace(/\r\n/g, "\n");
          cleaned = setGone(scrubCopy(text, parseTop(text)), false);
        } catch {
          cleaned = null; // no base file, or one with a broken top block
        }
        if (cleaned === null || cleaned !== setGone(files.get(file), false)) {
          problems.push(`${file}: GitHub no longer has this item, and the file differs from ${exportBase}`);
        }
      }
      problems.push(...check(root, { terms, ...base, dropped: exportPulls }));
      if (problems.length > 0) {
        problems.forEach((problem) => log(problem));
        throw new Failure(5, "The branch holds a change that the export did not generate.");
      }
    }
    return 0;
  } catch (error) {
    if (!(error instanceof Failure)) {
      throw error;
    }
    log(error.message);
    return error.code;
  }
}

// ---------------------------------------------------------------------------------------------
// Command line

// A command that hangs is stopped and throws, so the export fails with its exit code and does
// not wait for ever. The git variables make a stalled fetch or ls-remote end by itself.
// shortcut: the time limit kills only the direct child, so a hung grandchild that holds the
// pipes (git's https helper, or git.exe behind the Windows launcher) still blocks; start the
// command async and stop its whole process tree if a stall other than a slow transfer is seen.
export function run(command, timeout = 10 * 60 * 1000) {
  return (args) =>
    execFileSync(command, args, {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
      timeout,
      killSignal: "SIGKILL",
      env: { ...process.env, GIT_HTTP_LOW_SPEED_LIMIT: "1", GIT_HTTP_LOW_SPEED_TIME: "300" }
    });
}

function main(argv) {
  const [command, ...rest] = argv;
  const options = {};
  const names = [];
  for (let index = 0; index < rest.length; index += 1) {
    const match = /^--(finds|acknowledged|terms|export-base|place|public)$/.exec(rest[index]);
    if (match) {
      index += 1;
      if (rest[index] === undefined) {
        return usage();
      }
      options[match[1]] = rest[index];
    } else if (rest[index] === "--merge-message" || rest[index] === "--full") {
      options[rest[index].slice(2)] = true;
    } else if (rest[index].startsWith("--")) {
      return usage();
    } else {
      names.push(rest[index]);
    }
  }
  const root = process.cwd();
  const git = run("git");
  const outside = (name) => {
    if (options[name] !== undefined && inRepo(root, options[name], git)) {
      throw new Failure(2, `--${name} must name a file outside the repo, or one that git ignores`);
    }
  };
  const termsOf = () => {
    if (options.terms === undefined) {
      return [];
    }
    outside("terms");
    try {
      return readTerms(options.terms);
    } catch (error) {
      throw new Failure(2, `cannot read the --terms file: ${error.message}`);
    }
  };
  try {
    // The finds file is written; the others are read. One path for two of them would let the
    // finds overwrite the word list, the acknowledged list or a file that scan reads.
    const real = (file) => (process.platform === "win32" ? realPath(file).toLowerCase() : realPath(file));
    // The finds file is first written as `<finds>.partial`, so that name must be no read file either.
    const read = [options.terms, options.acknowledged, ...(command === "scan" ? names : [])];
    // Also one file under two names (letter case on a disk that ignores it, a hard link).
    const sameFile = (one, two) => {
      try {
        const [a, b] = [fs.statSync(one, { bigint: true }), fs.statSync(two, { bigint: true })];
        return a.dev === b.dev && a.ino === b.ino && a.ino !== 0n;
      } catch {
        return false;
      }
    };
    const written = options.finds === undefined ? [] : [options.finds, `${options.finds}.partial`];
    if (written.some((finds) => read.some((other) => other !== undefined && (real(other) === real(finds) || sameFile(other, finds))))) {
      throw new Failure(2, "--finds must name another file than --terms, --acknowledged and the files that scan reads");
    }
    if (command === "export" && names.length === 0 && options.place === undefined && options.public === undefined && !options["merge-message"]) {
      return exportHistory({
        root,
        gh: run("gh"),
        git,
        finds: options.finds ?? null,
        acknowledged: options.acknowledged ?? null,
        terms: options.terms ?? null,
        exportBase: options["export-base"] ?? null,
        full: options.full === true
      });
    }
    if (command === "build" && rest.length === 0) {
      build(root);
      return 0;
    }
    if (command === "check" && names.length === 0 && Object.keys(options).every((key) => key === "terms")) {
      const problems = check(root, { terms: termsOf() });
      problems.forEach((problem) => console.error(problem));
      return problems.length > 0 ? 1 : 0;
    }
    if (command === "scan" && names.length > 0 && options["export-base"] === undefined && !options.full) {
      return scanCommand(names, options, termsOf(), outside);
    }
    return usage();
  } catch (error) {
    if (!(error instanceof Failure)) {
      throw error;
    }
    console.error(error.message);
    return error.code;
  }
}

// A JSON parse error quotes the text it read, which may be a private word: name the fault only.
const unquoted = (error) => (error instanceof SyntaxError ? "it is not valid JSON" : error.message);

// `scan`: the pattern check of any file, which prints the kind and the line, never the value.
// With `--place <url> --public <true|false>` the file holds text from that place on GitHub (a
// comment, a PR body), read with `gh ... --jq`: it is scanned as plain text, as the export
// scans the field, so a find has the export's key and `--acknowledged` can mark it. `--finds`
// writes the finds that are not acknowledged in the export's form, so the owner can acknowledge
// them. `--merge-message` also reports the words that make GitHub skip CI on a commit.
function scanCommand(names, options, terms, outside) {
  const place = options.place;
  if ((place === undefined) !== (options.public === undefined) || (options.public !== undefined && !/^(?:true|false)$/.test(options.public))) {
    throw new Failure(2, "--place and --public go together, and --public is true or false");
  }
  if ((options.acknowledged !== undefined || options.finds !== undefined) && place === undefined) {
    throw new Failure(2, "--acknowledged and --finds need --place and --public");
  }
  outside("finds");
  outside("acknowledged");
  const isPublic = options.public === "true";
  let acknowledged = new Set();
  if (options.acknowledged !== undefined) {
    try {
      acknowledged = new Set(JSON.parse(readText(options.acknowledged)).map((find) => findKey(find.kind, find.place, find.sha256, find.public)));
    } catch (error) {
      throw new Failure(2, `cannot read the --acknowledged file: ${unquoted(error)}`);
    }
  }
  const listed = [];
  let found = 0;
  // A file that cannot be read stops the scan with exit 2, but only after the finds of the
  // other files are written, so a find that was printed is never missing from --finds.
  let unread = null;
  for (const name of names) {
    let text;
    try {
      text = decodeText(fs.readFileSync(name));
    } catch (error) {
      unread ??= `cannot read ${name}: ${error.message}`;
      continue;
    }
    if (place === undefined) {
      for (const find of scanFile(text, terms)) {
        console.log(`${name}:${find.line}: ${find.kind}`);
        found += 1;
      }
    } else {
      // The text as the export reads the field: LF line ends, and not the one new line that
      // `gh --jq` adds at the end, so a find that runs to the end of the text has one value.
      const field = lf(text).replace(/\n$/, "");
      for (const find of findSensitive(field, terms)) {
        const hash = sha256(find.value);
        if (acknowledged.has(findKey(find.kind, place, hash, isPublic))) {
          console.log(`${name}:${find.line}: ${find.kind} (acknowledged)`);
        } else {
          console.log(`${name}:${find.line}: ${find.kind}`);
          listed.push({ kind: find.kind, group: find.group, place, line: find.line, sha256: hash, public: isPublic });
          found += 1;
        }
      }
    }
    if (options["merge-message"]) {
      for (const match of lf(text).matchAll(SKIP_WORDS)) {
        console.log(`${name}:${lf(text).slice(0, match.index).split("\n").length}: skip word`);
        found += 1;
      }
    }
  }
  if (options.finds !== undefined && listed.length > 0) {
    try {
      defaultWrite(path.resolve(options.finds), `${JSON.stringify(listed, null, 2)}\n`);
    } catch (error) {
      throw new Failure(2, `cannot write the --finds file: ${error.message}`);
    }
  }
  if (unread !== null) {
    throw new Failure(2, unread);
  }
  return found > 0 ? 1 : 0;
}

function usage() {
  console.error(
    "usage: node scripts/history.mjs export [--full] [--finds <path>] [--acknowledged <path>] [--terms <path>] [--export-base <ref>]\n" +
      "       node scripts/history.mjs build\n" +
      "       node scripts/history.mjs check [--terms <path>]\n" +
      "       node scripts/history.mjs scan [--terms <path>] [--merge-message]\n" +
      "                                     [--place <url> --public <true|false> [--acknowledged <path>] [--finds <path>]] <file>..."
  );
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
