#!/bin/sh
# trial.sh install | send "<op> <op>..." [seconds to wait] | remove. Needs MPC_HOST. Every send is one call of the script.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
mpc=${MPC_HOST:?set MPC_HOST to root@<address of the MPC>}
folder='/nvme/MPC Documents/Devices/mpc-mate-t056'
cursor() { ssh "$mpc" 'journalctl -u acvs -n 0 --show-cursor' | sed -n 's/^-- cursor: //p'; }
since() { ssh "$mpc" "journalctl -u acvs --no-pager -o short-unix --after-cursor='$1'"; }
case ${1:-} in
install)
  ssh "$mpc" "mkdir -p '$folder' && cat > '$folder/mpct056.ini'" < "$here/mpct056.ini"
  ssh "$mpc" "cat > '$folder/mpct056.lua'" < "$here/mpct056.lua"
  at=$(cursor)
  node "$repo/src/cli.ts" script reload
  sleep 2
  since "$at" | grep -E 't056|rror' || true
  ;;
send)
  open=$(ssh "$mpc" "grep 'name=\"lastProjectPath\"' /data/Settings/MPC/CurrentProject")
  case $open in *'/mpc-mate-test.xpj"'*) ;; *) echo "refused: the open project is not mpc-mate-test" >&2; exit 1 ;; esac
  port=$(amidi -l | awk '/MPC.*MIDI 1/ { print $2; exit }')
  syx=$(mktemp)
  { printf '\360\175\160%s' "$2"; printf '\367'; } > "$syx"
  at=$(cursor)
  amidi -p "$port" -s "$syx"
  rm "$syx"
  i=0
  while :; do
    sleep 1
    lines=$(since "$at" | grep -F '[t056]' || true)
    case $lines in *"[t056] done"*) break ;; esac
    i=$((i + 1))
    [ "$i" -lt "${3:-15}" ] || { echo "not done after ${3:-15} s" >&2; break; }
  done
  printf '%s\n' "$lines" | sed 's/ mpc-live-iii [^:]*: \[t056\]//'
  ;;
remove)
  ssh "$mpc" "rm -rf '$folder'"
  node "$repo/src/cli.ts" script reload
  ssh "$mpc" "ls '/nvme/MPC Documents/Devices'"
  ;;
*) sed -n 2p "$0" >&2; exit 2 ;;
esac
