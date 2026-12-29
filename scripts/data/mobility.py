"""Build directional, offline planning graphs from staged OSM ways. No turn navigation."""
import gzip
import hashlib
import json
import math
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

root = Path(sys.argv[1])
blocked = set(json.loads((root/'blocked.json').read_text()))
pins = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {places} from './src/catalog/content.js'; console.log(JSON.stringify(Object.fromEntries(places.map(p=>[p.id,p.coordinates]))))"]))
scale = np.array([108450,111195])
speeds = dict(residential=18, living_street=10, unclassified=18, tertiary=22,
              service=10, secondary=26, primary=30, trunk=38, motorway=45)
bicycle = {'residential','living_street','service','unclassified','tertiary','secondary','cycleway'}
denied = {'private','no','restricted','permit','customers','delivery','agricultural','forestry','destination','dismount'}

def permissions(t, mode):
    if any(k.endswith(':conditional') for k in t) or t.get('access') in denied:
        return None
    if t.get('service') in ('driveway','emergency_access','parking_aisle','drive-through'):
        return None
    road = t['highway'].removesuffix('_link')
    if t.get('construction') or t.get('proposed') or t.get('motorroad') == 'yes' and mode != 'drive':
        return None
    if mode == 'walk':
        if road in ('trunk','motorway') or road not in set(speeds) | {'footway','pedestrian','steps','path'}:
            return None
        if t.get('foot') in denied:
            return None
        return (4.5, True, True)
    if t.get('vehicle') in denied:
        return None
    way = t.get('oneway', 'yes' if t.get('junction')=='roundabout' or road=='motorway' else 'no')
    if mode == 'cycle':
        if road not in bicycle or t.get('bicycle') in denied or t.get('tunnel') == 'yes':
            return None
        if t.get('surface') in ('unpaved','sand','dirt','mud','ground','gravel'):
            return None
        way = t.get('oneway:bicycle', way)
        speed = 12
    else:
        if road not in speeds or t.get('motor_vehicle') in denied or t.get('motorcar') in denied:
            return None
        speed = speeds[road]
    if way not in ('1','yes','true','no','false','0','-1'):
        return None
    return (speed,way!='-1',way not in ('yes','1','true'))

def build(mode):
    edges, ids, coords, eligible = {}, {}, [], set()
    def add(a,b,sec):
        if sec < edges.get((a,b),math.inf):
            edges[a,b] = sec
    with (root/'links.jsonl').open() as file:
        for line in file:
            t,points=json.loads(line)
            perm=permissions(t,mode)
            if not perm:
                continue
            speed,forward,back=perm
            last=None
            for ref,x,y in points:
                if ref in blocked:
                    last=None
                    continue
                n=ids.setdefault(ref,len(ids))
                if n==len(coords):
                    coords.append((x,y))
                if last is not None and n!=last:
                    u,v=coords[last]
                    length=math.hypot((x-u)*108450,(y-v)*111195)
                    sec=max(.01,length*3.6/speed)
                    if forward: add(last,n,sec)
                    if back: add(n,last,sec)
                    if t['highway'].removesuffix('_link') not in ('motorway','trunk'):
                        eligible.update((n,last))
                last=n
    indexes=np.array(list(edges),dtype=np.int32)
    matrix=csr_matrix((list(edges.values()),(indexes[:,0],indexes[:,1])),shape=(len(ids),len(ids)))
    del ids,indexes
    _,labels=connected_components(matrix,directed=True,connection='strong')
    main=np.bincount(labels).argmax()
    nodes=np.array(sorted(i for i in eligible if labels[i]==main))
    tree=cKDTree(np.array(coords)[nodes]*scale)
    distances,closest=tree.query(np.array(list(pins.values()))*scale)
    # Interior pins at the zoo and national park cannot stand in for gates.
    anchors={k:(int(nodes[j]),round(d)) for k,d,j in zip(pins,distances,closest)
             if d<=(225 if mode=='cycle' else 450) and k not in
             ('guindy','zoo','bridge','ennore-creek','korattur','pallikaranai','puzhal','porur')}
    print(mode, len(coords),len(anchors),'omitted',sorted(set(pins)-anchors.keys()),flush=True)
    used=set()
    stops=sorted(set(v[0] for v in anchors.values()))
    for start in stops:
        _,prev=dijkstra(matrix,indices=start,return_predecessors=True)
        done={start}
        for end in stops:
            while end not in done:
                done.add(end)
                parent=int(prev[end])
                assert parent>=0
                used.add((parent,end))
                end=parent
    # Collapse non-branching chains while retaining every geometry point.
    neighbours=defaultdict(set)
    for i,j in used:
        neighbours[i].add(j)
        neighbours[j].add(i)
    junction=set(stops)|{i for i,a in neighbours.items() if len(a)!=2}
    for i,a in neighbours.items():
        if len(a)==2:
            v,w=a
            if ((v,i) in used)!=((i,w) in used) or ((w,i) in used)!=((i,v) in used):
                junction.add(i)
    index={n:i for i,n in enumerate(sorted(junction))}
    def packed(n):
        x,y=coords[n]
        return [round((x-80)*1e5),round((y-13)*1e5)]
    rows=[]
    for i,j in sorted(used):
        if i not in junction: continue
        a,b=i,j
        length=seconds=0
        shape=[]
        while True:
            x,y=coords[a]
            u,v=coords[b]
            length+=math.hypot((x-u)*108450,(y-v)*111195)
            seconds+=edges[a,b]
            if b in junction: break
            shape.extend(packed(b))
            a,b=b,next(iter(neighbours[b]-{a}))
        rows.append([index[i],index[b],max(1,round(length)),max(1,round(seconds)),*shape])
    data=dict(mode=mode,release='2026-12-28',credit='© OpenStreetMap contributors',license='ODbL-1.0',
              anchors={k:[index[n],d] for k,(n,d) in anchors.items()},nodes=[packed(i) for i in index],edges=rows)
    target=root/(mode+'.bin')
    target.write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
    print(mode,len(rows),target.stat().st_size,flush=True)
    return dict(anchors=len(anchors),edges=len(rows),sha256=hashlib.sha256(target.read_bytes()).hexdigest())

if __name__=='__main__':
    networks={mode:build(mode) for mode in (sys.argv[2:] or ['cycle','walk','drive'])}
    (root/'graphs.json').write_text(json.dumps(networks,indent=2)+'\n')
