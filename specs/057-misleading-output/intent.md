# 057 Misleading output: intent

**Kind:** improvement

- [ ] Approved by the user

## Motivation

In several places the assistant can misread what the tool tells it about my song: the name of a chord looks like one more note, and when
something is transposed, it sees only the sum and not where it comes from. It takes an estimated key for a certain one, and in E flat major
it reads D# instead of Eb.

## Expectations

- **E1** The assistant tells a chord and its notes apart. For C#2 and G#2 played together it speaks of two notes that make the chord C#5, and
  never of a third note C#5.
- **E2** When something is transposed, the assistant knows where that comes from: the track, the whole sequence or the instrument itself. If I
  have transposed the whole sequence, it says that once and does not take it for a change on every track.
- **E3** The assistant says when a key is only estimated from the notes, and names it as the key of the song only if I have set it on the MPC
  or written it into a name.
- **E4** If I have written a key into the name of a scene and the tool cannot read it, the assistant tells me so already when it looks at the
  whole song, and does not guess the key from the name.
- **E5** In a key that I have set, the assistant names notes and chords the way they are written in that key: in E flat major Eb, Ab and Bb, in
  F major Bb. If the MPC shows another name for the same note (D# for Eb), it adds that name when I have to find the note there.

## Not included

- New information about the song: only what the tool reads already becomes clear.
- A better estimate of the key.
- Spellings that only sheet music needs, such as E# or a double sharp.

## Effort

Small: changes of text, and for E5 the names of the notes in all places. Nothing has to be tried out on the MPC first.
