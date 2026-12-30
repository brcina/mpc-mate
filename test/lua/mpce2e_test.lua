-- Runs tools/e2e/mpce2e.lua against a made-up MPC: lua5.4 test/lua/mpce2e_test.lua [built script] (in the repo root)
-- With the script built from calls.json, given as argument, also the calls of the list.
local script = arg[1] or "tools/e2e/mpce2e.lua"
local sent, calls, state, names, clips, printed, resolved

local real_print = print
print = function(line) printed[#printed + 1] = line end

local function fresh()
  sent, calls, clips, printed = {}, {}, {}, {}
  state = { playing = false, record = 0, popup = "No Popup", bpm = 130, save = true, load = true }
  names = { [0] = "Drums", "DrmSynth", "Lead", "Lead 2", "Keygroup 001", "MIDI 001", "CV 001", "Audio 001" }
  local function value(get) return setmetatable({}, { __index = function(_, k) if k == "value" then return get() end end }) end
  local tracks = setmetatable({}, {
    __index = function(_, i)
      if i == "Count" then
        local n = 0
        while names[n] do n = n + 1 end
        return { value = n }
      end
      return { Name = { value = names[i] } }
    end,
  })
  mpc = {
    sequencer = { RecordState = value(function() return state.record end), Playing = value(function() return state.playing end) },
    engineMode = { CurrentPopup = value(function() return state.popup end) },
    tracks = { normalTracks = tracks, SizeNormalTracks = function() return 8 end },
    clipMatrix = { GetRows = function() return 9 end, HasClip = function(c, r) return clips[c .. "," .. r] == true end },
    project = {
      Save = function(path) calls[#calls + 1] = "save " .. path; return state.save end,
      Load = function(path) calls[#calls + 1] = "load " .. path; return state.load end,
      BPM = setmetatable({}, {
        __index = function() return state.bpm end,
        __newindex = function(_, _, v) state.bpm = v; calls[#calls + 1] = "bpm" end,
      }),
    },
  }
  mpce2e = {
    midiOut = { SendMIDISysex = function(chars) sent[#sent + 1] = chars end },
    mappings = { script = { SetHandleSysex = function() end } },
    timer = { Start = function() end, Stop = function() end },
  }
  dofile(script)
  mpce2e.OnLoad()
end

local function ask(cmd, extra)
  sent, calls = {}, {}
  mpce2e.HandleMIDISysex("\x7D\x72return { id = \"7\", cmd = \"" .. cmd .. "\"" .. (extra or "") .. " }")
  assert(#calls == 0, "nothing runs while MIDI is handled")
  mpce2e.HandleTimer()
  assert(#sent == 1, cmd .. ": one answer")
  assert(sent[1]:sub(1, 4) == "\x7D\x61\1\1", "the known form of an answer")
  return (sent[1]:sub(5):match("^answer 7 (.*)$"))
end

local PROJECT = "/nvme/mpc-mate-e2e/mpc-mate-test.xpj"
local SAVED = "/nvme/mpc-mate-e2e/after.xpj"

fresh()
assert(#sent == 0, "no ready: an install waits for that word")
assert(ask("ping") == "pong")
assert(ask("open") == "opened slots=0")
assert(calls[1] == "save " .. SAVED and calls[2] == "load " .. PROJECT, "open saves aside, so that the MPC does not ask")
assert(ask("open", ", path = \"/nvme/other.xpj\"") == "opened slots=0" and calls[2] == "load " .. PROJECT, "one file only")
assert(ask("again") == "opened slots=0")
assert(calls[1] == "save " .. SAVED and calls[2] == "load " .. PROJECT, "again saves before it loads")
assert(ask("save") == "saved" and calls[1] == "save " .. SAVED)
assert(ask("change") == "changed" and state.bpm == 131)
clips["0,1"], clips["2,8"] = true, true
assert(ask("open") == "opened slots=2")
assert(ask("fly") == "refused unknown")

-- busy: nothing is opened, saved or changed
for _, case in ipairs({ { "playing", true, "playing" }, { "record", 2, "recording" }, { "popup", "MPC Question", "dialog" } }) do
  fresh()
  state[case[1]] = case[2]
  for _, cmd in ipairs({ "open", "again", "save", "change" }) do
    assert(ask(cmd) == "refused " .. case[3], cmd .. " while " .. case[1])
    assert(#calls == 0, cmd .. " did something while " .. case[1])
  end
  assert(ask("ping") == "pong")
end

-- seven of the eight names are the test project: a check may rename one track
fresh()
names[3] = "Bass"
assert(ask("save") == "saved")

-- a ninth track: not the test project, although eight names are known
fresh()
names[8] = "Keys"
assert(ask("save") == "refused tracks" and #calls == 0)

-- another project: nothing is saved, loaded or changed
fresh()
names[2], names[3] = "Keys", "Bass"
for _, cmd in ipairs({ "again", "save", "change" }) do
  assert(ask(cmd) == "refused tracks" and #calls == 0, cmd)
end

fresh()
state.save = false
assert(ask("again"):match("^refused failed reason="))
assert(#calls == 1, "no load after a save that failed")
fresh()
state.save = false
assert(ask("open"):match("^refused failed reason="))
assert(#calls == 1, "no load after a save that failed")
fresh()
state.load = false
assert(ask("open"):match("^refused failed reason="))

-- not a request of this script
fresh()
mpce2e.HandleMIDISysex("\x7D\x71return { id = \"7\", cmd = \"open\" }")
mpce2e.HandleTimer()
assert(#sent == 0 and #calls == 0, "the messages of mpc-mate are not for this script")

-- state and stop, also while something plays or a menu is open
local function playable()
  fresh()
  mpc.engineMode.CurrentMode = { value = "Track Mixer" }
  mpc.clipMatrix.StopAllClips = function() calls[#calls + 1] = "stop clips" end
  mpc.sequencer.Stop = function() calls[#calls + 1] = "stop" end
end
playable()
assert(ask("state") == "state mode=Track%20Mixer popup=No%20Popup playing=no record=0 project=yes")
state.playing, state.popup, state.record = true, "Mode Select", 2
assert(ask("state") == "state mode=Track%20Mixer popup=Mode%20Select playing=yes record=2 project=yes")
assert(ask("stop") == "stopped" and calls[1] == "stop clips" and calls[2] == "stop")
for _, cmd in ipairs({ "open", "again", "save", "change" }) do
  assert(ask(cmd):match("^refused ") and #calls == 0, cmd)
end
names[2], names[3] = "Keys", "Bass"
assert(ask("state"):match("project=no$"))
assert(ask("stop") == "refused tracks" and #calls == 0)

-- kinds resolves names and calls nothing
playable()
assert(ask("kinds", ', paths = { "mpc.sequencer.Stop", "mpc.sequencer", "mpc.nothing.There", "os.execute" }') ==
  "kinds ft--")
assert(#calls == 0)
assert(ask("kinds", ", paths = { " .. string.rep('"mpc",', 61) .. " }") == "refused args")
state.playing = true
assert(ask("kinds", ', paths = { "mpc" }') == "refused playing")

if not arg[1] then return end

-- the calls of the list, against a made-up interface that notes what is looked up and called
local function listed()
  playable()
  resolved = {}
  local function noting(prefix, t)
    return setmetatable({}, { __index = function(_, k)
      resolved[#resolved + 1] = prefix .. tostring(k)
      return t[k]
    end })
  end
  local function fn(name, result)
    return function(...)
      calls[#calls + 1] = name .. "(" .. table.concat({ ... }, ",") .. ")"
      return result
    end
  end
  mpc.engineMode.RequestModeChange = fn("mode")
  mpc.clipMatrix.TriggerClip = fn("trigger")
  mpc.clipMatrix.HasClip = function(c, r) return clips[c .. "," .. r] == true end
  mpc.force = noting("force.", { pads = { IsPressed = fn("IsPressed", false) } })
  mpc.example = noting("example.", { GetThing = fn("GetThing", 1) })
end

local function call(path, args)
  return ask("call", ', path = "' .. path .. '", args = { ' .. (args or "") .. ' }')
end

listed()
assert(call("mpc.tracks.normalTracks[#].Name", "1") == "ok string:DrmSynth")
assert(printed[#printed - 1] == "[mpc-mate-e2e] call mpc.tracks.normalTracks[1].Name()", printed[#printed - 1])
assert(call("mpc.clipMatrix.HasClip", "3, 8") == "ok boolean:false")
assert(call("mpc.engineMode.CurrentPopup") == "ok string:No%20Popup")

-- not on the list: refused, never looked up
listed()
for _, path in ipairs({ "mpc.example.GetThing", "mpc.force.pads.IsPressed", "mpc.tracks.normalTracks[0].Name" }) do
  assert(call(path, "0") == "refused closed", path)
end
assert(#resolved == 0 and #calls == 0)

-- values outside the allowed ones
for _, args in ipairs({ "8", "-1", "1.0", '"1"', "", "1, 1" }) do
  assert(call("mpc.tracks.normalTracks[#].Name", args) == "refused args", args)
end
assert(call("mpc.engineMode.RequestModeChange", '"Preferences"') == "refused args")
assert(call("mpc.clipMatrix.TriggerClip", "1, 1") == "refused args")
assert(call("mpc.clipMatrix.TriggerClip", "2, 7") == "refused args")
assert(#calls == 0)

-- the changing ones
local CHANGING = {
  { "mpc.engineMode.RequestModeChange", '"Track Mixer"', "mode(Track Mixer)" },
  { "mpc.clipMatrix.TriggerClip", "2, 1", "trigger(2,1)" },
  { "mpc.clipMatrix.StopAllClips", "", "stop clips" },
  { "mpc.sequencer.Stop", "", "stop" },
}
listed()
assert(call("mpc.clipMatrix.TriggerClip", "2, 1") == "refused no clip" and #calls == 0)
clips["2,1"] = true
for _, c in ipairs(CHANGING) do
  calls = {}
  assert(call(c[1], c[2]) == "ok nil:" and calls[1] == c[3], c[1])
end
listed()
clips["2,1"] = true
names[2], names[3] = "Keys", "Bass"
for _, c in ipairs(CHANGING) do
  assert(call(c[1], c[2]) == "refused tracks" and #calls == 0, c[1])
end
assert(call("mpc.engineMode.CurrentPopup") == "ok string:No%20Popup", "reading works in another project")

-- while something plays or a menu is open: no call
for _, case in ipairs({ { "playing", true, "playing" }, { "popup", "Mode Select", "dialog" } }) do
  listed()
  state[case[1]] = case[2]
  assert(call("mpc.sequencer.Stop") == "refused " .. case[3] and #calls == 0)
  assert(call("mpc.project.BPM") == "refused " .. case[3])
  -- the arguments are looked at first
  assert(call("mpc.tracks.normalTracks[#].Name", "8") == "refused args")
end

-- an error of the interface is named
listed()
mpc.engineMode.RequestModeChange = function() error("boom") end
assert(call("mpc.engineMode.RequestModeChange", '"Main Mode"'):match("^error .*boom"))

-- a long text is cut at the end of a character, and the cut is marked
for _, case in ipairs({
  { string.rep("a", 160), string.rep("a", 160) },
  { string.rep("a", 159) .. "\195\188", string.rep("a", 159) .. "..." },
  { string.rep("a", 161), string.rep("a", 160) .. "..." },
}) do
  mpc.engineMode.RequestModeChange = function() return case[1] end
  assert(call("mpc.engineMode.RequestModeChange", '"Main Mode"') == "ok string:" .. case[2], #case[1])
end
