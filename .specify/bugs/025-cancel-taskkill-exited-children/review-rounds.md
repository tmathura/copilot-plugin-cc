# Review rounds

## Rounds from the squash commit

### * [#25] Address Codex and Copilot review round 1

```text
* [#25] Address Codex and Copilot review round 1

- Codex (high): the older "missing process" shortcut returned before
  any check, so mixed output (one child not found, another access
  denied) passed with a live child. Confirmed; output that names a
  process now always goes through the checks. Test added.
- Copilot (high): output that names no process passed once the root
  had exited (other languages, other message forms). Confirmed; it
  fails as before, unless it says the root was already gone. Test
  added.
- Copilot (low): no test for a root that stays alive (added) or for
  forceKillAfterMs 0 and pid reuse (rejected earlier: one check when
  the caller has no time left; reuse within the wait is rare).
```
