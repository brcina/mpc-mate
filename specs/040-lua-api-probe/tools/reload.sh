#!/bin/sh
# copies the probe to the MPC and lets mpc-mate reload all scripts
here=$(dirname "$0"); mpc=root@${MPC_IP:?}
ssh $mpc "cat > '/nvme/MPC Documents/Devices/mpc-mate-probe/mpcprobe.lua'" < "$here/mpcprobe.lua"
since=$(ssh $mpc 'date "+%Y-%m-%d %H:%M:%S"')
(cd "$here/../../.." && node src/cli.ts script reload)
ssh $mpc "journalctl -u acvs --no-pager -o short-precise --since '$since'" | grep -E 'probe40|ready|rror'
