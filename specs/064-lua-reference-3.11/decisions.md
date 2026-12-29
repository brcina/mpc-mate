# 064 Lua reference for firmware 3.11: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## Challenge

Talk on 2026-12-29. Basis: the names in the official SDK (`api-reference.md`, 3.11, commit 980ef41) compared by a throwaway script with
`docs/lua-api/api.json` (3.10.1.12). Return types, types of properties and the list of buttons were not compared.

- **What is different?** Usable now: `mpc.filesystem` with `Delete`, `Write`, `Read`, `FileSizeMB`. Missing in our reference: `clipProperties`
  of the script's own window, `mpc.tui.Open` (desktop only), the colour of the virtual pads. Nothing found that was removed. For the 510
  functions compared, the number of arguments agrees wherever we know it; the SDK has 13 argument types that we lack.
- **Another clean way that costs less?** Reading everything again from the program of 3.11 (`extract.py`) costs more and needs a new copy of the
  program from the MPC. Using only the SDK would lose our test results, and the SDK is not always right: it gives `SetCurrentTrack` a name, in
  a test on 3.10.1.8 it took a number.
- **If we do nothing?** The reference calls the file functions "out of reach", while ideas in 047 and 049 build on them.
- **Conflicts with something we decided?** It replaces 030 (D2). 040 stays as it is: it tries functions, this spec only documents them.

## D1 The SDK is the source for 3.11

- **Decided:** the names and arguments of 3.11 are read from the official SDK by a tool, as a second source beside `api.json` (user, 2026-12-29).
- **Instead of:** a new extraction from the program; adding the missing names by hand.
- **Because:** the SDK has the names already, and the tool can run again with the next SDK.
- **Consequence:** without a new SDK there is no update. So far there is one version of it; whether Akai keeps it up is unknown.

## D2 030 is dropped

- **Decided:** no list of names of our own (user, 2026-12-29).
- **Instead of:** keeping 030 parked.
- **Because:** the SDK gives the list that 030 wanted to make.
- **Consequence:** the dump script of [006](../006-probe-exporter-save/tools/dump/probe.lua) stays as the way back.
