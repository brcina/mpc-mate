# 069 Several clips at once: intent

**Kind:** improvement

- [x] Approved by the user (2027-01-01; E3 and E6 changed by the user in the discussion, 2027-01-01)

_Comes after [056](../056-longer-clips/intent.md), which builds the way the clips are loaded, and [066](../066-take-back-full-history/intent.md), which builds the taking back._

## Motivation

I want to ask for the frame of a song with one request, e.g. drums, bass and lead for intro, verse and chorus, and then keep it or throw it away as a whole.
Today the assistant writes every clip by itself, and only the last one can be taken back.

## Expectations

- **E1** With one request the assistant writes several clips, on different tracks and in different scenes.
- **E2** Before anything is written, all places are checked. If one does not work, e.g. an audio track, nothing is written and I am told which one and why.
- **E3** If places already hold a clip, nothing is written and I am told which places and which clips.
- **E4** If scenes are missing, nothing is written and I am told which. If I say yes, the assistant adds them at the end and writes the clips. It never adds scenes by itself.
- **E5** If a clip fails while loading, the others stay. The tool tries that one once more; if it fails again, no empty clip is left and I am told which one is missing.
- **E6** "Take that back" removes all clips of the last request together, said once more those of the request before. If it can be seen that I have changed one, I am told
  which one before anything is removed, and I decide whether it goes anyway. If a clip may not be ours any more, nothing is removed.
- **E7** Taking back also removes the scenes that were added for the request, if they are empty.

## Not included

- Deleting clips is built in [045](../045-tidy-clips-and-scenes/intent.md). Until then I delete them on the MPC myself (E3).
- Names for new scenes: the MPC does not let us do that, so the names of the clips say where they belong.
- New scenes between those that are there: the numbers of all scenes below would change.
- Overwriting clips, and audio clips.

## Effort

Medium: loading several clips works on the MPC already in a trial; checking, adding scenes and taking back together are the work.
