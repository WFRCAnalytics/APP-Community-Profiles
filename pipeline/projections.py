"""WFRC travel-model projections of residents, households and jobs, 2019-2050, by area.

Reads the three traffic-analysis-zone layers `profiles wfrc` downloads into raw/wfrc/ (WFRC ArcGIS Online, 2023 Regional Transportation
Plan; 9,815 zones statewide):
- Population_Projections_TAZ_RTP_2023 (SECategory HHPOP: residents of households, not counting group quarters),
- Household_Projections_TAZ_RTP_2023 (TOTHH: households),
- All_Jobs_Projections_TAZ_RTP_2023 (ALLEMP: all jobs),
each with one value per year, YEAR2019 to YEAR2050. Features with a RELEASE (9.0.0) come from the travel demand model; the rest are zones
outside the model, which the layers carry without a release. (WFRC's city-area layers are these same zones summed by their CityArea:
all 316 areas agree to the decimal, so they are not read.)

Writes data/wfrc/projections.parquet: geo_id, geo_type, measure (pop, hh, jobs), year, value.

Areas:
- A Census place takes the city area with its name (the zones with that CityArea) that overlaps it ("Mill Creek" is Millcreek; "Kearns" is
  Kearns metro township). City areas follow WFRC's model geography, so they can take in land just outside the city limits. A place with
  no city area of its name takes the zones whose representative point lies in it, when at least MIN_ZONES do (a zone that straddles the
  city limits is counted whole by the side its point is on).
- Counties, the WFRC AOG and MPO, the Travel Demand Model Boundary, workshop areas and the state are the sums of the zones whose
  representative point lies inside them (the county-wide "Balance of ..." city areas are included).
- Residents and households of the areas WFRC's progress-measure layer covers (the MPO, its counties and cities) are taken from that
  layer (data/wfrc/progress.parquet), which publishes the same model's figures already summed by WFRC.
"""
from __future__ import annotations

import json

import numpy as np
import pandas as pd
import shapely
from shapely import wkb
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely.validation import make_valid

from .db import connect, write_parquet
from .paths import DATA, META, RAW
from .util import update_manifest

LAYERS = {"pop": "taz_population.geojson", "hh": "taz_households.geojson", "jobs": "taz_jobs.geojson"}
MIN_ZONES = 3  # zones a place needs to take figures from the zones in it, when no city area is named for it
BOUNDARIES = DATA / "boundaries"
OUT = DATA / "wfrc" / "projections.parquet"
PROGRESS = DATA / "wfrc" / "progress.parquet"
WEB = DATA / "web"
YEARS = range(2019, 2051)
ALIAS = {"mill creek": "millcreek"}


def _norm(name: str) -> str:
    s = name.lower().removesuffix(" metro township").replace("-", " ").strip()
    return ALIAS.get(s, s)


def _shapes(kind: str) -> dict:
    return {f["properties"]["id"]: make_valid(shape(f["geometry"]))
            for f in json.loads((WEB / f"{kind}.geojson").read_text(encoding="utf-8"))["features"] if f.get("geometry")}


def run(refresh: bool = False) -> None:
    if refresh or not all((RAW / "wfrc" / f).exists() for f in LAYERS.values()):
        from . import wfrc
        wfrc.run(refresh)
    con = connect()
    geos = con.execute(f"SELECT geo_id, geo_type, geo_name FROM read_parquet('{(META / 'geographies.parquet').as_posix()}')").fetchall()
    gtype_of = {gid: gtype for gid, gtype, _ in geos}
    by_name: dict[str, list[str]] = {}
    for gid, gtype, name in geos:
        if gtype == "place":
            by_name.setdefault(_norm(name), []).append(gid)
    places = _shapes("place")
    containers = {**_shapes("county"), **_shapes("aog"), **_shapes("mpo"), **_shapes("state")}
    for t in ("fws", "tdm"):  # from the boundary files, not the simplified map shapes, so zones near an edge land on the right side
        b = con.execute(f"SELECT geo_id, ST_AsWKB(geometry) FROM read_parquet('{(BOUNDARIES / f'{t}.parquet').as_posix()}')").fetchall()
        containers.update({gid: make_valid(wkb.loads(bytes(g))) for gid, g in b})

    # One row per zone: its polygon, city area and the three measures' values by year.
    feats = {m: json.loads((RAW / "wfrc" / f).read_text(encoding="utf-8"))["features"] for m, f in LAYERS.items()}
    zones = {f["properties"]["TAZID"]: f for f in feats["pop"] if f.get("geometry")}
    ids = sorted(zones)
    area = [zones[i]["properties"]["CityArea"] for i in ids]
    geom = [make_valid(shape(zones[i]["geometry"])) for i in ids]
    pts = shapely.get_coordinates([g.representative_point() for g in geom])
    ycols = [f"YEAR{y}" for y in YEARS]
    vals: dict[str, np.ndarray] = {}
    for m, fs in feats.items():
        by_id = {f["properties"]["TAZID"]: f["properties"] for f in fs}
        vals[m] = np.array([[by_id[i].get(c) if by_id.get(i) else None for c in ycols] for i in ids], dtype=float)  # NaN where a year is missing
    assert all(len(feats[m]) == len(feats["pop"]) for m in feats), "the three layers hold different zones"

    def total(mask: np.ndarray, m: str) -> dict[int, float]:
        v = vals[m][mask]
        ok = ~np.isnan(v).all(axis=0)
        return {y: float(np.nansum(v[:, k])) for k, y in enumerate(YEARS) if ok[k]}

    records, unmatched, by_zones = [], set(), []
    for gid, g in containers.items():
        mask = shapely.contains_xy(g, pts[:, 0], pts[:, 1])
        if not mask.any():
            continue
        gtype = gtype_of.get(gid, gid.split("-")[0] if "-" in gid else ("state" if gid == "49" else "county"))
        for m in vals:
            records += [(gid, gtype, m, y, v) for y, v in total(mask, m).items()]
    names = sorted(set(area))
    for name in names:
        if name.lower().startswith("balance of"):
            continue
        key = _norm(name)
        if key not in by_name:  # "Tooele City" is the place Tooele
            key = key.removesuffix(" city").removesuffix(" town")
        mask = np.array([a == name for a in area])
        g = unary_union([geom[k] for k in np.flatnonzero(mask)])
        hits = [gid for gid in by_name.get(key, []) if gid in places and places[gid].intersects(g)]
        if len(hits) == 1:
            for m in vals:
                records += [(hits[0], "place", m, y, v) for y, v in total(mask, m).items()]
        else:
            unmatched.add(name)
    # A place no city area is named for takes the zones whose point lies in it, if there are enough.
    named = {r[0] for r in records if r[1] == "place"}
    for gid, g in places.items():
        if gid in named:
            continue
        mask = shapely.contains_xy(g, pts[:, 0], pts[:, 1])
        if mask.sum() >= MIN_ZONES:
            by_zones.append(gid)
            for m in vals:
                records += [(gid, "place", m, y, v) for y, v in total(mask, m).items()]
    df = pd.DataFrame(records, columns=["geo_id", "geo_type", "measure", "year", "value"])
    # Where WFRC's progress-measure layer publishes an area's residents and households (the region, its counties and cities), its
    # values are used, so the chart agrees with the Wasatch Choice figures; the summed city areas differ from WFRC's region by about
    # 0.2 percent, from city areas that straddle the MPO line.
    if PROGRESS.exists():
        pub = con.execute(f"SELECT geo_id, measure, year, value FROM read_parquet('{PROGRESS.as_posix()}') WHERE measure IN ('pop', 'hh')").df()
        keys = set(zip(pub["geo_id"], pub["measure"]))
        df = df[[(g, m) not in keys for g, m in zip(df["geo_id"], df["measure"])]]
        pub["geo_type"] = pub["geo_id"].map(gtype_of)
        df = pd.concat([df, pub[pub["geo_type"].isin(["place", "county", "aog", "mpo", "state"])][df.columns]], ignore_index=True)
    dup = df[df.duplicated(["geo_id", "measure", "year"], keep=False)]
    assert dup.empty, f"areas matched twice: {sorted(dup['geo_id'].unique())[:10]}"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    con.register("proj_df", df)
    write_parquet(con, "SELECT geo_id, geo_type, measure, year::SMALLINT AS year, value::DOUBLE AS value FROM proj_df", OUT, "geo_id, measure, year")
    update_manifest("wfrc_projections", {"source": "WFRC travel-model zone projections, RTP 2023 (" + ", ".join(LAYERS.values()) + ")",
                                         "areas": int(df["geo_id"].nunique()), "rows": len(df),
                                         "city_areas_without_a_place": sorted(unmatched), "places_from_zones": sorted(by_zones)})
    print(f"  projections: {df['geo_id'].nunique()} areas, {len(df)} rows; city areas without a place: {len(unmatched)}; places from their zones: {len(by_zones)}")
