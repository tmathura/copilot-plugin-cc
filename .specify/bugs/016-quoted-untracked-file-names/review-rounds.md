# Review rounds

## Rounds from the squash commit

### * [#16] Address Codex review round 1

```text
* [#16] Address Codex review round 1

- Unicode white space in unquoted names (confirmed, fixed): with
  core.quotePath=false, trim() removed a trailing no-break space from
  the last name in the staged, unstaged and branch lists, so one file
  could count twice. The name lists no longer trim the git output. The
  tests now include a name that ends with U+00A0.
```
