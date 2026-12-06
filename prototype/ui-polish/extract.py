# Real data for the UI polish prototype: Layton (selected), Kaysville (compared), Davis County, the WFRC region, and the
# WFRC cities and towns as peers for the position strips. Writes data.json beside this script.
import json
import sys
from pathlib import Path

import duckdb
from shapely.geometry import Point, mapping, shape

R = Path(sys.argv[1]); OUT = Path(__file__).with_name("data.json")
app = json.loads((R / "data/meta/app.json").read_text())
PEER_COUNTIES = app["peers"]["counties"]
SEL, CMP, CTY, REG = "4943660", "4940360", "49011", "aog-wfrc"
con = duckdb.connect()
geo = {r[0]: {"name": r[1], "kind": r[2]} for r in con.sql(f"select geo_id, geo_name, kind from '{R}/data/meta/geographies.parquet'").fetchall()}
counties = {f["properties"]["id"]: shape(f["geometry"]) for f in json.loads((R / "data/web/county.geojson").read_text())["features"]}
peers = []
for gid, lon, lat in con.sql(f"select geo_id, lon, lat from '{R}/data/meta/centroids.parquet' where geo_type='place'").fetchall():
    if gid.startswith("other") or geo.get(gid, {}).get("kind") == "CDP": continue
    if any(counties[c].contains(Point(lon, lat)) for c in PEER_COUNTIES if c in counties): peers.append(gid)
VARS = {"population": ["B01001_001", "B01002_001"], "households": ["B25003_001", "B25003_002", "B25003_003"],
        "housing": ["B25064_001", "B25077_001", "B25002_001", "B25002_002", "B25002_003"] + [f"B25024_{i:03d}" for i in range(1, 12)],
        "income": ["B19013_001", "B19058_001", "B19058_002"] + [f"B19001_{i:03d}" for i in range(1, 18)]}
ids = [SEL, CMP, CTY, REG]
PEER_VARS = {"B01001_001", "B01002_001", "B25003_001", "B19013_001", "B25064_001", "B25077_001", "B25002_001", "B25002_003",
             *[f"B25024_{i:03d}" for i in range(1, 11)], *[f"B19001_{i:03d}" for i in (1, 2, 3, 4, 5, 14, 15, 16, 17)], "B19058_001", "B19058_002"}
rows = {}
for topic, vs in VARS.items():
    for gt in ["place", "county", "aog"]:
        f = R / f"data/acs/{topic}/{gt}.parquet"
        q = f"select geo_id, vintage, variable, estimate, moe, method from '{f}' where variable in ({','.join(repr(v) for v in vs)})"
        for gid, vin, var, est, moe, meth in con.sql(q).fetchall():
            if gid in ids or (gt == "place" and gid in peers and var in PEER_VARS):
                rows.setdefault(gid, {}).setdefault(var, {})[int(vin)] = [est, moe] if gid in ids else est
            if gid in ids and var == "B01001_001": rows[gid].setdefault("_method", {})[int(vin)] = meth
proj = {}
for gid, m, y, v in con.sql(f"select geo_id, measure, year, value from '{R}/data/wfrc/projections.parquet' where geo_id in ({','.join(repr(i) for i in ids)})").fetchall():
    proj.setdefault(gid, {}).setdefault(m, {})[int(y)] = round(v)
prog = {}
for gid, m, y, v in con.sql(f"select geo_id, measure, year, value from '{R}/data/wfrc/progress.parquet' where geo_id in ({','.join(repr(i) for i in ids)})").fetchall():
    prog.setdefault(gid, {}).setdefault(m, {})[int(y)] = v
# A locator: Davis County and its cities, simplified.
places = {f["properties"]["id"]: shape(f["geometry"]) for f in json.loads((R / "data/web/place.geojson").read_text())["features"]}
davis = counties[CTY]
loc = {"county": mapping(davis.simplify(0.003)), "places": []}
for pid, g in places.items():
    if pid in geo and davis.contains(g.representative_point()):
        loc["places"].append({"id": pid, "g": mapping(g.simplify(0.0015))})
# Contour rings: the selected area's boundary buffered outward in steps of 450 m (planar, longitude scaled by cos(latitude)),
# drawn on the area plate like a topographic map.
import math

from shapely import affinity

sel_g = places[SEL]
k = math.cos(math.radians(sel_g.centroid.y))
flat = affinity.scale(sel_g, xfact=k, yfact=1, origin=(0, 0))
rings = []
for i in range(1, 15):
    d = i * 450 / 111320
    r = affinity.scale(flat.buffer(d, 24), xfact=1 / k, yfact=1, origin=(0, 0)).simplify(0.0009)
    rings.append(mapping(r.exterior if r.geom_type == "Polygon" else max(r.geoms, key=lambda g: g.area).exterior))
loc["rings"] = rings
def rnd(o):
    if isinstance(o, float): return round(o, 5)
    if isinstance(o, dict): return {k: rnd(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [rnd(v) for v in o]
    return o
YEARS = list(range(2010, 2025))
def pv(x):
    x = x[0] if isinstance(x, list) else x
    return None if x is None else (round(x, 1) if abs(x) < 100 else round(x))
out = {"ids": {"sel": SEL, "cmp": CMP, "county": CTY, "region": REG},
       "names": {i: geo.get(i, {}).get("name", i) for i in ids + peers + [p["id"] for p in loc["places"]]},
       "peers": peers, "acs": {i: rows.get(i, {}) for i in ids}, "years": YEARS, "peerAcs": {i: {v: [pv(d.get(t)) for t in YEARS] for v, d in rows.get(i, {}).items() if v in PEER_VARS} for i in peers},
       "proj": proj, "prog": prog, "loc": loc}
OUT.write_text(json.dumps(rnd(out), separators=(",", ":")))
print(len(peers), "peers;", OUT.stat().st_size // 1024, "KB;", {i: len(rows.get(i, {})) for i in ids})
