#!/bin/sh
# build.sh <dir>: makes the trial script mpct056.lua/.ini from the script of mpc-mate. It listens on 7D 72 and answers on 7D 62.
here=$(dirname "$0"); out=${1:?}
sed -e 's/\bmpcmate\./mpct056./g' \
  -e 's/^local TAG = .*/local TAG = "[t056] "/' \
  -e 's/^local MAX_NOTES = 256 .*/local MAX_NOTES = 2048/' \
  -e 's/ and r\.pulses <= 61440//' \
  -e 's/^local REQUEST = "\\x71"/local REQUEST = "\\x72"/' \
  -e 's/^local ANSWER = "\\x61"/local ANSWER = "\\x62"/' \
  -e 's/^function mpct056\.HandleMIDISysex(chars)$/&\n  if type(chars) == "string" and chars:sub(1, 2) == MANUFACTURER .. REQUEST then log("rx " .. #chars) end/' \
  -e '/^  if request\.cmd == "ping" then/i\
  if request.cmd == "t056save" then return "saved " .. tostring(mpc.project.Save(request.path)) end\
  if request.cmd == "t056clear" then\
    local column = track_named(request.track).column\
    mpc.clipMatrix.DeleteClip(column, request.row)\
    return "cleared has=" .. tostring(has_clip(column, request.row))\
  end' \
  "$here/../../../src/mpc/mpcmate.lua" > "$out/mpct056.lua"
printf '[info]\ndevice=mpc-mate-t056\nmanufacturer=mpc-mate\ninput=USB MIDI Port 1\noutput=USB MIDI Port 1\nscript=mpct056.lua\nscriptVersion=1.0\n' > "$out/mpct056.ini"
