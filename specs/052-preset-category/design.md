# 052 Design

How [requirements.md](requirements.md) is built. **Status:** read by the user 2026-12-30

## Chosen way

The category is in the file name of the preset (`005-Bass-Dim Dog.xpl`). When a song is shown, one more SSH call lists the file names of the
preset folders of the plugins in it; mpc-mate compares them with number and name from the project file.

- **Clean, because** it uses the source the MPC itself uses and fits the existing way (files go over SSH).
- **A new expansion is there at once:** the folders are read fresh at every view. If it has moved the number stored in an older song, mpc-mate
  notices that number and name do not fit and finds the preset again by its name and says so ([D9](decisions.md)).
- **Considered:** a list on the laptop (not taken: it would be outdated after a new expansion), the Lua API (no categories), a screenshot (only what is on the
  screen). Details: [decisions.md](decisions.md).
- **New:** one module, `src/presets.ts`. No new dependency, no stored data, no ADR.
- **Cost:** about 0.1–0.2 s per view.

### Control flow

Grey is new, everything before it works like this today.

```mermaid
sequenceDiagram
  actor you as You
  participant ai as AI assistant
  participant mate as mpc-mate<br/>(laptop)
  participant script as Lua script<br/>(MPC)
  participant files as Files<br/>(MPC)

  you->>ai: "What is in my song?"
  ai->>mate: song overview (MCP)
  mate->>files: SSH: which project is open?
  opt no recent copy
    mate->>script: USB MIDI: save a copy
    script->>files: saves the copy
    mate->>files: SSH: fetch the copy
  end
  Note over mate: per sound: plugin, preset name, number<br/>Homage, "Dim Dog", 5

  rect rgb(156, 163, 175)
    mate->>files: SSH, read-only: file names in the<br/>preset folders of these plugins
    files-->>mate: 005-Bass-Dim Dog.xpl, …
    Note over mate: compare number and name
  end

  mate-->>ai: Homage · "Dim Dog" · Bass
  ai-->>you: "Dim Dog is a bass"
```

### Finding the category of one sound

```mermaid
flowchart TB
  start["Plugin, preset name, number"] --> pos{"File at this number<br/>has this name?"}
  pos -- yes --> found["Preset found"]
  pos -- "no: collision" --> again{"How often is the name<br/>in this plugin?"}
  again -- once --> found
  again -- several times --> prob["category unknown,<br/>probably Bass Thump<br/>or Bass Bright"]
  again -- never --> unknown["category unknown"]
  found --> own{"Preset of<br/>the user?"}
  own -- yes --> user["category User<br/>(+ probably …, if another<br/>has the same name)"]
  own -- no --> cat{"Category in<br/>the file name?"}
  cat -- yes --> show["category Bass"]
  cat -- no --> unknown

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class start,pos,again,found,own,cat ai
  class show,user,prob result
  class unknown side
```

## Modules

- **`src/presets.ts`** (new): the script for the MPC, reading its output, finding the category, and `loadPresetCategories(source, deps,
project)`, which returns a project with the categories and never throws.
- `src/raw.ts`, `src/parse.ts`, `src/model.ts`: `PluginInfo` also gets `maker`, `format`, `isInstrument`, `presetNumber` and, after the
  lookup, `category`; `Project` gets `presetNotice`.
- `src/source.ts`: nothing new; `source.samples.kind === "local"` tells a local file.
- `src/current.ts` (MCP) and `src/cli.ts` (`overview`, `sequence`, `material`): call it where `loadSampleFiles` is called, at the same time as it. `current.ts` keeps
  the parsed project in a memo, so the categories go into a copy, never into the memo.
- `src/render.ts`: one helper writes `preset "…"` with the category; `trackDescription` and `trackTag` both use it.
- `src/mcp.ts`: the sentence "A preset name hints at a track's role …" is replaced (D5, D7, D8); a collision is passed on to the user once (D9).
- `docs/architecture.md`: preset folders in the table and the sequence diagram; `docs/xpj-format.md`: `programNumber`, folder names.

## Interfaces and data

**Name of the folder** from the plugin description in the project: `<manufacturerName> - <pluginFormatName> - <name>`, without `:` in the
name (`AIR Music Technology - MPC - DrumSynthMulti`). Fits all 12 instruments of the sample projects.

**Script**, one call over the plugins of the song, names quoted with `shellQuote`, read-only:

| Kind      | Folders                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| `FACTORY` | `<root>/<plugin>/Presets` with root `/usr/share/Akai/Content/Synths`, `/synths/Synths`, `/nvme/Synths`, `/media/*/Synths` |
| `BANK`    | `/nvme/Plugin Expansions/<plugin>/Preset Banks/*`                                                                         |
| `USER`    | `/nvme/MPC Documents/Plugin Presets/Instruments/<plugin>`, `/media/*/Plugin Presets/Instruments/<plugin>`                 |

For each folder that exists: a line `DIR<TAB>kind<TAB>plugin<TAB>path`, then a line `XPL<TAB>name` per visible `.xpl` file; at the end `END`.
Without `END` the output was cut off and counts as not read. The roots are a parameter, as in `discoveryScript`.

**Order:** the factory presets, then each bank by the name of its folder; within a folder by file name without `.xpl`, compared by character code
(not by language, not by number). mpc-mate sorts, not the MPC. `programNumber` is the index in this list, from 0.

**Splitting a file name:** remove `.xpl` and the leading `digits-`. What is left is either exactly the name of the preset (no category) or ends in
`-<name of the preset>`; what stands before it is the category. For the assumption (D8) every factory and expansion file of the plugin is tried in this way; a file of the user is only its name, so a hyphen there makes no category.

**Preset of the user:** a number not below the count of factory and expansion presets fits if `<name>.xpl` is in a folder `USER`; the order
among the presets of the user is not known and not needed.

**Collision:** otherwise, if number and name do not fit, every file of the plugin (`FACTORY`, `BANK`, `USER`) with the name counts. Exactly one: found. Several: the categories without `Preview`, each once; if none is left, only `category unknown`.

**The user is told:** `presets.ts` collects the collisions; one line (`Preset numbers do not fit the MPC …`, wording in the requirements) stands
below the line `Source: …`, like the line for "not read". It is part of `presetNotice`.

**No factory folder, or more than one** for a plugin: the numbers mean nothing, which counts as a collision, so the name decides.

## Errors

- A failed SSH call, a missing `END`: `Preset categories not read: <reason>.` below the line `Source: …`; tracks without a category hint.
- A local file: the same line with `local file`, no SSH call.
- A song without an instrument plugin with a preset: no call and no line.

## Testing

- `test/presets.test.ts`: finding the category with made-up file names in the form of the real ones, one test per acceptance criterion:
  position, collision with the name once, several times and never, same name twice, bank, preset of the user, two-part category, `INIT.xpl` last, cut-off output.
- The script runs in the local `sh` on folders in a temp directory, with names that hold spaces, quotes and `:`.
- `render.test.ts`, `cli.test.ts`, `mcp.test.ts`: the three places, both "not read" lines, the line for a collision (and none without one), the instructions; fake SSH as in the other tests. The
  memo keeps no categories: two calls with different folders give different results.
- The real lists in `samples/052-presets/` stay local and are not used by the tests.

## Tasks

- [x] Read plugin description and `programNumber` (`raw.ts`, `parse.ts`, `model.ts`)
- [x] `presets.ts`: script and reading its output
- [x] `presets.ts`: finding the category, with collision and assumption
- [x] Connect in `current.ts` and `cli.ts`, lines for "not read" and for a collision
- [x] Output in `render.ts`
- [x] Instructions in `mcp.ts`
- [x] `docs/architecture.md`, `docs/xpj-format.md`, README if it shows the output
