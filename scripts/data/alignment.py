"""Align the local Overture and OpenStreetMap vector data to the 1914 print."""
from pathlib import Path
import hashlib
import gzip
import json
import numpy as np
import pyarrow.parquet as pq
import shapely

# Locations read manually on the full 1432 × 2380 print, origin at upper left.
controls = {
    "station-egmore": [680, 898], "museum": [570, 1039], "highcourt": [1175, 720],
    "mary": [1150, 891], "port": [1282, 395], "senate": [1074, 1169],
    "presidency": [1045, 1296], "kapali": [802, 1790], "santhome": [964, 1791],
}
catalog = json.loads(Path("src/catalog/places.json").read_text())["places"]
places = {p["id"]:p["coordinates"] for p in catalog}
records = json.loads(Path("data/comparison-roads.json").read_text())
source = Path(".cache/roads.parquet")
assert hashlib.sha256(source.read_bytes()).hexdigest() == records["inputHash"]
sheet_hash = json.loads(Path("data/historical-map.json").read_text())["downloadHash"]
assert sheet_hash == "bb2a9b769243ec58b468c1040981d9810cce800a3d915d1e4680023e9915ebc7"

def plane(xy):
    return np.c_[(xy - [80.26, 13.08]) * [108450, -111195], np.ones(len(xy))]

seen = plane(np.asarray([places[k] for k in controls]))
targets = np.asarray(list(controls.values()))
fit = np.linalg.lstsq(seen, targets, rcond=None)[0]
errors = np.linalg.norm((seen @ fit - targets) @ np.linalg.inv(fit[:2]), axis=1)
assert errors.max() < 190
layers = {k: [] for k in ["sea", "rivers", "local", "main", "rail"]}
clip = shapely.box(0, 0, 1432, 2380)

def add(layer, line):
    projected = plane(np.asarray(line)[:, :2]) @ fit
    shape = shapely.Polygon(projected) if layer == "sea" else shapely.LineString(projected)
    if not clip.intersects(shape):
        return
    trimmed = shapely.intersection(shape, clip).simplify(0.65)
    for part in shapely.get_parts(trimmed):
        points = np.rint(shapely.get_coordinates(part)).astype(int)
        if len(points) < 2:
            continue
        layers[layer].append("M"+"L".join(f"{x} {y}" for x,y in points))

outline = json.loads(Path("src/map/city-outline.json").read_text())
for feature in outline["features"]:
    kind = feature["properties"]["kind"]
    if kind in ("sea", "rivers"):
        for line in feature["geometry"]["coordinates"]:
            add(kind, line)

for batch in pq.ParquetFile(source).iter_batches(batch_size=12000, columns=["subtype","class","geometry","road_flags"]):
    shapes = shapely.from_wkb(batch.column("geometry").to_numpy(zero_copy_only=False))
    bounds = shapely.bounds(shapes)
    for i in np.flatnonzero((bounds[:,0]<80.31)&(bounds[:,2]>80.22)&(bounds[:,1]<13.13)&(bounds[:,3]>12.99)):
        kind = batch.column("class")[i].as_py()
        if batch.column("subtype")[i].as_py()=="rail":
            layer = "rail"
        elif kind in ("primary","secondary","trunk","motorway"):
            layer = "main"
        elif kind in ("residential","tertiary","unclassified","living_street","pedestrian"):
            layer = "local"
        else:
            continue
        if any(v in {"is_abandoned","is_proposed","is_under_construction","is_closed"}
               for group in batch.column("road_flags")[i].as_py() or [] for v in group["values"]):
            continue
        add(layer, shapes[i].coords)

data = {key: "".join(rows) for key,rows in layers.items()}
data["labels"] = {k:np.rint(plane(np.asarray([places[k]])) @ fit)[0].astype(int).tolist()
                  for k in [*controls,"fort","central","partha","spencer","light","ripon","luz","marina","armenian"]}
data["license"] = records["license"]
data["credit"] = records["credit"]
packed = gzip.compress(json.dumps(data, separators=(",",":")).encode(), mtime=0)
Path(".cache/madras.bin").write_bytes(packed)
report = dict(controls=controls, matrix=fit.tolist(), errorMetres=dict(zip(controls,errors.round().astype(int).tolist())),
              source=records["source"], release=records["release"], credit=records["credit"],
              license=records["license"], processed="2026-12-12", units="1914 scan pixels",
              features={k:len(v) for k,v in layers.items()}, sha256=hashlib.sha256(packed).hexdigest())
Path(".cache/alignment.json").write_text(json.dumps(report,indent=2)+"\n")
print(report, len(packed))
