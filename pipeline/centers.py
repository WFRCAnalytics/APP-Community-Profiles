"""Wasatch Choice centers and districts for the map, from WFRC's WCV_Centers_and_Regional_Land_Uses layer (layer 0).

Reads raw/wfrc/centers.geojson (downloaded by `profiles wfrc`, already simplified to about 20 m) and writes
data/wfrc/centers.geojson with each shape's name (CenterName), type (CenterType) and city (City), coordinates rounded to five
decimals (about a metre). The map colours them by type in the layer's own renderer colours (see web/src/lib/centers.ts).
"""
from __future__ import annotations

import json

from .paths import DATA, RAW
from .util import update_manifest

SOURCE = RAW / "wfrc" / "centers.geojson"
OUT = DATA / "wfrc" / "centers.geojson"


def _round(c):
    return [round(c[0], 5), round(c[1], 5)] if isinstance(c[0], (int, float)) else [_round(x) for x in c]


def run(refresh: bool = False) -> None:
    if refresh or not SOURCE.exists():
        from . import wfrc
        wfrc.run(refresh)
    feats = []
    for f in json.loads(SOURCE.read_text(encoding="utf-8"))["features"]:
        p, g = f["properties"], f.get("geometry")
        if not g or not p.get("CenterType"):
            continue
        feats.append({"type": "Feature", "properties": {"name": p.get("CenterName") or "", "type": p["CenterType"], "city": p.get("City") or ""},
                      "geometry": {"type": g["type"], "coordinates": _round(g["coordinates"])}})
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"type": "FeatureCollection", "features": feats}, separators=(",", ":")), encoding="utf-8")
    types: dict[str, int] = {}
    for f in feats:
        types[f["properties"]["type"]] = types.get(f["properties"]["type"], 0) + 1
    update_manifest("wfrc_centers", {"source": "WFRC WCV_Centers_and_Regional_Land_Uses, layer 0", "features": len(feats), "types": types})
    print(f"  centers: {len(feats)} shapes, {OUT.stat().st_size // 1024} KB")
