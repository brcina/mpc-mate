-- Template of a trial script (README.md). Not part of mpc-mate.
-- One SysEx message starts one step: F0 7D 70 <step> [space separated arguments] F7. The output goes to the
-- journal of the MPC, tag [probe]. The file name is the name of the global table below: rename both or neither.
local SOURCE = "\x7D\x70"

local function log(t) print("[probe] " .. tostring(t):gsub("[\r\n]+", "\\n")) end
local function read(get)
  local ok, v = pcall(get)
  if ok then return v end
  return "ERR " .. tostring(v):sub(1, 150)
end
-- Calls the API and logs what came back, an error too.
local function call(label, f)
  local ok, v = pcall(f)
  log(label .. (ok and " -> " or " ERR ") .. tostring(v):sub(1, 150))
  if ok then return v end
end

-- Why nothing may be changed now, or nil. What cannot be read counts as a dialog.
local function busy()
  local record = read(function() return mpc.sequencer.RecordState.value end)
  local playing = read(function() return mpc.sequencer.Playing.value end)
  local popup = read(function() return mpc.engineMode.CurrentPopup.value end)
  if record ~= 0 then return "recording, record=" .. tostring(record) end
  if playing ~= false then return "playing, playing=" .. tostring(playing) end
  if popup ~= "No Popup" then return "dialog " .. tostring(popup) end
  return nil
end

-- The steps. Those in CHANGING run only while the MPC neither plays, records nor shows a dialog.
local cm = function() return mpc.commandManager end
local function state(label)
  local m = mpc.clipMatrix
  log(label .. ": n=" .. tostring(read(function() return cm().NumCommands() end))
    .. " u=" .. tostring(read(function() return cm().CanUndo() end))
    .. " r=" .. tostring(read(function() return cm().CanRedo() end))
    .. " sel=" .. tostring(read(function() return m.GetSelectedClipColumn() end))
    .. "," .. tostring(read(function() return m.GetSelectedClipRow() end))
    .. " mode=" .. tostring(read(function() return mpc.engineMode.CurrentMode.value end))
    .. " track=" .. tostring(read(function() return mpc.tracks.currentTrack.Name.value end)))
end
local function has(c, r) return tostring(read(function() return mpc.clipMatrix.HasClip(c, r) end)) end

local steps = {
  -- reads only: state, and the slots with a clip per track (column:rows)
  info = function()
    state("info")
    for i = 0, mpc.tracks.SizeNormalTracks() - 1 do
      local rows = {}
      for r = 1, 16 do if has(i, r) == "true" then rows[#rows + 1] = r end end
      log("track " .. i .. " " .. tostring(read(function() return mpc.tracks.normalTracks[i].Name.value end))
        .. " rows=" .. table.concat(rows, ","))
    end
  end,
  -- copy <path>: copy of the open project, which stays open. Overwrites <path> without asking.
  copy = function(a)
    call("Save " .. tostring(a[1]), function() return mpc.project.Save(a[1]) end)
  end,
  -- sel <column> <row>
  sel = function(a)
    call("SelectClip", function() return mpc.clipMatrix.SelectClip(tonumber(a[1]), tonumber(a[2])) end)
    state("after sel")
  end,
  -- size <column> <row>: number of events of the clip (selects it)
  size = function(a)
    local c, r = tonumber(a[1]), tonumber(a[2])
    mpc.clipMatrix.SelectClip(c, r)
    call("GetSize " .. c .. "," .. r, function() return mpc.clipMatrix.selectedClip.events.GetSize() end)
  end,
  -- delete <column> <row>
  delete = function(a)
    local c, r = tonumber(a[1]), tonumber(a[2])
    state("before delete has=" .. has(c, r))
    call("DeleteClip", function() return mpc.clipMatrix.DeleteClip(c, r) end)
    state("after delete has=" .. has(c, r))
  end,
  -- undo <column> <row>: one Undo, and whether the slot holds a clip
  undo = function(a)
    local c, r = tonumber(a[1]), tonumber(a[2])
    state("before undo has=" .. has(c, r))
    call("Undo", function() return cm().Undo() end)
    state("after undo has=" .. has(c, r))
  end,
  -- fill <column> <row> <count>: inserts notes into the clip, one step each, to fill the history
  fill = function(a)
    local c, r, count = tonumber(a[1]), tonumber(a[2]), tonumber(a[3])
    assert(has(c, r) == "true", "no clip")
    mpc.clipMatrix.SelectClip(c, r)
    local events = mpc.clipMatrix.selectedClip.events
    state("before fill size=" .. tostring(events.GetSize()))
    for i = 1, count do events.CreateNoteEvent(36 + i % 40, (i * 7) % 3840, 0.5, 3, 100) end
    state("after fill size=" .. tostring(events.GetSize()))
  end,
}
local CHANGING = { sel = true, size = true, delete = true, undo = true, fill = true }

mpcprobe = mpcprobe or {}
function mpcprobe.HandleMIDISysex(chars)
  if type(chars) ~= "string" then return end
  if chars:byte(1) == 0xF0 then chars = chars:sub(2) end
  if chars:byte(-1) == 0xF7 then chars = chars:sub(1, -2) end
  if chars:sub(1, 2) ~= SOURCE then return end
  local words = {}
  for word in chars:sub(3):gmatch("%S+") do words[#words + 1] = word end
  local name = table.remove(words, 1)
  local step = steps[name]
  if not step then return log("unknown step " .. tostring(name)) end
  log("step " .. name .. " " .. table.concat(words, " "))
  local reason = CHANGING[name] and busy()
  if reason then return log("REFUSED: " .. reason) end
  local ok, e = pcall(step, words)
  if not ok then log("step failed " .. tostring(e)) end
  log("done " .. name)
end
function mpcprobe.OnLoad()
  local ok, e = pcall(function() mpcprobe.mappings.script.SetHandleSysex(true) end)
  log(ok and "ready" or "load failed " .. tostring(e))
end
function mpcprobe.OnUnload() pcall(function() mpcprobe.mappings.script.SetHandleSysex(false) end) end
function mpcprobe.HandleMIDINoteOn() end
function mpcprobe.HandleMIDINoteOff() end
function mpcprobe.HandleMIDICC() end
