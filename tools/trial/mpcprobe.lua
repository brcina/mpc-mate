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
local steps = {
  -- reads only: replace with what the trial asks
  info = function()
    log("tempo=" .. tostring(read(function() return mpc.project.BPM.value end))
      .. " mode=" .. tostring(read(function() return mpc.engineMode.CurrentMode.value end))
      .. " busy=" .. tostring(busy()))
    for i = 0, mpc.tracks.SizeNormalTracks() - 1 do
      log("track " .. i .. " " .. tostring(read(function() return mpc.tracks.normalTracks[i].Name.value end)))
    end
  end,
  -- copy <path>: safety copy of the open project, which stays open. Overwrites <path> without asking.
  copy = function(a)
    call("Save " .. tostring(a[1]), function() return mpc.project.Save(a[1]) end)
  end,
  -- tempo <bpm>: example of a change, replace with your own. Look at the result with a later `info`.
  tempo = function(a)
    local bpm = assert(tonumber(a[1]), "tempo <bpm>")
    log("before " .. tostring(mpc.project.BPM.value))
    call("BPM " .. bpm, function() mpc.project.BPM.value = bpm end)
  end,
}
local CHANGING = { tempo = true }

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
