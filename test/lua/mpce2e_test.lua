-- Runs tools/e2e/mpce2e.lua against a made-up MPC: lua5.4 test/lua/mpce2e_test.lua (in the repo root)
local sent, calls, state, names, clips, printed

print = function(line) printed[#printed + 1] = line end

local function fresh()
  sent, calls, clips, printed = {}, {}, {}, {}
  state = { playing = false, record = 0, popup = "No Popup", bpm = 130, save = true, load = true }
  names = { [0] = "Drums", "DrmSynth", "Lead", "Lead 2" }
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
    tracks = { normalTracks = tracks, SizeNormalTracks = function() return 4 end },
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
  dofile("tools/e2e/mpce2e.lua")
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
assert(#calls == 1 and calls[1] == "load " .. PROJECT, "open does not save")
assert(ask("open", ", path = \"/nvme/other.xpj\"") == "opened slots=0" and calls[1] == "load " .. PROJECT, "one file only")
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

-- another project: nothing is saved, loaded or changed
fresh()
names[3] = "Bass"
for _, cmd in ipairs({ "again", "save", "change" }) do
  assert(ask(cmd) == "refused tracks" and #calls == 0, cmd)
end

fresh()
state.save = false
assert(ask("again"):match("^refused failed reason="))
assert(#calls == 1, "no load after a save that failed")
fresh()
state.load = false
assert(ask("open"):match("^refused failed reason="))

-- not a request of this script
fresh()
mpce2e.HandleMIDISysex("\x7D\x71return { id = \"7\", cmd = \"open\" }")
mpce2e.HandleTimer()
assert(#sent == 0 and #calls == 0, "the messages of mpc-mate are not for this script")
