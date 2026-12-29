"""Stage public OSM transport features for local review. No private addresses or user data."""
import json
import sys
from pathlib import Path

import osmium

west, south, east, north = 80.02, 12.58, 80.35, 13.26
folder = Path(sys.argv[2])
folder.mkdir(exist_ok=True)
roads = (folder / 'links.jsonl').open('w')
points = (folder / 'points.jsonl').open('w')
stops, routes, blocked = {}, [], set()
keys = ('highway', 'amenity', 'public_transport', 'tourism', 'leisure', 'barrier',
        'route', 'shop', 'historic', 'place', 'railway')
stream = osmium.FileProcessor(sys.argv[1]).with_locations('sparse_file_array').with_filter(
    osmium.filter.KeyFilter(*keys))
for feature in stream:
    if feature.is_relation():
        if feature.tags.get('route') == 'bus' and feature.tags.get('ref'):
            refs = [m.ref for m in feature.members if m.type == 'n' and m.ref in stops]
            if len(refs) >= 2:
                routes.append([feature.id, feature.tags['ref'], refs])
        continue
    if feature.is_node():
        loc = feature.location
    else:
        if not len(feature.nodes):
            continue
        loc = feature.nodes[0].location
    if not loc.valid() or not west <= loc.lon <= east or not south <= loc.lat <= north:
        continue
    t = dict(feature.tags)
    if feature.is_node() and t.get('barrier') not in (None, 'kerb', 'entrance', 'cattle_grid'):
        blocked.add(feature.id)
    if t.get('access') in ('no', 'private', 'restricted', 'customers', 'permit'):
        continue
    if feature.is_way() and t.get('highway') and t.get('area') != 'yes':
        coords = [[v.ref, v.lon, v.lat] for v in feature.nodes if v.location.valid()]
        if len(coords) == len(feature.nodes) and len(coords) >= 2:
            roads.write(json.dumps([t, coords], ensure_ascii=False, separators=(',', ':')) + '\n')
    if not (feature.is_node() or feature.is_closed()):
        continue
    xy = [loc.lon, loc.lat]
    if feature.is_way():
        pts = [(v.lon, v.lat) for v in feature.nodes if v.location.valid()]
        xy = [round(sum(c) / len(c), 7) for c in zip(*pts)]
    name = t.get('name:en') or t.get('name')
    if feature.is_node() and name and (t.get('highway') == 'bus_stop' or
            (t.get('bus') == 'yes' and t.get('public_transport') == 'platform')):
        stops[feature.id] = [name, t.get('name:ta', ''), *xy]
    if name and any(k in t for k in ('amenity','leisure','historic','place','tourism','shop','railway')):
        row = [feature.type_str() + str(feature.id), name, xy,
               {k:v for k,v in t.items() if k in keys or k in ('name:ta','wheelchair','operator','religion')}]
        points.write(json.dumps(row, ensure_ascii=False) + '\n')

for key, data in [('stops',stops),('buses',routes),('blocked',sorted(blocked))]:
    (folder / (key+'.json')).write_text(json.dumps(data, ensure_ascii=False))
    print(key, len(data))
