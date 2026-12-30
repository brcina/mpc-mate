# 058 All tracks at a glance: intent

**Kind:** improvement

- [ ] Approved by the user

## Motivation

When the assistant takes a quick look at the MPC, it sees only the track I have selected and those where a clip is running. To know the
others it has to fetch the whole overview, and for that the MPC may save, which interrupts me. While the song plays, that does not work at all.

## Expectations

- **E1** With one quick look the assistant knows all tracks of my song, by the names they have on the MPC and with their kind (drum, keygroup,
  plugin, MIDI, …). A track that I have just added or renamed is there too, also if it is still empty. The MPC does not save for this.
- **E2** This also works while the MPC plays or records and while a dialog is open.
- **E3** When I want something written, the assistant names the right track straight away. If none fits, or two tracks have the same name, it
  says so and asks me instead of guessing.
- **E4** In a song with very many tracks none is left out silently: if the assistant does not see all of them, it says so.

## Not included

- The notes, and which sound or which plugin is loaded: the quick look says only "plugin", except for the selected track. For the others the
  assistant still needs the overview.
- Volumes and other settings: that is [060](../060-read-mix/intent.md).
- The tempo of the selected sequence.

## Effort

Small: the script on the MPC can read names and kinds already. A short test on the MPC shows how long it takes with many tracks.
