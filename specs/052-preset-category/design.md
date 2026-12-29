# 052 Design

How [requirements.md](requirements.md) is built. **Status:** draft, only the control flow so far (2026-12-29); the rest follows when the
requirements are finished.

## Chosen way

The category is in the file name of the preset (`005-Bass-Dim Dog.xpl`). mpc-mate looks it up over SSH when a song is shown.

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
  start["Plugin, preset name, number<br/>from the song"] --> folder{"Preset folder<br/>found?"}
  folder -- yes --> pos["Sort the file names,<br/>take the one at this number,<br/>counted from 0"]
  pos --> name{"Same name<br/>as in the song?"}
  name -- yes --> cat{"Category in<br/>the file name?"}
  cat -- yes --> show["Show it: Bass"]
  folder -- no --> unknown["category unknown"]
  name -- no --> own{"Number behind all of them<br/>and in the user's folder?"}
  own -- yes --> user["category User"]
  own -- no --> unknown
  cat -- no --> unknown

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef result fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class start,folder,pos,name,cat,own ai
  class show,user result
  class unknown side
```

Presets of an expansion come after the factory presets, those of the user after both (OPx-4 and Jura, 2026-12-29).

If the MPC cannot be asked, or the song is a local file, none of this runs: one line says why ([D4](decisions.md)).
