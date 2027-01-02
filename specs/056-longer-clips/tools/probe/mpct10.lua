-- Trial script of 056 T10. Not part of mpc-mate. A message F0 7D 72 <request text, percent-encoded> F7 whose text ends in
-- "--sum <id> <sum>" is compared with its sum, read with load as a request of today, and answered. Writes nothing.
-- The output goes to the journal, tag [t10]; only messages that arrived other than sent are logged.
local SOURCE = "\x7D\x72"
local got, bad = 0, 0

local function log(t) print("[t10] " .. tostring(t):gsub("[\r\n]+", "\\n")) end
local function checksum(s)
  local sum = 0
  for i = 1, #s do sum = (sum * 31 + s:byte(i)) % 2147483647 end
  return sum
end

mpct10 = mpct10 or {}
function mpct10.HandleMIDISysex(chars)
  if type(chars) ~= "string" then return end
  if chars:byte(1) == 0xF0 then chars = chars:sub(2) end
  if chars:byte(-1) == 0xF7 then chars = chars:sub(1, -2) end
  if chars:sub(1, 2) ~= SOURCE then return end
  local text = chars:sub(3):gsub("%%(%x%x)", function(hex) return string.char(tonumber(hex, 16)) end)
  if text == "stat" then log("stat got=" .. got .. " bad=" .. bad); got, bad = 0, 0; return end
  got = got + 1
  local body, id, sum = text:match("^(.*)\n%-%-sum ([%w-]+) (%d+)$")
  local ok = body ~= nil and checksum(body) == tonumber(sum)
  id = id or text:match('id = "([%w-]+)"') or "unknown"
  if not ok then
    bad = bad + 1
    local chunk = load(text, "request", "t", {})
    local ran = chunk and pcall(chunk)
    log("bad " .. id .. " message=" .. got .. " bytes=" .. #text .. " load=" .. (chunk and (ran and "ok" or "runfail") or "fail"))
    for at = 1, #text, 1000 do log("text " .. id .. " " .. at .. " " .. text:sub(at, at + 999)) end
  end
  local answer = "answer " .. id .. " " .. (ok and "ok" or "bad")
  pcall(function() mpct10.midiOut.SendMIDISysex("\x7D\x61" .. string.char(1, 1) .. answer, 0) end)
end
function mpct10.OnLoad()
  local ok, e = pcall(function() mpct10.mappings.script.SetHandleSysex(true) end)
  log(ok and "ready" or "load failed " .. tostring(e))
end
function mpct10.OnUnload() pcall(function() mpct10.mappings.script.SetHandleSysex(false) end) end
function mpct10.HandleMIDINoteOn() end
function mpct10.HandleMIDINoteOff() end
function mpct10.HandleMIDICC() end
