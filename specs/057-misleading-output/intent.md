# 057 Misleading output: intent

**Kind:** improvement

- [ ] Approved by the user

## Motivation

In two places the assistant can misread what the tool tells it about my song: the name of a chord looks like one more note, and when
something is transposed, it sees only the sum and not where it comes from.

## Result

The assistant no longer takes a chord name for a note, and it knows whether a track or the whole sequence is transposed.

## Not included

- New information about the song: only what is shown already becomes clear.

## Effort

Small: two changes of text, no test on the MPC needed.
