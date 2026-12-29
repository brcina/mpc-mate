-- Trial script for 040, Q1, Q2, Q4, Q6, Q10, Q11, Q12. Not part of mpc-mate.
-- One SysEx message starts one step: F0 7D 70 <letter> [space separated arguments] F7.
-- The output goes to the journal, tag [probe40]. Every step that changes something runs only while the
-- selected track is called PROBE...: a throwaway project.
local SOURCE = "\x7D\x70"

local function log(t) print("[probe40] " .. tostring(t):gsub("[\r\n]+", "\\n")) end
local function show(v)
  if type(v) == "string" then return "string(" .. #v .. ") '" .. v:sub(1, 600) .. "'" end
  return type(v) .. " " .. tostring(v)
end
local function call(label, f)
  log(label .. " call")
  local r = table.pack(pcall(f))
  if not r[1] then log(label .. " ERR " .. tostring(r[2]):sub(1, 200)) return end
  local out = {}
  for i = 2, r.n do out[#out + 1] = show(r[i]) end
  log(label .. " -> " .. table.concat(out, ", "))
  return r[2]
end
local function get(f) local ok, v = pcall(f) if ok then return v end return "ERR " .. tostring(v):sub(1, 120) end
local function steps() return get(function() return mpc.commandManager.NumCommands() end) end

local function throwaway()
  local n = get(function() return mpc.tracks.normalTracks[0].Name.value end)
  if type(n) == "string" and n:sub(1, 5):upper() == "PROBE" then return true end
  log("REFUSED: track 1 is '" .. tostring(n) .. "', not PROBE...")
  return false
end

local function events() return mpc.clipMatrix.selectedClip.events end
local function size() return get(function() return events().GetSize() end) end
local function select(c, r)
  mpc.clipMatrix.SelectClip(c, r)
  log("select " .. c .. "," .. r .. " column=" .. tostring(get(function() return mpc.clipMatrix.GetSelectedClipColumn() end))
    .. " row=" .. tostring(get(function() return mpc.clipMatrix.GetSelectedClipRow() end))
    .. " hasclip=" .. tostring(get(function() return mpc.clipMatrix.HasClip(c, r) end)) .. " size=" .. tostring(size()))
end

kept = kept or {} -- event strings by name
local function event_step(label, f)
  log(label .. " size=" .. tostring(size()) .. " steps=" .. tostring(steps()))
  local v = call(label, f)
  log(label .. " after size=" .. tostring(size()) .. " steps=" .. tostring(steps()))
  return v
end

-- Fields of a value of unknown kind: the keys of the table or of its metatable, then names that could be there.
local function dump(label, o)
  log(label .. " " .. show(o))
  local function keys(t, what)
    local k = {}
    for name, v in pairs(t) do k[#k + 1] = tostring(name) .. ":" .. type(v) end
    table.sort(k)
    log(label .. " " .. what .. " " .. table.concat(k, " "))
  end
  if type(o) == "table" then pcall(keys, o, "keys") end
  local mt = getmetatable(o)
  if type(mt) == "table" then pcall(keys, mt, "metatable") end
  if type(o) ~= "userdata" and type(o) ~= "table" then return end
  for _, name in ipairs({ "Name", "name", "Path", "path", "FilePath", "Key", "key", "RootNote", "rootNote", "Note", "Tune",
    "tune", "CoarseTune", "FineTune", "Semi", "Tempo", "tempo", "BPM", "SampleRate", "sampleRate", "Length", "length",
    "NumSamples", "numSamples", "NumChannels", "numChannels", "Scale", "scale" }) do
    local ok, v = pcall(function() return o[name] end)
    if ok and v ~= nil then
      local value = ""
      if type(v) == "userdata" or type(v) == "table" then
        local vok, inner = pcall(function() return v.value end)
        if vok then value = " .value " .. show(inner) end
      end
      log(label .. " field " .. name .. " = " .. show(v) .. value)
    end
  end
end

local steps_by_letter = {
  z = function() -- what is there
    dump("filesystem", mpc.filesystem)
    dump("samples", mpc.samples)
    log("version " .. tostring(get(function() return mpc.engine.Version() end)))
    call("filesystem.Help", function() return mpc.filesystem.Help() end)
    call("filesystem:Help", function() return mpc.filesystem:Help() end)
  end,
  a = function() -- where are we
    log("version " .. tostring(get(function() return mpc.engine.Version() end)) .. " steps=" .. tostring(steps())
      .. " mode=" .. tostring(get(function() return mpc.engineMode.CurrentMode.value end)))
    local tracks = mpc.tracks.normalTracks
    for i = 0, tracks.Count.value - 1 do
      log("track " .. i .. " '" .. tostring(tracks[i].Name.value) .. "' " .. tostring(tracks[i].Type.value))
    end
    log("current track '" .. tostring(get(function() return mpc.tracks.currentTrack.Name.value end)) .. "' selected clip "
      .. tostring(get(function() return mpc.clipMatrix.GetSelectedClipColumn() end)) .. ","
      .. tostring(get(function() return mpc.clipMatrix.GetSelectedClipRow() end)) .. " size=" .. tostring(size()))
    for c = 0, tracks.Count.value - 1 do
      for r = 0, 7 do
        if get(function() return mpc.clipMatrix.HasClip(c, r) end) == true then
          log("clip " .. c .. "," .. r .. " '" .. tostring(get(function() return mpc.clipMatrix.GetClipName(c, r) end)) .. "'")
        end
      end
    end
  end,
  b = function() -- Q1
    local names = call("GetSampleNames", function() return mpc.samples.GetSampleNames() end)
    if names == nil then return end
    local n = get(function() return #names end)
    log("samples count=" .. tostring(n))
    if type(n) ~= "number" then dump("names", names) return end
    for i = 1, math.min(n, 5) do
      local name = names[i]
      log("sample " .. i .. " " .. show(name))
      local data = call("GetSampleMetadata", function() return mpc.samples.GetSampleMetadata(name) end)
      if data ~= nil then pcall(dump, "meta" .. i, data) end
    end
  end,
  o = function() -- Q1: the values of all samples
    local names = mpc.samples.GetSampleNames()
    for i = 1, #names do
      local m = mpc.samples.GetSampleMetadata(names[i])
      log("value '" .. names[i] .. "' key='" .. tostring(m._key) .. "' rootnote=" .. tostring(m._rootnote)
        .. " tune=" .. tostring(m._tune) .. " tempo=" .. tostring(m._tempo) .. " channels=" .. tostring(m._channels)
        .. " samples=" .. tostring(m._samples))
    end
  end,
  w = function(a) -- Q4: w on|off, logs the undo count and values whenever one of them changes
    if a[1] == "off" then mpcprobe.timer.Stop() watched = nil log("watch off") return end
    watched = {}
    mpcprobe.HandleTimer()
    mpcprobe.timer.Start(500)
  end,
  c = function(a) -- Q2: c <path>
    log("read call " .. a[1])
    local ok, data = pcall(function() return mpc.filesystem.Read(a[1]) end)
    log("read done ok=" .. tostring(ok) .. " type=" .. type(data))
    if not ok then log("read ERR " .. tostring(data):sub(1, 200)) return end
    if type(data) ~= "string" then dump("data", data) data = tostring(data) end
    local _, spaces = data:gsub(" ", "")
    local _, tabs = data:gsub("\t", "")
    local _, breaks = data:gsub("[\r\n]", "")
    log("read length=" .. #data .. " spaces=" .. spaces .. " tabs=" .. tabs .. " breaks=" .. breaks)
    log("read start " .. show(data:sub(1, 80)))
  end,
  d = function(a) -- Q4: d [label]
    log("undo " .. tostring(a[1]) .. " steps=" .. tostring(steps()) .. " canredo="
      .. tostring(get(function() return mpc.commandManager.CanRedo() end)))
  end,
  l = function(a) -- Q4 limit: l <column> <row> <times>, renames a clip again and again
    if not throwaway() then return end
    local c, r = tonumber(a[1]), tonumber(a[2])
    log("limit before steps=" .. tostring(steps()))
    for i = 1, tonumber(a[3]) do mpc.clipMatrix.SetClipName(c, r, "PROBE " .. i) end
    log("limit after " .. a[3] .. " steps=" .. tostring(steps()))
  end,
  s = function(a) -- save a copy: s <name>
    call("save " .. a[1], function() return mpc.project.Save("/tmp/mpcprobe/" .. a[1] .. ".xpj") end)
  end,
  e = function(a) -- e <column> <row>: select a clip, changes only the selection
    select(tonumber(a[1]), tonumber(a[2]))
  end,
  f = function(a) -- Q10: f <column> <fromRow> <toRow>
    if not throwaway() then return end
    local c, from, to = tonumber(a[1]), tonumber(a[2]), tonumber(a[3])
    if mpc.clipMatrix.HasClip(c, to) ~= false then log("REFUSED: target slot is not empty") return end
    select(c, from)
    log("copy steps=" .. tostring(steps()))
    call("CopyClip", function() return mpc.clipMatrix.CopyClip(c, from, c, to) end)
    log("copy after steps=" .. tostring(steps()))
    select(c, to)
  end,
  k = function(a) -- k <column> <row>: an empty clip
    if not throwaway() then return end
    local c, r = tonumber(a[1]), tonumber(a[2])
    if mpc.clipMatrix.HasClip(c, r) ~= false then log("REFUSED: slot is not empty") return end
    mpc.clipMatrix.SelectClip(c, r)
    call("CreateClip", function() return mpc.clipMatrix.CreateClip(c, r) end)
    select(c, r)
  end,
  g = function(a) -- g <key> <note> <time> <velocity 0..1> <length>: CreateNoteEvent in the selected clip
    if not throwaway() then return end
    kept[a[1]] = event_step("create " .. a[1], function()
      return events().CreateNoteEvent(tonumber(a[2]), tonumber(a[3]), tonumber(a[4]), tonumber(a[5]), 100)
    end)
  end,
  h = function(a) -- h <key>: DeleteEvent with a kept string
    if not throwaway() then return end
    if type(kept[a[1]]) ~= "string" then log("REFUSED: no string " .. a[1]) return end
    event_step("delete " .. a[1], function() return events().DeleteEvent(kept[a[1]]) end)
  end,
  v = function(a) -- v <key> <velocity>: SetNoteVelocity with a kept string
    if not throwaway() then return end
    if type(kept[a[1]]) ~= "string" then log("REFUSED: no string " .. a[1]) return end
    local r = event_step("velocity " .. a[1], function() return events().SetNoteVelocity(kept[a[1]], tonumber(a[2])) end)
    if type(r) == "string" then kept[a[1]] = r end
  end,
  r = function(a) -- r <key> <ratchet>: SetNoteRatchet with a kept string
    if not throwaway() then return end
    if type(kept[a[1]]) ~= "string" then log("REFUSED: no string " .. a[1]) return end
    local r = event_step("ratchet " .. a[1], function() return events().SetNoteRatchet(kept[a[1]], tonumber(a[2])) end)
    if type(r) == "string" then kept[a[1]] = r end
  end,
  i = function(a) -- Q11: i <t|p|i> <paramIndex> <paramName> <time> <value> [instrument]; '_' in the name is a space
    if not throwaway() then return end
    local index, name = tonumber(a[2]), (a[3]:gsub("_", " "))
    local time, value = tonumber(a[4]), tonumber(a[5])
    kept.auto = event_step("automation " .. a[1], function()
      if a[1] == "t" then return events().CreateTrackAutomationEvent(index, name, time, value) end
      if a[1] == "p" then return events().CreateProgramAutomationEvent(index, name, time, value) end
      return events().CreateInstrumentAutomationEvent(tonumber(a[6]), index, name, time, value)
    end)
  end,
  u = function() -- one undo
    if not throwaway() then return end
    log("undo before size=" .. tostring(size()) .. " steps=" .. tostring(steps()))
    call("Undo", function() return mpc.commandManager.Undo() end)
    log("undo after size=" .. tostring(size()) .. " steps=" .. tostring(steps()))
  end,
  j = function() -- Q12: the Q-Links, reading only
    local q = mpc.controlSurface.qlinks
    local n = call("GetNumQLinks", function() return q.GetNumQLinks() end)
    for i = 0, (tonumber(n) or 0) - 1 do
      log("qlink " .. i .. " target='" .. tostring(get(function() return q[i].TargetName.value end)) .. "' value='"
        .. tostring(get(function() return q[i].ValueString.value end)) .. "' position=" .. tostring(get(function() return q[i].GetPosition() end))
        .. " raw=" .. tostring(get(function() return q[i].GetValue() end)))
    end
  end,
  m = function() -- Q12: preset names without loading
    local t = mpc.tracks.currentTrack
    log("preset index=" .. tostring(get(function() return t.PluginPresetIndex.value end)) .. " name='"
      .. tostring(get(function() return t.PluginPresetName.value end)) .. "'")
    for i = 0, 5 do call("preview " .. i, function() return t.GetPluginPresetNamePreview(i) end) end
  end,
  n = function() -- Q12: load the next preset
    if not throwaway() then return end
    local t = mpc.tracks.currentTrack
    log("preset before " .. tostring(get(function() return t.PluginPresetIndex.value end)) .. " steps=" .. tostring(steps()))
    call("NextPluginPreset", function() return t.NextPluginPreset() end)
    log("preset after " .. tostring(get(function() return t.PluginPresetIndex.value end)) .. " name='"
      .. tostring(get(function() return t.PluginPresetName.value end)) .. "' steps=" .. tostring(steps()))
  end,
  q = function(a) -- Q6, last: q <path>
    if not throwaway() then return end
    call("Load " .. a[1], function() return mpc.project.Load(a[1]) end)
    log("after load size=" .. tostring(size()) .. " steps=" .. tostring(steps()))
  end,
}

mpcprobe = mpcprobe or {}
function mpcprobe.HandleMIDISysex(chars)
  if type(chars) ~= "string" then return end
  if chars:byte(1) == 0xF0 then chars = chars:sub(2) end
  if chars:byte(-1) == 0xF7 then chars = chars:sub(1, -2) end
  if chars:sub(1, 2) ~= SOURCE then return end
  local letter, rest = chars:sub(3, 3), chars:sub(4)
  local step = steps_by_letter[letter]
  if not step then return end
  local args = {}
  for word in rest:gmatch("%S+") do args[#args + 1] = word end
  log("step " .. letter .. rest)
  local ok, e = pcall(step, args)
  if not ok then log("step failed " .. tostring(e)) end
end
function mpcprobe.OnLoad()
  local ok, e = pcall(function() mpcprobe.mappings.script.SetHandleSysex(true) end)
  log(ok and "ready" or "load failed " .. tostring(e))
end
function mpcprobe.OnUnload() pcall(function() mpcprobe.timer.Stop() end) pcall(function() mpcprobe.mappings.script.SetHandleSysex(false) end) end
function mpcprobe.HandleTimer()
  if not watched then return end
  local tracks = mpc.tracks.normalTracks
  local names = {}
  for i = 0, tracks.Count.value - 1 do names[#names + 1] = tostring(tracks[i].Name.value) end
  local knobs = {}
  for i = 0, 15 do
    knobs[#knobs + 1] = tostring(get(function() return mpc.controlSurface.qlinks[i].ValueString.value end))
  end
  local now = {
    steps = tostring(steps()),
    volume = tostring(get(function() return tracks[0].Volume.value end)),
    tempo = tostring(get(function() return mpc.project.BPM.value end)),
    names = table.concat(names, "|"),
    mode = tostring(get(function() return mpc.engineMode.CurrentMode.value end)),
    knobs = table.concat(knobs, "|"),
  }
  for _, key in ipairs({ "steps", "volume", "tempo", "names", "mode", "knobs" }) do
    if watched[key] ~= now[key] then log("watch " .. key .. " = " .. now[key]) end
  end
  watched = now
end
function mpcprobe.HandleMIDINoteOn() end
function mpcprobe.HandleMIDINoteOff() end
function mpcprobe.HandleMIDICC() end
