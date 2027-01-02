-- Trial script of 056 T3, T4, T5, T7, T8, T9. Not part of mpc-mate.
-- One SysEx message is one call: F0 7D 70 <op> <op> ... F7, an op is name:arg:arg. The output goes to the journal, tag [t056].
local SOURCE = "\x7D\x70"
local held = {} -- notes that arrived in parts
local pieces = {} -- T9: pieces of a request text, sent as "p9:<checksum>:<percent-encoded piece>"

local function checksum(s)
  local sum = 0
  for i = 1, #s do sum = (sum * 31 + s:byte(i)) % 2147483647 end
  return sum
end
local bad = 0 -- T9: pieces that arrived other than sent
local function log(t) print("[t056] " .. tostring(t):gsub("[\r\n]+", "\\n")) end
local function read(get)
  local ok, v = pcall(get)
  if ok then return v end
  return "ERR " .. tostring(v):sub(1, 120)
end
local function steps() return read(function() return mpc.commandManager.NumCommands() end) end
local function tr(i) return mpc.tracks.normalTracks[i] end
local function m() return mpc.clipMatrix end
local function events() return m().selectedClip.events end
local function selection() return read(function() return m().GetSelectedClipColumn() end), read(function() return m().GetSelectedClipRow() end) end

local function state(label)
  local s = mpc.sequencer
  local arms = {}
  for i = 0, mpc.tracks.SizeNormalTracks() - 1 do
    if read(function() return tr(i).RecArm.value end) == true then arms[#arms + 1] = i end
  end
  local c, r = selection()
  log(string.format("state %s playing=%s rec=%s overdub=%s playhead=%s steps=%s canredo=%s sel=%s,%s armed=%s",
    label, tostring(read(function() return s.Playing.value end)), tostring(read(function() return s.RecordState.value end)),
    tostring(read(function() return s.OverdubState.value end)), tostring(read(function() return s.PlayheadPosition() end)),
    tostring(steps()), tostring(read(function() return mpc.commandManager.CanRedo() end)), tostring(c), tostring(r),
    table.concat(arms, "+")))
end

local function make(c, row, pulses)
  m().SelectClip(c, row)
  m().CreateClip(c, row)
  m().SetClipEnd(c, row, pulses)
  m().SetClipLoopEnd(c, row, pulses)
  m().SelectClip(c, row)
end

local ops = {}
function ops.state(label) state(label or "") end
function ops.info()
  log("rows=" .. tostring(read(function() return m().GetRows() end)) .. " columns=" .. tostring(read(function() return m().GetColumns() end)))
  for c = 0, mpc.tracks.SizeNormalTracks() - 1 do
    local used = {}
    for row = 1, m().GetRows() - 1 do
      if m().HasClip(c, row) then used[#used + 1] = row .. "=" .. tostring(read(function() return m().GetClipName(c, row) end)) end
    end
    log("track " .. c .. " " .. tostring(read(function() return tr(c).Type.value end)) .. " "
      .. tostring(read(function() return tr(c).Name.value end)) .. " clips " .. table.concat(used, ","))
  end
  state("info")
end
function ops.copy(path) log("Save " .. path .. " -> " .. tostring(mpc.project.Save(path))) end
function ops.sel(c, row) m().SelectClip(tonumber(c), tonumber(row)) end
function ops.del(c, row) m().DeleteClip(tonumber(c), tonumber(row)); log("del " .. c .. "," .. row .. " has=" .. tostring(m().HasClip(tonumber(c), tonumber(row)))) end
function ops.make(c, row, pulses) make(tonumber(c), tonumber(row), tonumber(pulses)) end
-- write:<n>:<pulses>  n notes spread over pulses into the selected clip
function ops.write(n, pulses)
  n, pulses = tonumber(n), tonumber(pulses)
  local e, gap = events(), pulses // n
  for i = 0, n - 1 do
    if type(e.CreateNoteEvent(36 + i % 48, i * gap, 0.8, math.max(1, math.min(gap, 480)), 100)) ~= "string" then error("note " .. i) end
  end
  log("written " .. n .. " size=" .. tostring(e.GetSize()))
end
-- add:<note,time,vel127,len;...>  one part; flush:<col>:<row>:<pulses> writes all parts into a new clip
function ops.add(data)
  for n, t, v, l in data:gmatch("(%d+),(%d+),(%d+),(%d+)") do held[#held + 1] = { tonumber(n), tonumber(t), tonumber(v) / 127, tonumber(l) } end
  log("held " .. #held)
end
function ops.drop() held = {} end
function ops.flush(c, row, pulses)
  make(tonumber(c), tonumber(row), tonumber(pulses))
  log("flush start " .. #held)
  local e = events()
  for i, n in ipairs(held) do
    if type(e.CreateNoteEvent(n[1], n[2], n[3], n[4], 100)) ~= "string" then error("note " .. i) end
    if i % 256 == 0 then log("flush at " .. i) end
  end
  log("flush end size=" .. tostring(e.GetSize()))
  held = {}
end
-- load:<col>:<row>:<file>:<pulses or 0>:<name or ->
function ops.load(c, row, file, pulses, name)
  c, row, pulses = tonumber(c), tonumber(row), tonumber(pulses)
  m().SelectClip(c, row)
  log("load start steps=" .. tostring(steps()))
  log("Load " .. tostring(mpc.project.Load(file)))
  log("load end has=" .. tostring(m().HasClip(c, row)) .. " size=" .. tostring(read(function() return events().GetSize() end)) .. " steps=" .. tostring(steps()))
  if pulses > 0 then
    m().SetClipEnd(c, row, pulses)
    m().SetClipLoopEnd(c, row, pulses)
  end
  if name ~= "-" then m().SetClipName(c, row, name) end
  log("load set steps=" .. tostring(steps()))
end
-- T9: puts the pieces together and reads the text with one load, as parse_request of mpcmate does. Writes nothing.
-- The times come from the journal: a script has no clock.
function ops.drop9() pieces, bad = {}, 0; log("t9 dropped") end
function ops.load9(bytes, num, den) -- note i (from 0) has to start at i*num//den
  log("t9 pieces=" .. #pieces .. " bad=" .. bad .. " mem_kB=" .. math.floor(collectgarbage("count")))
  local text = table.concat(pieces)
  pieces = {}
  log("t9 joined bytes=" .. #text .. " expected=" .. bytes)
  local chunk, err = load(text, "request", "t", {})
  log("t9 load " .. (chunk and "ok" or "failed " .. tostring(err):sub(1, 200)))
  if not chunk then return end
  local ok, r = pcall(chunk)
  log("t9 run " .. (ok and "ok" or "failed " .. tostring(r):sub(1, 200)) .. " mem_kB=" .. math.floor(collectgarbage("count")))
  if not ok then return end
  num, den = tonumber(num), tonumber(den)
  local starts, wrong = 0, 0
  for i, n in ipairs(r.notes) do
    starts = starts + n[2]
    if n[2] ~= (i - 1) * num // den or n[1] ~= 36 + (i - 1) % 48 then
      wrong = wrong + 1
      if wrong <= 5 then log("t9 wrong note " .. i .. ": " .. table.concat(n, " ")) end
    end
  end
  log("t9 wrong=" .. wrong .. " " .. _VERSION)
  log(string.format("t9 notes=%d startsum=%d id=%s", #r.notes, starts, tostring(r.id)))
end
function ops.copyclip(fc, fr, c, row) m().CopyClip(tonumber(fc), tonumber(fr), tonumber(c), tonumber(row)) end
-- ratchet, modifiers and the three kinds of automation on the selected clip
function ops.rich()
  local e = events()
  local a = e.CreateNoteEvent(36, 0, 0.8, 480, 100)
  local b = e.CreateNoteEvent(38, 960, 0.6, 240, 50)
  local c = e.CreateNoteEvent(40, 1920, 1.0, 480, 100)
  log("ratchet " .. tostring(read(function() return e.SetNoteRatchet(a, 4) ~= nil end)))
  for _, mod in ipairs({ { b, "Pan", 0.2 }, { c, "Cutoff", 0.7 }, { c, "Level", 0.5 } }) do
    log("modifier " .. mod[2] .. " " .. tostring(read(function() return e.SetNoteOnModifier(mod[1], mod[2], mod[3]) ~= nil end)))
  end
  for i = 0, 3 do
    e.CreateTrackAutomationEvent(1, "Mod Wheel", i * 960, i / 4)
    e.CreateProgramAutomationEvent(7, "Volume", i * 960 + 120, 0.5 + i / 10)
    e.CreateInstrumentAutomationEvent(36, 513, "Tune", i * 960 + 240, 0.5 + i / 10)
  end
  log("rich size=" .. tostring(e.GetSize()))
end
function ops.name(c, row, name) log("SetClipName " .. name .. " -> " .. tostring(read(function() m().SetClipName(tonumber(c), tonumber(row), name); return m().GetClipName(tonumber(c), tonumber(row)) end))) end
function ops.edit(c, row) m().EditClip(tonumber(c), tonumber(row)) end
function ops.undo() mpc.commandManager.Undo() end
function ops.undoto(n) mpc.commandManager.UndoToIndex(tonumber(n)) end
function ops.overdub() mpc.sequencer.Overdub() end
function ops.recordoff() mpc.sequencer.RecordOff() end
function ops.playstart() mpc.sequencer.PlayStart() end
function ops.play() mpc.sequencer.Play() end
function ops.stop() mpc.sequencer.Stop() end
function ops.jump(p) mpc.sequencer.JumpToPulse(tonumber(p)) end
function ops.arm(c, on) tr(tonumber(c)).RecArm.value = on == "1" end

mpct056 = mpct056 or {}
function mpct056.HandleMIDISysex(chars)
  if type(chars) ~= "string" then return end
  if chars:byte(1) == 0xF0 then chars = chars:sub(2) end
  if chars:byte(-1) == 0xF7 then chars = chars:sub(1, -2) end
  if chars:sub(1, 2) ~= SOURCE then return end
  if chars:sub(3, 5) == "p9:" then -- a piece is not split into words, and not logged
    local sum, body = chars:sub(6):match("^(%d+):(.*)$")
    local piece = body:gsub("%%(%x%x)", function(hex) return string.char(tonumber(hex, 16)) end)
    pieces[#pieces + 1] = piece
    if checksum(piece) ~= tonumber(sum) then
      bad = bad + 1
      log("t9 bad piece " .. #pieces .. " bytes=" .. #piece)
      for at = 1, #piece, 1000 do log("t9 text " .. #pieces .. " " .. at .. " " .. piece:sub(at, at + 999)) end
    end
    return
  end
  log("rx " .. #chars)
  for word in chars:sub(3):gmatch("%S+") do
    local args = {}
    for a in word:gmatch("[^:]+") do args[#args + 1] = a end
    local name = table.remove(args, 1)
    if name ~= "add" then log("op " .. word) end
    local ok, e = pcall(ops[name] or error, table.unpack(args))
    if not ok then log("op failed " .. tostring(e)); break end
  end
  log("done")
end
function mpct056.OnLoad()
  local ok, e = pcall(function() mpct056.mappings.script.SetHandleSysex(true) end)
  log(ok and "ready" or "load failed " .. tostring(e))
end
function mpct056.OnUnload() pcall(function() mpct056.mappings.script.SetHandleSysex(false) end) end
function mpct056.HandleMIDINoteOn() end
function mpct056.HandleMIDINoteOff() end
function mpct056.HandleMIDICC() end
