# 051 Design

How [requirements.md](requirements.md) is built. **Status:** draft (waits for the rest of Q1: does the copy show a clip with a recording?)

## Chosen way

The song model keeps every scene and every clip, also the silent ones. One place looks names up, for clips and scenes alike. Before a copy is used again, the
script says where everything lies now; if that is not what the copy says, a new copy is taken.

```mermaid
flowchart TB
  ask["Overview, scene or clip"] --> young{"Copy younger than 30 s,<br/>nothing changed by us since?"}
  young -- yes --> places["Script: tracks, scenes, clips<br/>with their names"]
  places --> same{"Same as<br/>in the copy?"}
  same -- yes --> look["Look the name up"]
  same -- "no, or no answer" --> save
  young -- no --> save["Script: save a copy"]
  save -- saved --> look
  save -- "refused: plays, records, dialog" --> only["Clip by name: its places<br/>from the script, no notes"]
  look --> answer["Notes, places or similar names"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  class ask,young,same,look,only,answer ai
  class places,save device
```

**Why this way is clean:**

- The cause of the mix-ups is a copy that is taken for the present. It is compared with the MPC itself instead of being given a shorter life.
- Names are compared in one place, whether the places come from a copy or from the script, so both answers follow the same rules.
- The script only reads and only lists. What fits, what is similar and what is the same is decided on the computer and tested there without an MPC.
- When in doubt there is a new copy: the worst case is as slow as today without a copy, never wrong.

**Considered:**

- A second list next to the scenes, only for names: two truths about the same matrix, and a silent clip could be listed but not be asked for.
- A new copy for each look-up: simple, but it shows a window on the MPC every time ([047](../047-reading-undisturbed/intent.md)).
- The number of undo steps as a sign of change: does not say what has moved, and `InsertRows` set it back from 6 to 1 ([log](device/output.txt)).
- Looking the name up in the script: the rules for upper and lower case and umlauts would lie in two places, in Lua without Unicode.
- Smaller or fewer parts instead of a pause between them: the loss was only measured with parts of 4000 bytes, the pause is proven (T1).

## Modules

| File                                  | Responsibility and change                                                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/names.ts`                        | new. Hides how names are compared (case, spaces, umlauts) and what "fits", "several" and "similar" mean. Only calculates. The next thing with a name (a sequence, say) only calls it |
| `src/places.ts`                       | new. The places of a song, read from the answer of the script or from a copy, and whether two of them are the same. If the script tells one thing more, only this file changes       |
| `src/parse.ts`, `model.ts`            | every scene and clip of the matrix; whether a clip plays notes, plays none or is a recording is said in one place in the model                                                       |
| `src/render.ts`, `views.ts`           | overview with all names; a clip by name; the answers without notes. What counts as song content filters here, by the word of the model                                               |
| `src/source.ts`                       | decides whether a copy may be used again. The callers only say what they need (nothing, places compared, places in any case)                                                         |
| `src/current.ts`                      | calls at the same time share a read only if it has asked for as much as they need; today this holds for the state                                                                    |
| `src/copy.ts`                         | when a copy was asked for; the note that something was changed                                                                                                                       |
| `src/channel.ts`                      | the new question to the script                                                                                                                                                       |
| `src/write.ts`                        | name required; sets the note. A later command that changes the project (045, 049) goes the same way through it and need not think of the copy                                        |
| `src/mpc/mpcmate.lua`                 | lists the places; sends long answers with pauses                                                                                                                                     |
| `src/errors.ts`, `messages.ts`        | a refused copy can carry places; the text for a missing name                                                                                                                         |
| `src/mcp.ts`, `cli.ts`                | clip as a parameter, name required, the texts for the assistant                                                                                                                      |
| `docs/usage.md`, `architecture.md`    | the commands; the diagrams "Reading the open project" and "Inside the Lua script". `docs/assistant-interface.md` is generated                                                        |
| `tools/e2e/`, `test/`, `test/talk.ts` | the checks, see "Testing"                                                                                                                                                            |

## Interfaces and data

### Stage 1: names and look-up

- A clip is a recording if its track is an audio track. Otherwise it is silent if no note of it plays ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)).
- Song content stays as it is: silent clips and recordings count neither for the key, the length of a scene, the same notes, nor for "Pitch not read".
- Names are the same if they are equal after Unicode normalisation (NFC), without spaces at the ends and in lower case. The same for scenes; a figure is always the number.
- Tracks are still found as today (a part of the name is enough). If that leaves several clips, all of them are named.
- `get_material`: `clip` is new, `scene` is no longer required, one of the two is. With `clip`, `scene` and `tracks` narrow down.
- `material --clip <name> [project|file.xpj]`, narrowed with `--track` and `--scene`. `--scene` exists only together with `--clip`; without it the scene is given as today.
- Exit codes and errors as today for a scene: "not found" for no clip; several places are an answer, not an error.
- The answer about a whole scene names in one line the clips that show no notes, with their marks.

The texts are those of ["What the user sees"](requirements.md#what-the-user-sees), and:

```text
Clip "Pad" · Pad, scene 3 "Chorus" · no note plays
Clip "Vocals 1" · Vocals, scene 3 "Chorus" · a recording, no notes
Scene 6 "Break" · no clip
2 scenes are named "Chorus": 1 (Bass "Bass Chorus", Lead "Lead 1"), 2 (Bass "Bass Chorus")
No clip is named "chorus", but scene 1 is.
```

### Stage 2: names of written clips

- `name` is required in `write_clip` and in `write`. The request to the script does not change, and an older request without a name is still taken by the script.
- The end-to-end test writes clips without names today. Its writes get names, otherwise the older groups fail.

### Stage 3: places of now

- **The question** is a command of its own, `places`. It only reads, so like `state` it is answered while the MPC plays, records or shows a dialog.
- **The answer** holds the names of the normal tracks, the names of all scenes in order, and of each clip track, scene and name; names encoded as in `state`.
  If a single name cannot be read, the whole answer is "failed": half a list would look like a clip that is gone. The limit of 2048 slots of the
  started clips holds here too. The journal gets only the number of clips, not the list.
- **Scene names** are read through the window of our own script, as in T2. It is put back in every case, also after an error.
- **Long answers:** the first part goes out at once, each further one 20 ms later over the timer. This holds for every answer of the script and settles the line
  in `BACKLOG.md`. The script has one timer, which the reload uses as well: a reload starts only when the last part is out. A new request ends an answer
  that is still being sent, and so does unloading the script.
- **Time:** 272 clips with names of 64 characters took 151 ms (T1). 2048 such clips would be about 40 parts, so 0.8 s (calculated, not measured), within the 2 s of `answerSeconds`.
- **Compared** are track name, scene number and clip name of every clip, and number and names of the scenes, normalised as in stage 1. The places of the copy are read from its
  file, not kept beside it. After a new copy nothing is compared, so a difference that stays cannot go round in circles.
- **Who asks:** overview, scene and clip. The arrangement of a sequence does not, it has no places in the matrix. Named songs, files and the read-only mode never ask.
- **The note that something was changed** lies next to the copies on this computer and holds for all of them. It is set before the command goes out, while the port is held, and
  taken back only if the script has refused before it touched anything. A copy counts only if it was asked for after the note, by the clock of this computer; a copy
  without that time (from before this spec) does not count. If the note cannot be written, nothing is sent.
- A failed write that was rolled back counts as a change.

While no copy can be taken, the answer looks like this:

```text
Source: MPC · Berlin · places of now, no copy (the MPC is playing)
Clip "Lead 3" · Lead, scene 4 "Chorus" · no notes while the MPC plays
```

### Stage 4: what the assistant is told

- The rules of ["What the assistant is told"](requirements.md#what-the-assistant-is-told) stand in the descriptions of the tools they concern: talking by name and the worth of names in
  `get_overview`, asking when several fit and looking up again in `get_material`, how a name is made in `write_clip`.
- In `write_clip` the sentence that a copy gets "original copy" goes, and "ask the user first" unless another spec has already taken it out. The general instructions are adjusted where
  they say the same.

## Errors

| What happens                                                          | Result                                                                                         |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| No answer about the places, cut, unreadable, too long, too many slots | a new copy                                                                                     |
| An older script on the MPC                                            | a new copy each time; if none can be taken, the reason is "script is outdated", with its help  |
| No cable                                                              | the error of today for a missing cable, also with a young copy (D16)                           |
| New copy refused, clip asked for by name                              | places without notes and the reason (D17); without places too: the reason, "place not checked" |
| New copy refused, scene or overview                                   | as today, the reason                                                                           |
| Name missing, empty or too long                                       | refused before anything is sent                                                                |
| Neither clip nor scene given                                          | refused, with what is needed                                                                   |

## Testing

- **`npm test`:** names and places as pure functions; overview and look-up with the sample projects, changed in the test where a case is missing (empty named scene, muted notes, two
  scenes of one name, umlaut stored either way); whether a copy is used again with the made-up MPC, by the number of saves; the script with the made-up `mpc`, whose timer is
  moved on by the test: order and pause of the parts, reload after a long answer, window put back after an error.
- **`npm run e2e`:** a group "Names" with clips of its own, in this order: umlaut; audio clip; second reading uses the same copy; scene inserted above; write and take back between two
  readings; asking while a clip of the test plays. Each reading that has to be less than 30 s after the one before fails if it is not. Refusals without a name go into "Refuse".
- **Conversation:** `test/talk.ts` from 048, with a made-up MPC that changes between two questions. Run by hand, the transcript is quoted in "Outcome".
- **Faked:** the MPC in `npm test` and in the conversation. Scene names are never set on the MPC; that the script reads them is shown by T2 and by the comparison with the copy.
- **Broken on purpose**, once: the comparison always says "the same"; the check with the inserted scene has to fail.

**Built after [065](../065-e2e-screenshot/design.md) and [048](../048-write-on-every-track-type/design.md) are merged:** 065 brings playing and the list of allowed calls, 048 the audio
track in the test project and `test/talk.ts`; both change the same files.

**Unknown, to be tried on the MPC:**

1. Is a clip with a recording in the copy, with its name (Q1, together with 045/T2)? Only a clip made with `CreateClip` on an audio track was seen there. If not, the overview has to take
   these clips from the places of the script, if that names them. This changes stage 1 and possibly E1, so it is answered **before the build**.
2. Does `InsertRows` put a scene above an existing one and move the clips down? So far it was only used at the end of the matrix. It concerns only how the test makes the move; it goes
   onto the list of calls of 065. If not, the test copies the clip with its name one scene down and deletes the old one.

## Stages

| Stage                        | Files                                                                                                                                                               | Criteria           | Check that proves it                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------- |
| 1 Names and look-up          | `names.ts`, `parse.ts`, `model.ts`, `render.ts`, `views.ts`, `mcp.ts` (parameters), `cli.ts`, `usage.md`, `tools/e2e/`                                              | AK1 to AK9         | `npm test`; e2e group "Names": names, umlaut, audio clip                     |
| 2 Names of written clips     | `write.ts`, `mcp.ts` (parameters), `cli.ts`, `messages.ts`, `usage.md`, `tools/e2e/`                                                                                | AK10, AK11         | `npm test`; e2e groups "Write", "Copy", "Refuse"                             |
| 3 Places of now              | `mpcmate.lua`, `channel.ts`, `places.ts`, `source.ts`, `current.ts`, `copy.ts`, `write.ts`, `errors.ts`, `messages.ts`, `views.ts`, `architecture.md`, `tools/e2e/` | AK13 to AK17       | `npm test`; e2e group "Names": same copy, inserted scene, take back, playing |
| 4 What the assistant is told | `mcp.ts` (texts), `test/talk.ts`, `docs/assistant-interface.md`                                                                                                     | AK12, AK18 to AK22 | `npm test` for the texts; the conversation                                   |

Each stage has a card below SPEC-051 ([build.md](../../docs/process/build.md#stages)).
