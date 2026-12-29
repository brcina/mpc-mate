# 064 Design

How [requirements.md](requirements.md) is built. **Status:** approved 2026-12-29

## Chosen way

A second reader beside `extract.py` turns the page of the SDK into a file of the same shape as `api.json`. A small step in between joins both,
and the generator writes the reference from the joined data, as before.

```mermaid
flowchart LR
  P[MPC program 3.10] -->|extract.py, exists| A[api.json]
  S[SDK page 3.11] -->|"npm run lua-sdk (new)"| B["sdk.json (new)"]
  A --> M["join (new)"]
  B --> M
  N[notes.json, by hand] --> R
  M -->|npm run lua-api| R[reference.md]
```

It is clean because each source has one reader and one file, and what is generated is never edited by hand. The next SDK only needs the new
command. Considered: writing the SDK names into `api.json` (then nobody knows who says what, and `extract.py` would overwrite them), and reading the
SDK while the reference is built (then GitHub and every other machine need the SDK).

## Modules

| File                         | Responsibility                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `tools/lua-api/sdk.ts`       | new: `readSdk(markdown)` gives the content of `sdk.json`; `difference(before, after)` gives the report |
| `tools/lua-sdk.ts`           | new: the command. Reads the page, writes `docs/lua-api/sdk.json`, prints the report                    |
| `tools/lua-api/join.ts`      | new: `join(api, sdk)` gives one table per name, each entry with its sources                            |
| `tools/lua-api/reference.ts` | builds from the joined data: marks, types of properties, differences, introduction                     |
| `docs/lua-api/notes.json`    | descriptions of the new entries, `sdk` at tests that contradict it, notes of the file functions moved  |
| `docs/lua-api/README.md`     | the way after an update, table of files; `docs/development.md` gets the new command                    |

## Interfaces and data

**Command:** `npm run lua-sdk -- [folder of the SDK]`, without a folder `../refs/mpc-sdk`. The page is
`features/code/midi-controller-scripts/docs/api-reference.md`.

**`sdk.json`:** like `api.json`, so `tables` → name → `functions` and `properties`, sorted as on the page. Differences: `firmware` is the version
the page names (`3.11`), and a property has `type` and `access` (`read-only`, `read/write`, `unclear`).

**Names of tables** are brought to ours: `<deviceName>` → `dev`, `[index]`, `[row]`, `[column]` → `[i]`, `[column][row]` → `[i][j]`.

**Special cases of the page:**

- A heading with two names (`mpc.controlSurface.qlinks` / `mpc.force.qlinks`) fills both tables.
- `normalTracks` / `masterTracks`: the second member table of the section belongs to `[i]`; the line before it says so ("each have").
- `mpc.masterClipMatrix.selectedClip.events` has no heading of its own. The page says that both clip matrices have the same members and the
  same child, so it is a copy of the one of `mpc.clipMatrix`. The shared section names `qlinks[index]` as a child of `mpc.force.qlinks` too, but the members are described under `mpc.controlSurface.qlinks[index]` only, so `mpc.force.qlinks[i]` is not copied and gets no mark.
- Rows with several names (`Send1` to `Send4`, `GetSwing()`, `SetSwing(value)`) become one entry each; `GetX`/`SetX` get `property: "X"` as in
  `api.json`. An accessor whose access points to another function (`GetBPM`) is `read-only`.
- `GetName()` and `SetName(value)` of a property are only described in the introduction of the page. So the mark of the property also covers its
  accessors.
- Tables that list values, not members (`Area`, `Argument`, `Value`, `Object`, `Member | Values | Default`), are known by their header and
  skipped. Any other header is an error.

**Types** are brought to the words of `api.json` when read: `—` → `nothing`, `array of string` and `table of strings` → `list of string`, `*not specified*`
→ no type. A link behind a type is dropped.

**Joining:** an entry gets `sources` (`seen`, `program`, `SDK`). A missing type is filled from the other source. `table` and `data` in the SDK
are vaguer than what the program says, so the program's type stays. A real difference is kept as `differs: { program, sdk }` and appears as a line
below the table: "The program says …, the SDK …". A function in `unseen` whose name and arguments the SDK lists in exactly one table that `api.json` does
not have leaves `unseen` (today the four of `ScriptableFileHandler`); an owner without functions disappears.

**Tests:** a test note may have `sdk`, what the SDK says instead. The line then ends with "The SDK says: …", behind the result and its firmware.
First case: `SetCurrentTrack`. The other five results marked "differs" (`HandleMIDISysex`, `TriggerClip`, `GetColumns`, `SetPosition`, `CurrentBank`)
are compared with the SDK in the build.

**In the document:** `Volume` appears as `` `Volume: number` property, read/write ``. The marks become `seen, program, SDK, tested`.

## Errors

- Page not found: the path that was tried, and that the folder can be given.
- Unknown table header, unreadable row, table without a heading, no version on the page: error with the line number, nothing is written. The
  file is written only when everything has been read.
- Notes without an entry: as before, `npm run lua-api` lists them and `npm test` fails (`staleNotes`, now on the joined data).

## Testing

- `readSdk` with a short page made up by us (no text of Akai) that has every special case above, and one test per error.
- `difference`: one new, one changed, one gone; the same file gives an empty report.
- `join`: gap filled, vaguer type, real difference, moved out of `unseen`, entry only in one source.
- The existing tests of the reference go on with joined data; 028/D1 (document up to date) covers `sdk.json` as well.
- Only where `../refs/mpc-sdk` is present, otherwise skipped: `sdk.json` is what the page gives today, the number of members per table agrees with
  a plain count of the rows, and no run of seven words of a **description** is in our files (as in 028/D5).

## Tasks

- [x] **1** `readSdk` and its tests (R1, R3; A6, A8)
- [x] **2** Command, report, `sdk.json` (R1, R2; A5)
- [x] **3** `join` and its tests (R6, R7, R8; A9)
- [x] **4** Reference: marks, properties, differences, introduction (R4, R5, R6, R8; A2, A3, A7)
- [x] **5** `notes.json`: new descriptions, file functions, `sdk` at tests (R7, R9, R10; A1, A4, A10)
- [x] **6** README and `docs/development.md` (R11; A11)
