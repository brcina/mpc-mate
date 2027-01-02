#!/bin/sh
# trial.sh install | send "<step> [arguments]"... | remove (README.md). Needs MPC_HOST.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
mpc=${MPC_HOST:?set MPC_HOST to root@<address of the MPC>}
folder='/nvme/MPC Documents/Devices/mpc-mate-probe'
safety=/nvme/mpc-mate-safety
test_project=mpc-mate-test.xpj

cursor() { ssh "$mpc" 'journalctl -u acvs -n 0 --show-cursor' | sed -n 's/^-- cursor: //p'; }
since() { ssh "$mpc" "journalctl -u acvs --no-pager -o short-precise --after-cursor='$1'"; }
reload() { node "$repo/src/cli.ts" script reload; }

# One SysEx message to USB MIDI port 1 of the MPC.
sysex() {
  port=${MIDI_PORT:-$(amidi -l | awk '/MPC.*MIDI 1/ { print $2; exit }')}
  [ -n "$port" ] || { echo "no MIDI port of the MPC (USB cable? see amidi -l)" >&2; exit 1; }
  amidi -p "$port" -S "F0 7D 70 $(printf '%s' "$1" | od -An -v -tx1 | tr -d '\n') F7"
}

# Sends one step, waits for its last line and appends what the probe logged to output.txt.
step() {
  at=$(cursor)
  [ -n "$at" ] || { echo "the journal of the MPC names no cursor" >&2; exit 1; }
  sysex "$1"
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    sleep 1
    lines=$(since "$at" | grep -F '[probe]' || true)
    case $lines in *"[probe] done "* | *REFUSED* | *"unknown step"*) break ;; esac
  done
  [ -n "$lines" ] || { echo "no answer to '$1': is the probe installed?" >&2; exit 1; }
  printf '%s\n' "$lines" | tee -a "$here/output.txt"
}

case ${1:-} in
install)
  ssh "$mpc" "mkdir -p '$folder' && cat > '$folder/mpcprobe.ini'" < "$here/mpcprobe.ini"
  ssh "$mpc" "cat > '$folder/mpcprobe.lua'" < "$here/mpcprobe.lua"
  at=$(cursor)
  reload
  sleep 2
  since "$at" | grep -E '\[probe\]|rror' | tee -a "$here/output.txt"
  ;;
send)
  shift
  open=$(ssh "$mpc" "grep 'name=\"lastProjectPath\"' /data/Settings/MPC/CurrentProject")
  case $open in
  *"/$test_project\""*) ;;
  *) echo "refused: the open project is not $test_project" >&2; exit 1 ;;
  esac
  ssh "$mpc" "mkdir -p $safety"
  copy=$safety/trial-$(date +%Y%m%d-%H%M%S).xpj
  step "copy $copy"
  ssh "$mpc" "test -s $copy" || { echo "no safety copy, nothing sent" >&2; exit 1; }
  for s in "$@"; do step "$s"; done
  ;;
remove)
  ssh "$mpc" "rm -rf '$folder'"
  reload
  ssh "$mpc" "ls '/nvme/MPC Documents/Devices'"
  ;;
*)
  sed -n 2p "$0" >&2
  exit 2
  ;;
esac
