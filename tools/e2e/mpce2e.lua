-- The script of the end-to-end test (038), on the MPC only while the test runs. It opens and saves one file, the test
-- project; no request can name another. `ping`, `open`, `again`, `save`, `change`.
--   request: 7D 72 <percent-encoded text>   return { id = "1", cmd = "ping" }
--   answer:  7D 61 <k> <n> answer <id> …     as the script of mpc-mate answers
-- It never says `ready`: an install of mpc-mate waits for that word.

local BUILD_ID = "dev"
local DIR = "/nvme/mpc-mate-e2e/"
local PROJECT = DIR .. "mpc-mate-test.xpj"
local SAVED = DIR .. "after.xpj"
local TRACKS = { "Lead", "Lead 2", "DrmSynth", "Drums" } -- of the test project, in any order
local TAG = "[mpc-mate-e2e] "

local MANUFACTURER = "\x7D"
local REQUEST = "\x72"
local ANSWER = "\x61"

local job = nil -- the request waiting for the timer

local function log(text) print(TAG .. text) end

local function read(get)
  local ok, value = pcall(get)
  if ok then return value end
  return nil
end

local function text(v)
  return (tostring(v):gsub("[^%w%-_.~]", function(c) return string.format("%%%02X", c:byte()) end))
end

local function parse_request(chars)
  if type(chars) ~= "string" or chars:sub(1, 2) ~= MANUFACTURER .. REQUEST then return nil end
  local body = chars:sub(3):gsub("%%(%x%x)", function(hex) return string.char(tonumber(hex, 16)) end)
  local chunk = load(body, "request", "t", {})
  if not chunk then return nil end
  local ok, request = pcall(chunk)
  if not ok or type(request) ~= "table" then return nil end
  if type(request.id) ~= "string" or not request.id:match("^[%w-]+$") then return nil end
  return request
end

local function send(line)
  pcall(function() mpce2e.midiOut.SendMIDISysex(MANUFACTURER .. ANSWER .. string.char(1, 1) .. line, 0) end)
end

-- Why nothing may be opened or saved now, or nil; what cannot be read counts as a dialog.
local function busy()
  local record = read(function() return mpc.sequencer.RecordState.value end)
  local playing = read(function() return mpc.sequencer.Playing.value end)
  if record == nil or playing == nil then return "dialog" end
  if record ~= 0 then return "recording" end
  if playing ~= false then return "playing" end
  if read(function() return mpc.engineMode.CurrentPopup.value end) ~= "No Popup" then return "dialog" end
  return nil
end

-- Whether the open project has the tracks of the test project and no other ones.
local function is_test_project()
  local tracks = read(function() return mpc.tracks.normalTracks end)
  local count = tracks and read(function() return tracks.Count.value end)
  if count ~= #TRACKS then return false end
  local names = {}
  for i = 0, count - 1 do
    local name = read(function() return tracks[i].Name.value end)
    if type(name) ~= "string" then return false end
    names[name] = true
  end
  for _, name in ipairs(TRACKS) do
    if not names[name] then return false end
  end
  return true
end

local function filled_slots()
  local m = mpc.clipMatrix
  local rows, found = m.GetRows(), 0
  for column = 0, mpc.tracks.SizeNormalTracks() - 1 do
    for row = 1, rows - 1 do
      if m.HasClip(column, row) then found = found + 1 end
    end
  end
  return found
end

local function failed(e) return "refused failed reason=" .. text(tostring(e):sub(1, 160)) end

local function save()
  local ok, result = pcall(function() return mpc.project.Save(SAVED) end)
  if ok and result == true then return nil end
  return failed(ok and ("Save returned " .. tostring(result)) or result)
end

-- Loads the test project and says how many slots of it are filled: the test expects none.
local function load_project()
  local ok, result = pcall(function() return mpc.project.Load(PROJECT) end)
  if not ok or result ~= true then return failed(ok and ("Load returned " .. tostring(result)) or result) end
  local counted, slots = pcall(filled_slots)
  if not counted then return failed(slots) end
  return "opened slots=" .. slots
end

local commands = {
  ping = function() return "pong" end,
  -- without saving first: the question of the MPC about unsaved changes stays a safeguard for the song of the user
  open = load_project,
  again = function()
    if not is_test_project() then return "refused tracks" end
    return save() or load_project()
  end,
  save = function()
    if not is_test_project() then return "refused tracks" end
    return save() or "saved"
  end,
  -- a change "by someone else": one step of tempo, one entry in the undo list
  change = function()
    if not is_test_project() then return "refused tracks" end
    local ok, e = pcall(function() mpc.project.BPM.value = mpc.project.BPM.value + 1 end)
    return ok and "changed" or failed(e)
  end,
}

local function run(request)
  local command = commands[request.cmd]
  if not command then return "refused unknown" end
  if request.cmd ~= "ping" then
    local reason = busy()
    if reason then return "refused " .. reason end
  end
  return command()
end

mpce2e = mpce2e or {}

function mpce2e.HandleMIDISysex(chars)
  local ok, request = pcall(parse_request, chars)
  if not ok or not request then return end
  job = request
  mpce2e.timer.Start(10)
end

-- The work is done in the timer and not while MIDI is handled: a load takes seconds.
function mpce2e.HandleTimer()
  mpce2e.timer.Stop()
  local request = job
  job = nil
  if not request then return end
  local ok, answer = pcall(run, request)
  if not ok then answer = failed(answer) end
  log(tostring(request.cmd) .. " " .. answer)
  send("answer " .. request.id .. " " .. answer)
end

function mpce2e.OnLoad()
  if not pcall(function() mpce2e.mappings.script.SetHandleSysex(true) end) then
    log("no SysEx")
    return
  end
  log("loaded " .. BUILD_ID)
end

function mpce2e.OnUnload()
  pcall(function() mpce2e.mappings.script.SetHandleSysex(false) end)
  mpce2e.timer.Stop()
  job = nil
  log("unloaded")
end

function mpce2e.HandleMIDINoteOn() end
function mpce2e.HandleMIDINoteOff() end
function mpce2e.HandleMIDICC() end
