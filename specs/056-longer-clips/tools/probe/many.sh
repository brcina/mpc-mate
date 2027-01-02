# many.sh <count> <scratch>: T5 by file: build, transfer, load, ping, saved copy, count, remove
S=$2; n=$1
python3 pattern.py many $S $n 512 >/dev/null
ls -l $S/n$n.mpcpattern | awk '{print "file bytes " $5}'
a=$(date +%s.%N); scp -q $S/n$n.mpcpattern $MPC_HOST:/tmp/mpc056/; b=$(date +%s.%N)
./trial.sh send "load:2:4:/tmp/mpc056/n$n.mpcpattern:491520:T5-$n" 600 | tee -a $S/log.txt | grep -E "load|Load|not done|failed|done"; c=$(date +%s.%N)
echo "n=$n transfer_s=$(echo "$b - $a" | bc) write_call_s=$(echo "$c - $b" | bc) (incl. 1 s poll)"
node ../../../../src/cli.ts ping
./trial.sh send "sel:2:2 copy:/tmp/mpc056/t5.xpj" 120 | tee -a $S/log.txt | grep -E "Save|not done"
scp -q $MPC_HOST:/tmp/mpc056/t5.xpj $S/t5-$n.xpj
python3 -I -c "
import gzip,json,sys
t=gzip.open(sys.argv[1]).read().decode();d=json.loads(t[t.index('{'):])['data']
for e in d['sharedClipMatrixData'][3]['clips']:
  c=e['value'];ev=c['eventList']['events'];print('copy', e['key'], 'events', len(ev), 'notes', sum(x['type']==3 for x in ev), 'end', c['endPulses'])
" $S/t5-$n.xpj
./trial.sh send "del:2:4" 120 | tee -a $S/log.txt | grep -E "del |not done"
