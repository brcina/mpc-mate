-- The script of the end-to-end test (038), on the MPC only while the test runs. It opens and saves one file, the test
-- project; no request can name another. `ping`, `open`, `again`, `save`, `change`; for the script interface (065)
-- `state`, `stop`, `kinds` and `call`, which calls only what the list CALLS names.
--   request: 7D 72 <percent-encoded text>   return { id = "1", cmd = "ping" }
--   answer:  7D 61 <k> <n> answer <id> …     as the script of mpc-mate answers
-- It never says `ready`: an install of mpc-mate waits for that word.

local BUILD_ID = "dev"
local DIR = "/nvme/mpc-mate-e2e/"
local PROJECT = DIR .. "mpc-mate-test.xpj"
local SAVED = DIR .. "after.xpj"
-- of the test project, in any order
local TRACKS = { "Lead", "Lead 2", "DrmSynth", "Drums", "Keygroup 001", "MIDI 001", "CV 001", "Audio 001" }
local TAG = "[mpc-mate-e2e] "
local KINDS = 60 -- names in one `kinds`

-- the list of calls.json, put in by the build of the test
local CALLS = {}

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

-- at most 160 bytes, cut at the end of a character, and the cut is marked
local function short(v)
  local s = tostring(v)
  if #s <= 160 then return s end
  local n = 160
  while n > 0 and s:byte(n + 1) >= 128 and s:byte(n + 1) < 192 do n = n - 1 end
  return s:sub(1, n) .. "..."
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

-- Whether the open project is the test project: as many tracks, and all names but one known, so that a check may
-- rename a track (065/D12).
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
  local known = 0
  for _, name in ipairs(TRACKS) do
    if names[name] then known = known + 1 end
  end
  return known >= #TRACKS - 1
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

local function failed(e) return "refused failed reason=" .. text(short(e)) end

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

-- What a name of the script interface leads to; `dev` is the table of this script. Nothing is called.
local function walk(path)
  local at
  for name in path:gmatch("[^.%[%]]+") do
    if at == nil then
      if name == "mpc" then at = mpc elseif name == "dev" then at = mpce2e else return nil end
    else
      at = at[tonumber(name) or name]
    end
    if at == nil then return nil end
  end
  return at
end

local function kind(path)
  if type(path) ~= "string" then return "-" end
  local found = read(function() return walk(path) end)
  if found == nil then return "-" end
  return type(found):sub(1, 1)
end

local function among(allowed, value)
  if type(value) == "number" and math.type(value) ~= "integer" then return false end
  if allowed.from then return type(value) == "number" and value >= allowed.from and value <= allowed.to end
  for _, one in ipairs(allowed) do
    if value == one then return true end
  end
  return false
end

local function fitting(entry, args)
  if type(args) ~= "table" then return false end
  local count = 0
  for _ in pairs(args) do count = count + 1 end
  if count ~= #entry.args then return false end
  for i, allowed in ipairs(entry.args) do
    if not among(allowed, args[i]) then return false end
  end
  return true
end

-- One entry of the list. The order: list, arguments, busy, test project, then the call.
local function call(request)
  local entry = type(request.path) == "string" and CALLS[request.path]
  if not entry then return "refused closed" end
  local args = request.args or {}
  if not fitting(entry, args) then return "refused args" end
  local reason = busy()
  if reason then return "refused " .. reason end
  if entry.changes and not is_test_project() then return "refused tracks" end
  if entry.needs == "clip" and read(function() return mpc.clipMatrix.HasClip(args[1], args[2]) end) ~= true then
    return "refused no clip"
  end
  local filled = 0
  local path = request.path:gsub("#", function()
    filled = filled + 1
    return tostring(args[filled])
  end)
  -- in the journal before the call: after a crash of the app it names what was called
  log("call " .. path .. "(" .. table.concat(args, ",", filled + 1) .. ")")
  local ok, value = pcall(function()
    local target = walk(path)
    if entry.call then return target(table.unpack(args, filled + 1, #entry.args)) end
    return target.value
  end)
  if not ok then return "error " .. text(short(value)) end
  if value == nil then return "ok nil:" end
  return "ok " .. type(value) .. ":" .. text(short(value))
end

local function state()
  local function shown(get)
    local value = read(get)
    if value == nil then return "?" end
    if value == true then return "yes" end
    if value == false then return "no" end
    return text(value)
  end
  return "state mode=" .. shown(function() return mpc.engineMode.CurrentMode.value end)
    .. " popup=" .. shown(function() return mpc.engineMode.CurrentPopup.value end)
    .. " playing=" .. shown(function() return mpc.sequencer.Playing.value end)
    .. " record=" .. shown(function() return mpc.sequencer.RecordState.value end)
    .. " project=" .. (is_test_project() and "yes" or "no")
end

local commands = {
  state = state,
  stop = function()
    if not is_test_project() then return "refused tracks" end
    local ok, e = pcall(function()
      mpc.clipMatrix.StopAllClips()
      mpc.sequencer.Stop()
    end)
    return ok and "stopped" or failed(e)
  end,
  kinds = function(request)
    local paths = request.paths
    if type(paths) ~= "table" or #paths > KINDS then return "refused args" end
    local letters = {}
    for i, path in ipairs(paths) do letters[i] = kind(path) end
    return "kinds " .. table.concat(letters)
  end,
  call = call,
  ping = function() return "pong" end,
  -- without saving first: the question of the MPC about unsaved changes stays a safeguard for the song of the user
  open = load_project,
  again = function()
    if not is_test_project() then return "refused tracks" end
    -- after a write of more notes than the history holds, saving alone leaves the project marked as unsaved
    pcall(function() mpc.commandManager.Reset() end)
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

-- also answered while something plays or a menu is open; `call` looks itself, after the list
local ANY_TIME = { ping = true, state = true, stop = true, call = true }

local function run(request)
  local command = commands[request.cmd]
  if not command then return "refused unknown" end
  if not ANY_TIME[request.cmd] then
    local reason = busy()
    if reason then return "refused " .. reason end
  end
  return command(request)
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
