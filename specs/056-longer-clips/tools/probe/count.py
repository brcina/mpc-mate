import gzip, json, sys
t = gzip.open(sys.argv[1]).read().decode()
d = json.loads(t[t.index('{'):])['data']
for e in d['sharedClipMatrixData'][int(sys.argv[2]) - 1].get('clips', []):
    if e['key'] == 'Lead':
        ev = e['value']['eventList']['events']
        print('copy Lead events', len(ev), 'notes', sum(x['type'] == 3 for x in ev), 'end', e['value']['endPulses'], 'name', e['value']['name'])
