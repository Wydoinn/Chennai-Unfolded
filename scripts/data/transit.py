"""Build a dated, offline ODbL stop and service index from two reviewed Chennai One feeds."""
import csv
import gzip
import hashlib
import io
import json
import math
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

# Pin the reviewed inputs. Do not fetch feeds in builds or on clients.
sources = {
    'rail': ('suburban', '19326d79a367313fc4ddf773278ea9b6b34548b6ec9d59a212f65efe0efe50f9'),
    'bus': ('mtc', 'b6d23133953ac1a17a2f3c55219d76a16ec7ac10c79f4738311b49af46ebfba6'),
}
root = Path(sys.argv[1])
base = 'https://raw.githubusercontent.com/reclaimchennai/ChennaiGTFS/chennai-one-feeds-v2/data/'
credit = 'Reclaim Chennai · MTC · Southern Railway · CUMTA (Government Open Data Licence – India) · © OpenStreetMap contributors'


def clock(value):
    h, m, _ = map(int, value.split(':'))
    return 60*h+m


def simplify(points):
    # Retain bends in the operator paths at approximately 18 m tolerance.
    keep = {0, len(points)-1}
    stack = [(0, len(points)-1)]
    while stack:
        start, end = stack.pop()
        x, y = points[start]
        dx, dy = points[end][0]-x, points[end][1]-y
        dd = dx*dx+dy*dy or 1
        best, split = 16**2, None
        for i in range(start+1, end):
            a, b = points[i][0]-x, points[i][1]-y
            t = max(0, min(1, (a*dx+b*dy)/dd))
            delta = (a-t*dx)**2+(b-t*dy)**2
            if delta > best:
                best, split = delta, i
        if split is not None:
            keep.add(split)
            stack.extend([(start, split), (split, end)])
    return [points[i] for i in sorted(keep)]


def build(mode):
    filename, checksum = sources[mode]
    filename = 'chennai-one-'+filename+'-gtfs.zip'
    raw = (root/filename).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == checksum, 'Review the new feed before updating the hash'
    archive = zipfile.ZipFile(io.BytesIO(raw))

    def rows(name):
        return csv.DictReader(io.TextIOWrapper(archive.open(name+'.txt'), encoding='utf-8-sig'))

    version = next(rows('feed_info'))['feed_version']
    stops = {}
    entrances = defaultdict(list)
    for r in rows('stops'):
        x, y = float(r['stop_lon']), float(r['stop_lat'])
        if r.get('location_type') == '2':
            entrances[r['parent_station']].append([r['stop_name'].split()[-1], x, y])
        if r.get('location_type', '0') != '0':
            continue
        assert 79.5 < x < 80.5 and 12.5 < y < 13.6
        code = r.get('stop_code') or ('PZV' if mode == 'rail' else r['stop_id'])
        stops[r['stop_id']] = [code, r['stop_name'].strip(), x, y]
    assert len({row[0] for row in stops.values()}) == len(stops)
    records = list(stops.values())
    index = {key: i for i, key in enumerate(stops)}
    trips = {r['trip_id']: r for r in rows('trips')}
    names = {r['route_id']: r['route_long_name'] for r in rows('routes')}
    times = defaultdict(list)
    for r in rows('stop_times'):
        times[r['trip_id']].append((int(r['stop_sequence']), index[r['stop_id']], clock(r['departure_time'])))
    assert times.keys() == trips.keys()
    result = dict(version=version, credit=credit, license='ODbL-1.0', source=base+filename,
                  sha256=checksum, stops=records)
    if mode == 'rail':
        # Some runs omit the final call. Retain only observed departures,
        # separate from the corridor diagrams and the destination headsign.
        trains = []
        for key, rows_ in times.items():
            trip = trips[key]
            number = trip['route_id']
            calls = [[i, minute] for _, i, minute in sorted(rows_)]
            assert len(set(i for i, _ in calls)) == len(calls) and len(calls) > 1
            trains.append([key, number, names[number], trip['service_id'], calls])
        fares = defaultdict(dict)
        products = {r['fare_product_id']: int(float(r['amount'])) for r in rows('fare_products')}
        for r in rows('fare_leg_rules'):
            key = r['from_area_id']+'-'+r['to_area_id']
            product = r['fare_product_id']
            fares[key]['first' if product.startswith('FIRST') else 'second'] = products[product]
        result.update(trains=trains, fares=fares, entrances={k[4:]: v for k, v in entrances.items()})
    else:
        paths = defaultdict(list)
        for r in rows('shapes'):
            paths[r['shape_id']].append((round(float(r['shape_pt_lon'])*100000),
                                         round(float(r['shape_pt_lat'])*100000)))
        groups = defaultdict(list)
        for key, rows_ in times.items():
            trip = trips[key]
            seq = sorted(rows_)
            pattern = (trip['route_id'], tuple(i for _, i, _ in seq))
            groups[pattern].append((seq[0][2], trip['service_id'], trip['shape_id']))
        variants = []
        for (number, seq), services in sorted(groups.items()):
            assert len(set(seq)) == len(seq) and len(seq) > 1 and number.isalnum()
            # Stop order is authoritative. A malformed geometry must never
            # cause a map to jump to another corridor.
            path = paths[services[0][2]]
            def gap(i, point):
                return math.dist(records[i][2:], [v/100000 for v in point])
            shape = []
            if path and gap(seq[0], path[0]) < .004 and gap(seq[-1], path[-1]) < .004:
                shape = simplify(path)
            key = number+'-'+hashlib.sha256(','.join(records[i][0] for i in seq).encode()).hexdigest()[:9]
            variants.append([key, number, seq,
                             sorted({m for m, d, _ in services if d == 'Regular'}),
                             sorted({m for m, d, _ in services if d == 'HSC'}), shape])
        result['variants'] = variants
        print('Bus patterns', len(variants), 'with geometry', sum(bool(r[-1]) for r in variants))
    blob = gzip.compress(json.dumps(result, ensure_ascii=False, separators=(',', ':')).encode(), mtime=0)
    (root/(mode+'.bin')).write_bytes(blob)
    print(mode, version, len(stops), 'stops', len(blob), 'bytes')


for mode in sources:
    build(mode)
