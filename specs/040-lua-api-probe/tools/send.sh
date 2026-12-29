#!/bin/sh
# send.sh "<letter> args": one step of the probe over USB MIDI, then its new journal lines, saved to output.txt
here=$(dirname "$0"); mpc=root@${MPC_IP:?}
since=$(ssh $mpc 'date "+%Y-%m-%d %H:%M:%S"')
hex=$(printf '%s' "$1" | od -An -tx1 | tr -d '\n')
amidi -p hw:1,0,0 -S "F0 7D 70 $hex F7"
sleep ${WAIT:-2}
ssh $mpc "journalctl -u acvs --no-pager -o short-precise --since '$since'" | grep -F '[probe40]' | tee -a "$here/output.txt"
