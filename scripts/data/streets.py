"""Build a small ODbL route network from an Overture transportation extract.
See docs/DATA_SOURCES.md. The exported subgraph preserves least-cost routes
between catalog anchors. It cannot route to arbitrary user coordinates.
"""
import gzip
import hashlib
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

ROOT = Path('.cache')
SOURCE = ROOT / 'roads.parquet'
RELEASE = '2026-11-18.0'
SPEED = dict(residential=18, living_street=10, secondary=26, primary=30, tertiary=22,
             trunk=38, motorway=45, unclassified=18, service=10)
WALK = set(SPEED).difference({'motorway', 'trunk'}).union({'path','pedestrian','footway','steps'})
# Only plan to public road anchors. A place pin is not necessarily an entrance.
METRES = np.array([108450, 111195])
places = json.loads(subprocess.check_output(['node','--input-type=module','-e',
  "import {places} from './src/catalog/content.js'; console.log(JSON.stringify(Object.fromEntries(places.map(p=>[p.id,p.coordinates]))))"]))
nodes, coords = {}, []
graphs = {'walk': {}, 'drive': {}}
eligible = {'walk': set(), 'drive': set()}


def link(mode, a, b, metres, speed, path):
    graph = graphs[mode]
    seconds = max(1, round(metres * 3.6 / speed))
    if (a, b) not in graph or graph[a, b][1] > seconds:
        graph[a, b] = (max(1,round(metres)), seconds, path)


def permitted(restrictions, lanes):
    for r in restrictions or []:
        when = r['when'] or {}
        if when.get('recognized') or r['access_type'] in ('private','restricted'):
            return 0
        if r['access_type'] != 'denied':
            continue
        modes = when.get('mode') or []
        direction = when.get('heading')
        if (not modes and not direction) or 'foot' in modes or 'pedestrian' in modes:
            lanes &= ~1
        if not modes or any(m in modes for m in ['motor_vehicle','vehicle','motorcar','car']):
            lanes &= ~({'forward':2,'backward':4}.get(direction,6))
    return lanes


def process(row):
    kind = row['class']
    if row['subtype'] != 'road' or kind not in WALK.union(SPEED):
        return
    if any(flag in ('is_under_construction','is_abandoned','is_closed','is_proposed')
           for group in row['road_flags'] or [] for flag in group['values']):
        return
    if not row['connectors'] or len(row['connectors']) < 2:
        return
    lanes = permitted(row['access_restrictions'], (1 if kind in WALK else 0) | (6 if kind in SPEED else 0))
    if not lanes:
        return
    points = np.asarray(shapely.from_wkb(row['geometry']).coords)[:, :2]
    lengths = np.linalg.norm(np.diff(points,axis=0)*METRES,axis=1)
    cumulative = np.r_[0., np.cumsum(lengths)]
    # Overture connector fractions refer to the length along the line.
    fractions = np.r_[0.,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
    if fractions[-1] == 0: return
    fractions /= fractions[-1]
    previous = None
    for c in row['connectors']:
        ix = int(np.searchsorted(fractions, c['at']))
        if ix and (ix == len(points) or fractions[ix] - c['at'] > c['at'] - fractions[ix-1]):
            ix -= 1
        ident = c['connector_id']
        if ident not in nodes:
            nodes[ident] = len(coords)
            coords.append(points[ix].tolist())
        b = nodes[ident]
        if previous is not None:
            a, start = previous
            length = cumulative[ix] - cumulative[start]
            if length > 0 and a != b:
                path = points[start+1:ix].tolist()
                if lanes & 1:
                    link('walk', a,b,length,4.5,path)
                    link('walk', b,a,length,4.5,path[::-1])
                    eligible['walk'].update([a,b])
                if lanes & 2: link('drive', a,b,length,SPEED[kind],path)
                if lanes & 4: link('drive', b,a,length,SPEED[kind],path[::-1])
                if lanes & 6 and kind not in ('trunk','motorway'):
                    eligible['drive'].update([a,b])
        previous = b, ix


def compile_network(mode):
    graph = graphs[mode]
    indexes = np.array(list(graph),dtype=np.int32)
    matrix = csr_matrix(([edge[1] for edge in graph.values()], (indexes[:,0],indexes[:,1])),
                        shape=(len(nodes),len(nodes)))
    _, labels = connected_components(matrix, directed=True, connection='strong')
    primary = np.bincount(labels).argmax()
    candidates = np.array(sorted(i for i in eligible[mode] if labels[i] == primary))
    tree = cKDTree(np.array(coords)[candidates] * METRES)
    distances, closest = tree.query(np.array(list(places.values())) * METRES)
    anchors = {key:(int(candidates[j]),round(float(d))) for key,d,j in zip(places, distances,closest)
               if d <= 450}
    print(mode,'omitted',[(key,round(d)) for key,d in zip(places,distances) if key not in anchors],flush=True)
    used = set()
    stops = sorted(set(x for x,_ in anchors.values()))
    for current in stops:
        _, prev = dijkstra(matrix, indices=current, return_predecessors=True)
        visited = {current}
        for stop in stops:
            while stop not in visited:
                visited.add(stop)
                start = int(prev[stop])
                assert start >= 0
                used.add((start, stop))
                stop = start
    ids = {node: i for i,node in enumerate(sorted(set(stops) | {n for edge in used for n in edge}))}

    def packed(point):
        return [round((point[0]-80)*1e5),round((point[1]-13)*1e5)]

    edges = []
    for a,b in sorted(used):
        length, seconds, shape = graph[a,b]
        edges.append([ids[a],ids[b],length,seconds,*[v for p in shape for v in packed(p)]])
    out = dict(release=RELEASE, mode=mode, license='ODbL-1.0', credit='Overture Maps, © OpenStreetMap contributors, TomTom',
               anchors={s:[ids[n],d] for s,(n,d) in anchors.items()}, nodes=[packed(coords[i]) for i in ids],
               edges=edges)
    assert len(anchors)>=len(places)*0.85
    raw = json.dumps(out, separators=(',',':')).encode()
    target = ROOT / (mode + '.json.gz')
    target.write_bytes(gzip.compress(raw,mtime=0))
    print(mode, len(anchors),len(edges),len(raw),target.stat().st_size,flush=True)
    return {'anchors':len(anchors),'edges':len(edges),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}


if __name__ == '__main__':
    data = pq.ParquetFile(SOURCE)
    for batch in data.iter_batches(batch_size=5000,columns=['subtype','class','geometry','connectors','access_restrictions','road_flags']):
        for row in batch.to_pylist(): process(row)
    print('nodes',len(nodes),flush=True)
    metadata = {'release':RELEASE,'bbox':[80.02,12.58,80.35,13.22],'source':'https://docs.overturemaps.org/guides/transportation/',
        'license':'ODbL-1.0','credit':'Overture Maps, © OpenStreetMap contributors, TomTom',
        'processed':'2026-12-13','inputHash':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        'networks':{mode:compile_network(mode) for mode in graphs}}
    (ROOT/'streets.json').write_text(json.dumps(metadata,indent=2)+'\n')
