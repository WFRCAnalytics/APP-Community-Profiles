"""WFRC Housing Unit Inventory: every residential parcel with its housing type, unit count and year built.

Source: WFRC's hui_for_web2_gdb feature service, layer 1 (one point per parcel; layer 0 holds the same parcels as polygons).
The published file geodatabase is 120 MB, so the pipeline keeps its own copy of the point layer instead, with only the fields
the app uses: data/source/wfrc/hui_points.parquet (about 700,000 rows, kept in git as the offline copy, not published with the app)
and data/source/wfrc/hui_points.source.json, which records the exact query, when it was run, and the layer's last edit date, so the copy can
be fetched again the same way (`profiles hui --refresh`).

Each parcel is placed in every app area whose boundary contains its point (data/web/*.geojson: state, counties, places, WFRC
areas, tracts) and the units are summed by housing subtype and decade built:
  data/wfrc/housing_units.parquet  geo_id, geo_type, subtype, decade, units, parcels
The inventory covers the Wasatch Front and some neighboring counties, each at its own vintage (most 2024); the manifest lists
the counties and vintages. Areas outside it have no rows, and the app falls back to the Census for them.
"""
from __future__ import annotations

import datetime
import json
import time

import numpy as np
import pandas as pd
import requests
import shapely

from .db import connect, write_parquet
from .paths import DATA
from .util import update_manifest

SERVICE = "https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/hui_for_web2_gdb/FeatureServer"
LAYER = 1
ITEM = "a518a7248bc64ad1a231ef82fcb1e0d9"  # the feature service on ArcGIS Online
FIELDS = ["OBJECTID", "TYPE", "SUBTYPE", "UNIT_COUNT", "APX_BLT_YR", "VINTAGE", "CITY", "COUNTY"]
RAW_FILE = DATA / "source" / "wfrc" / "hui_points.parquet"
SOURCE_FILE = DATA / "source" / "wfrc" / "hui_points.source.json"
AREAS = ["state", "county", "place", "aog", "mpo", "rpo", "fws", "tdm", "tract"]


def _get(url: str, params: dict) -> dict:
    last = ""
    for attempt in range(5):
        try:
            r = requests.get(url, params=params, timeout=300)
            if r.status_code == 200 and "error" not in (d := r.json()):
                return d
            last = r.text[:200]
        except requests.RequestException as e:
            last = str(e)
        time.sleep(3 * (attempt + 1))
    raise RuntimeError(f"{url}: {last}")


def download(refresh: bool = False) -> pd.DataFrame:
    if RAW_FILE.exists() and not refresh:
        return pd.read_parquet(RAW_FILE)
    url = f"{SERVICE}/{LAYER}/query"
    layer = _get(f"{SERVICE}/{LAYER}", {"f": "json"})
    params = {"where": "1=1", "outFields": ",".join(FIELDS), "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 6,
              "orderByFields": "OBJECTID", "f": "json"}
    rows, offset = [], 0
    while True:
        d = _get(url, {**params, "resultOffset": offset, "resultRecordCount": 2000})
        feats = d.get("features", [])
        rows += [{**f["attributes"], "x": f["geometry"]["x"], "y": f["geometry"]["y"]} for f in feats if f.get("geometry")]
        offset += len(feats)
        if not feats or not d.get("exceededTransferLimit"):
            break
        if offset % 50000 < 2000:
            print(f"hui: {offset:,} parcels")
    df = pd.DataFrame(rows)
    RAW_FILE.parent.mkdir(parents=True, exist_ok=True)
    df.to_parquet(RAW_FILE, index=False)
    edited = layer.get("editingInfo", {}).get("lastEditDate")
    SOURCE_FILE.write_text(json.dumps({
        "title": "WFRC Housing Unit Inventory (hui_for_web2_gdb), parcel points",
        "item": f"https://www.arcgis.com/home/item.html?id={ITEM}",
        "query": url, "params": params, "paged_by": 2000,
        "retrieved": datetime.date.today().isoformat(),
        "layer_last_edit": datetime.datetime.fromtimestamp(edited / 1000, datetime.UTC).date().isoformat() if edited else None,
        "rows": len(df),
    }, indent=2) + "\n", encoding="utf-8")
    return df


def decade(year: pd.Series) -> pd.Series:
    y = pd.to_numeric(year, errors="coerce")
    out = (y // 10 * 10).astype("Int64").astype(str)
    out = out.where(y >= 1900, "before 1900").where(y.notna() & (y > 0), "unknown")
    return out


def assign(df: pd.DataFrame) -> pd.DataFrame:
    """One row per (parcel, area containing it), for every area type."""
    pts = shapely.points(df["x"].to_numpy(), df["y"].to_numpy())
    out = []
    for geo_type in AREAS:
        path = DATA / "web" / f"{geo_type}.geojson"
        if not path.exists():
            continue
        feats = json.loads(path.read_text(encoding="utf-8"))["features"]
        polys = shapely.from_geojson([json.dumps(f["geometry"]) for f in feats])
        ids = np.array([f["properties"]["id"] for f in feats])
        tree = shapely.STRtree(polys)
        p_idx, a_idx = tree.query(pts, predicate="within")
        out.append(pd.DataFrame({"row": p_idx, "geo_id": ids[a_idx], "geo_type": geo_type}))
    return pd.concat(out, ignore_index=True)


def run(refresh: bool = False) -> None:
    df = download(refresh)
    df["decade"] = decade(df["APX_BLT_YR"])
    df["units"] = pd.to_numeric(df["UNIT_COUNT"], errors="coerce").fillna(0)
    hits = assign(df)
    long = hits.join(df[["SUBTYPE", "decade", "units"]], on="row")
    agg = (long.groupby(["geo_id", "geo_type", "SUBTYPE", "decade"], as_index=False)
           .agg(units=("units", "sum"), parcels=("row", "size")).rename(columns={"SUBTYPE": "subtype"}))
    con = connect()
    con.register("hui_df", agg)
    write_parquet(con, "SELECT * FROM hui_df", DATA / "wfrc" / "housing_units.parquet", "geo_type, geo_id, subtype, decade")
    source = json.loads(SOURCE_FILE.read_text(encoding="utf-8")) if SOURCE_FILE.exists() else {}
    cov = df.groupby("COUNTY").agg(units=("units", "sum"), vintage=("VINTAGE", "max"))
    update_manifest("hui", {
        "source": {k: source.get(k) for k in ("title", "item", "query", "retrieved", "layer_last_edit")},
        "parcels": len(df), "units": int(df["units"].sum()),
        "counties": {c: {"units": int(r.units), "vintage": None if pd.isna(r.vintage) else int(r.vintage)} for c, r in cov.iterrows()},
        "rows": len(agg),
    })
    print(f"hui: {len(df):,} parcels, {int(df['units'].sum()):,} units, {len(agg):,} rows")
