# 048 Write on every track type: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `docs/process/build.md`.

| Date       | Model | Reviewed                                                          | Important | Small | Dropped | Missed |
| ---------- | ----- | ----------------------------------------------------------------- | --------- | ----- | ------- | ------ |
| 2026-12-30 | Opus  | the whole spec, branch at `41c86f1`, without `specs/` and roadmap | 1         | 5     | 4       | 0      |

The review did not run the full test suite or anything on the MPC. All findings are fixed on the branch (2026-12-30); `npm test` and
the type check are green. Nothing was run on the MPC, and the conversation of the proof was not repeated.

## Important

### 1. On a kit that has not been played yet, the assistant cannot see which sound lies on which pad

- **How to see it:** a song with a drum kit of eight sounds and no clip on it. Ask: "Make me a beat on the drum kit of my open song."
- **What happens:** the overview says only `Drum kit "My Kit", 8 pads`. `get_material` answers `No clips for the selected tracks.`, also when
  asked for a pad that exists, and `get_sequence` finds no sequence. The assistant suggests a beat without pads and asks the user to name the
  sounds or to play each pad once into a clip.
- **What should happen:** the assistant looks up the sounds and suggests the beat with them, e.g. `A05 Kick Deep` (E1, E2; "look up which sound
  lies on which pad before it suggests a beat" in the requirements).
- **What it leads to:** the first beat on a new kit, the case the spec was made for, needs the user to list or play in the pads. On a kit that
  has been played, only the pads that occur in the notes shown are named, so a sound not used so far stays unknown as well.
- **Proof:** a conversation as in D16 (`claude -p`, Sonnet, the real MCP server, a made-up MPC), with a made-up kit without clips instead of
  `Berlin-35`. Four calls of the reading tools, then the answer above; nothing was written. The views called directly give the same texts. The
  conversation in "Outcome" did not show it, because the kit of `Berlin-35` has been played.
- **Why it was not seen in the design:** the instruction tells the assistant to look the sounds up, but no view was checked for a kit without
  notes. The full list exists only in an error message: a pad that does not exist, asked for in a scene with content, is answered with
  `Pads: A01 Shaker, A02 Rimshot, …`.
- **Proposal:** name the pads with their sounds where the assistant looks first, one line per drum kit in the overview (`padList` in
  `src/pads.ts` makes it already), with a test for a kit without clips. It changes what the overview shows, so `requirements.md` needs a line.
- **Settled:** fixed as proposed (2026-12-30): a second line per drum kit in the overview, `Pads: A02 Kick Deep, …`, with a test on a kit
  without clips that failed before. The line is in `requirements.md` and `design.md`.

## Small

All fixed (2026-12-30). Tests for 2 and 5 failed before the fix; those for 1 and 3 fail with the code concerned taken out.

1. **The new refusals have no test for their words.** The tests compare only the code of the refusal. With the sentences for "takes pads", "has no
   pads", "audio track" and "changed while writing" replaced by `XX`, and with song and age left out of the refusal of a CV track, all 111 tests of
   the files concerned (write, targets, copy, CV, docs and others) stay green. The last one is an acceptance criterion. Proposal: one test over
   `describeRefusal` with the sentences of the design.
2. **Two different usual notes for the pads F13 to H16.** `parsePads` in `src/parse.ts` still takes `36 + index` for a pad missing in the map, the
   new `padNotes` takes `usualNote`, which starts again at 0. For a kit with a sound on F13 and no map, the answer wrongly says
   `No sound on pad F13` (tried). All drum kits in `test/fixtures/` have a full map, so it is not expected in use. Proposal: `usualNote` in both places.
3. **A copy within one track is a case of its own in `namedType` (`src/write.ts`), without a test.** Without `source !== input.track` the same
   111 tests stay green; the script would then be called outdated if the type of that track is not the expected one.
4. **`padName` in `src/targets.ts` does the same as `padLabel` in `src/model.ts`.** One way per task: use `padLabel`.
5. **Two texts are not complete.** The parameters `note` and `pad` of `write_clip` speak of a drum track only, not of a CV track of type Drum (the
   description of the tool does). `docs/xpj-format.md` still marks audio tracks (type 6) as not confirmed, although the test project now has one.

## Dropped

1. **The paragraph on beats comes last in the instructions of the server and could be cut off.** Wrong: they have 3754 characters, Claude Code cuts
   at 4096, and a fresh assistant quoted the last sentence. About 340 characters are left for later specs.
2. **An old script is not noticed when note numbers go to a drum track.** The refusal "takes pads" is true all the same, and the next request with
   pads reports the old script.
3. **The pads can come from another song if the user has opened one since.** Decided as a known gap (D7, D13); the answer names song and age only if
   it has something to say about pads, as the requirements ask.
4. **The end-to-end test does not check E4 (a pad without a sound).** The requirements say why and give it to `npm test`, where it is covered.
