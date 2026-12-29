"""Compile a small street-stop index alongside the ODbL road databases."""
import json
import re
import sys
from pathlib import Path

root=Path(sys.argv[1])
names=json.loads((root/'stops.json').read_text())
stops=[['n'+key,*v] for key,v in names.items()]
for line in (root/'points.jsonl').open():
    key,name,xy,t=json.loads(line)
    if t.get('amenity')=='bus_station' and key[1:] not in names and not re.search(r'depot|garage|private|omni',name,re.I):
        stops.append([key,name,t.get('name:ta',''),*xy])
routes=[]
for osm,ref,seq in json.loads((root/'buses.json').read_text()):
    if re.fullmatch(r'[A-Za-z0-9 ]{1,10}',ref):
        routes.append([osm,ref.replace(' ',''),['n'+str(i) for i in seq]])
data={'release':'2026-12-28','license':'ODbL-1.0','credit':'© OpenStreetMap contributors','stops':stops,'routes':routes}
(root/'stops-index.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(stops),len(routes))
