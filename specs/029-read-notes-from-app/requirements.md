# 029 Read notes from the running app, without the project file

**Area:** both · **Version:** later, no date · **Depends on:** outcome of 006 (a saved copy may be enough)

## Goal

The assistant sees the notes as they are on the MPC right now. Today it reads the saved `.xpj`, so every change needs a
save first. Asked for in daily use (2026-12-04, see [009](../009-live-state/requirements.md)); set aside by the user on
2026-12-12 as "some day".

## Facts

- A Lua script alone cannot do it: it can add, change and delete notes, but no function returns the notes of a clip
  (006, 028).
- [MPC Clip Bridge](https://github.com/stampman3000-jpg/mpc-clip-bridge) (MIT, by stampman3000-jpg) can. From its
  documentation, version 1.4.0, commit `ac45182`; not tried, the source not reviewed:
  - It is a native library that is loaded into the MPC app (`LD_PRELOAD`) and hooks three of its functions.
  - Programs on the MPC talk to it over the socket `/run/mpc-ext.sock`. Its command-line tool `mpc-clip-ctl` can be run
    over SSH: `hello`, `tracks`, `list`, `pos`, `read <col> <row>`. So the laptop needs no helper of its own there.
  - `READ` returns tick, note, velocity, length and probability; 960 ticks per quarter note, at most 2048 notes per
    clip, without a sign that notes were left out. The count in `LIST` shows it.
  - `HELLO` has a counter that changes with the project, so "has anything changed?" is cheap to ask.
  - It works only with app builds it knows, otherwise it does nothing. 3.10.1.12 is supported; on a Live III reading was
    reported to work, but with a build from source, not with the released archive.

- The official SDK 1.0 (MPC 3.11, `refs/mpc-sdk`) has no function either: `events` has `GetSize()` and writers only. The
  bridge arms only for the exact build ID it knows (3.10.1.12 today), so after the update to 3.11 it stays inert until a
  profile for the new build is added (`docs/PORTING.md` of the bridge: RTTI vtables, three hook anchors, struct offsets).
  User (2026-12-20): asks inMusic for a read function in the official API; draft in `research/akai-feedback-read-events.md`
  (outside the repo).

**Update 2026-12-29** (release 1.5.0 of 2026-12-15, commit `cdcb871`; documentation and the reading part of the source read,
nothing run):

- There is a profile for 3.11.0.12 on the second generation, which includes the Live III. The author marks it as experimental: checked
  against the firmware, never run on such a device. So the point above, that the bridge stays inert on 3.11, no longer holds.
- `READ` only walks through the notes of a clip and changes nothing in the project. It runs in the UI thread of the app, so
  a bad address there would crash the app.
- `READ` gives tick, note, velocity, length and probability. Not ratchets, modifiers, mutes, transpose or pad settings: these
  would still come from the file.
- The change counter (`rev`) is a hint only: it looks at the first 16 tracks and 9 rows and can miss changes, as its documentation
  says. A hash per clip made on the laptop from the notes read live would be exact for the fields `READ` gives.
- It can also delete and replace single notes as one undo step, which the Lua API cannot. Would matter for the follow-up
  "Change notes in an existing clip". The author asks for tests of exactly this on the second generation.
- Installing adds the library to `LD_PRELOAD` of the MPC service and restarts the app; an uninstaller and a switch-off file exist.
  After every firmware update it has to be installed again.

**Two ways, one research** (user, 2026-12-29: reading the song from memory is to be researched too). It is the same question, so it stays
in this spec. Order proposed by the assistant:

1. **Memory from outside** (`/proc/<pid>/mem` over SSH, reading only): nothing is installed, no restart, and no foreign code in the
   app. The profile `gen2-3.11.0.12` of the bridge (`src/profiles.c`) names the type addresses of project, track, clip and note list and
   the offsets between them, so the search has a start; this checks these numbers on the Live III as well, before any code
   relies on them. Hard: the bridge finds the start of the song by a hook, and the clip of a track and scene by calling a function
   of the app. Neither can be done from outside; the start has to be searched by the type address, and the table of clips
   worked out. The MPC may also change the notes while they are read, so a read has to be repeated and compared.
2. **Clip Bridge**, if the first way fails or is too slow, or if changing notes becomes the aim, which reading memory cannot do.

Conflict to settle with the answer: [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) allows only the official script API and no
patching of MPC code or memory, also because an earlier project that read notes by patching crashed the MPC at times. Reading from outside patches
nothing; the bridge does. Using it in the tool would need a new ADR.

## Direction (user, 2026-12-20)

A mix of sources: the copy of 007 (with 033), the Lua script for what it can tell, and the Clip Bridge as an optional
source for live notes and the change counter. The risk of a crash is not seen as dramatic by the user, and a later
support by Akai is hoped for. Kept: the bridge is never required, because the repository is public and others lose
unsaved work if the app falls (assistant's reservation).

## Open questions

- Is it still needed? Probably not: `project.Save(path)` writes the current state to a second file (006, 2026-12-12), and
  reading that file gives the same without foreign code in the app.
- Is the risk acceptable? A fault in the library can take the app down, with everything that is not saved. A firmware
  update switches it off until a new version is out.
- How does it behave next to the other libraries and scripts on the MPC, and does removing it leave no trace?
- The notes alone are not the whole picture: mutes, transpose, loops and pad settings come from the project file today.
  Mix live notes with the saved rest, or show notes only?

**To find out on the device** (draft, 2026-12-29; throwaway project, each step after a yes of the user):

0. Memory from outside: does the build ID of the app match the profile, are project, tracks and clips found, and do points 2 to 5 hold?
1. Bridge, if still needed: does it load on the Live III with 3.11.0.12 (`hello`, `ready=1`), next to the script of `mpc-mate`?
2. Are the notes read live the same as in a copy saved right after, for a plugin track and a drum kit?
3. Does it work while the MPC plays, and does the user notice anything (sound, screen)?
4. Does a hash per clip change with every kind of edit: a note added, moved, longer, louder? Does `rev`?
5. How long does it take to read all clips of a song?
6. Is the MPC as before after removing it and a restart?

## Requirements

_Open: outcome of the grill phase._

## Solution ideas

_Input for the design, not binding._

- [ ] Optional second source next to the project file: use it if `mpc-clip-ctl hello` answers, fall back to the file,
      and say in the source line which one it was
- [ ] Reading only; the bridge could also write notes, launch clips and change lengths, which belongs to 008

- [ ] Read the memory of the app from outside (user, 2026-12-25, only an idea, nothing tried): over SSH as root, through
      `/proc/<pid>/mem`, without a library in the app. Reading alone should not bring the app down, unlike the bridge. The
      hard part is the same: the project lies there as C++ objects linked by addresses, not as a file; the layout is
      undocumented and can change with every firmware, and the MPC may change the data while it is read. The struct
      offsets of the bridge for 3.10.1.12 (`docs/PORTING.md`) would be a start. Gain over the copy: no blocked screen.

**Non-goals**

- An own native library in the MPC app.

## Note (moved from the roadmap, 2026-12-12)

Set aside by the user: possible with the community addin MPC Clip Bridge, probably not needed, as 006 found a way to
save a copy. The user sees the copy of 007 as a detour for lack of a better way: look again when one turns up.
