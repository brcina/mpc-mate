# 052 Design

How [requirements.md](requirements.md) is built. **Status:** draft 2026-12-29

## Chosen way

The category is in the file name of the preset (`005-Bass-Dim Dog.xpl`). When a song is shown, one more SSH call lists the file names of the
preset folders of the plugins in it; mpc-mate compares them with number and name from the project file.

- **Clean, because** it uses the source the MPC itself uses, fits the existing way (files go over SSH) and keeps nothing that can go out of date.
- **Considered:** a list on the laptop (outdated after a new expansion), the Lua API (no categories), a screenshot (only what is on the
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
  pos -- yes --> cat{"Category in<br/>the file name?"}
  cat -- yes --> show["category Bass"]
  cat -- no --> unknown["category unknown"]
  pos -- no --> own{"Preset of<br/>the user?"}
  own -- yes --> user["category User"]
  own -- no --> unknown2["category unknown"]
  user --> same{"Same name elsewhere<br/>in this plugin?"}
  unknown2 --> same
  same -- yes --> prob["… , probably Pad<br/>(same name)"]
  same -- no --> plain["stays as it is"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class start,pos,cat,own,same ai
  class show,user,prob,plain result
  class unknown,unknown2 side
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
- `src/mcp.ts`: the sentence "A preset name hints at a track's role …" is replaced (D5, D7, D8).
- `docs/architecture.md`: preset folders in the table and the sequence diagram; `docs/xpj-format.md`: `programNumber`, folder names.

## Interfaces and data

**Name of the folder** from the plugin description in the project: `<manufacturerName> - <pluginFormatName> - <name>`, without `:` in the
name (`AIR Music Technology - MPC - DrumSynthMulti`). Fits all 12 instruments of the sample projects.

**Script**, one call over the plugins of the song, names quoted with `shellQuote`, read-only:

| Kind      | Folders                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| `FACTORY` | `<root>/<plugin>/Presets` with root `/usr/share/Akai/Content/Synths`, `/synths/Synths`, `/nvme/Synths`, `/media/*/Synths` |
| `BANK`    | `/nvme/Plugin Expansions/<plugin>/Preset Banks/*`                                                                         |
| `USER`    | `/nvme/MPC Documents/Plugin Presets/Instruments/<plugin>`                                                                 |

For each folder that exists: a line `DIR<TAB>kind<TAB>plugin<TAB>path`, then a line `XPL<TAB>name` per visible `.xpl` file; at the end `END`.
Without `END` the output was cut off and counts as not read. The roots are a parameter, as in `discoveryScript`.

**Order:** the factory presets, then each bank by the name of its folder; within a folder by file name without `.xpl`, compared by character code
(not by language, not by number). mpc-mate sorts, not the MPC. `programNumber` is the index in this list, from 0.

**Splitting a file name:** remove `.xpl` and the leading `digits-`. What is left is either exactly the name of the preset (no category) or ends in
`-<name of the preset>`; what stands before it is the category. For the assumption (D8) every file of the plugin is tried in this way.

**Preset of the user:** the number is not below the count of factory and expansion presets, and `<name>.xpl` is in the folder `USER`.

**No factory folder, or more than one** for a plugin: positions mean nothing, so `category unknown`, without an assumption.

## Errors

- A failed SSH call, a missing `END`: `Preset categories not read: <reason>.` below the line `Source: …`; tracks without a category hint.
- A local file: the same line with `local file`, no SSH call.
- A song without an instrument plugin with a preset: no call and no line.

## Testing

- `test/presets.test.ts`: finding the category with made-up file names in the form of the real ones, one test per acceptance criterion:
  position, wrong position, same name twice, bank, preset of the user, two-part category, `INIT.xpl` last, cut-off output.
- The script runs in the local `sh` on folders in a temp directory, with names that hold spaces, quotes and `:`.
- `render.test.ts`, `cli.test.ts`, `mcp.test.ts`: the three places, both "not read" lines, the instructions; fake SSH as in the other tests. The
  memo keeps no categories: two calls with different folders give different results.
- The real lists in `samples/052-presets/` stay local and are not used by the tests.

## Tasks

- [ ] Read plugin description and `programNumber` (`raw.ts`, `parse.ts`, `model.ts`)
- [ ] `presets.ts`: script and reading its output
- [ ] `presets.ts`: finding the category, with the assumption
- [ ] Connect in `current.ts` and `cli.ts`, lines for "not read"
- [ ] Output in `render.ts`
- [ ] Instructions in `mcp.ts`
- [ ] `docs/architecture.md`, `docs/xpj-format.md`, README if it shows the output
