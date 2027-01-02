# parts.sh <count> <scratch>: T5 over SysEx: parts of 256 notes, then one flush
n=$1; S=$2
port=$(amidi -l | awk '/MPC.*MIDI 1/ { print $2; exit }')
rm -f $S/part*.syx
python3 - $n $S <<'PY'
import sys
n, S = int(sys.argv[1]), sys.argv[2]
gap = 512 * 960 // n
notes = [f"{36+i%48},{i*gap},100,{max(1,min(gap,480))}" for i in range(n)]
for p in range(0, n, 256):
    open(f"{S}/part{p//256:04d}.syx", "wb").write(b"\xf0\x7d\x70add:" + ";".join(notes[p:p+256]).encode() + b"\xf7")
PY
du -cb $S/part*.syx | tail -1 | awk '{print "sysex bytes " $1}'
./trial.sh send drop >/dev/null
a=$(date +%s.%N); for f in $S/part*.syx; do amidi -p $port -s $f; done; b=$(date +%s.%N)
echo "transfer_s=$(echo "$b - $a" | bc)"
sleep 2
./trial.sh send "state:held" 30 | grep state
ssh $MPC_HOST "journalctl -u acvs --no-pager --since '-1min' | grep -F '[t056] held' | tail -1"
