# 051 Clips by name: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-30)

## Motivation

When the assistant says "scene 5 or 6?", that tells me little. I think of my parts by name, and the numbers change as soon as I move
something on the MPC. It has already spoken of a scene that was no longer there.

## Expectations

- **E1** The assistant sees the names of all my scenes and clips and calls them by these names when it talks to me.
- **E2** I can name a clip or a scene instead of giving a number, and the assistant finds it.
- **E3** Every clip it writes gets a name that says what it is, chosen without asking me. If I give a name, mine counts.
- **E4** If a name fits more than one clip or scene, it asks which one I mean and tells them apart by track and scene.
- **E5** If a clip has moved since the assistant last saw it, it finds it by its name and tells me where it is now, instead of
  sending me to the old place.

## Not included

- Renaming and tidying up what is already there: that is [045](../045-tidy-clips-and-scenes/intent.md).
- Names made up from the content of old clips.
- An explanation of why a clip once lay in another scene than reported: the cause is unknown, this only makes sure we notice.

## Effort

Small: no new abilities of the MPC are needed, only what the assistant is shown and what it can ask for.
