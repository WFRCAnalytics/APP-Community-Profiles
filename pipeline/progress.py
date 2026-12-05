"""Wasatch Choice progress measures by area, from WFRC's published progress-measure layer (ArcGIS item a7274c, layer 0).

Reads raw/wfrc/progress.json (downloaded by `profiles wfrc`) and writes data/wfrc/progress.parquet with one row per area, measure and
year: geo_id, geo_type, measure, year, value. Only the layer's own modelled and published fields are kept; its copies of Census
figures (median income, poverty, bachelor's degrees, commute mode, travel time, median age) are left out, since the app shows those
from the ACS tables directly.

Areas are matched by name:
- City rows to Census places of the same name ("Mill Creek" is Millcreek; "Kearns" is Kearns metro township). City rows with no
  population are skipped, and so are WFRC's unincorporated model areas, which are not Census places.
- County rows to counties, except Box Elder: WFRC's model covers only the south of that county, so its row is not the county.
- Small Area rows to the matching workshop areas ("Davis County - Northern" is Northern Davis Co.); Utah County's have no match.
- "Wasatch Front Regional Council Region" to the WFRC MPO planning area: it is the sum of the modelled parts of Box Elder, Davis,
  Salt Lake and Weber counties, not the whole AOG (which also takes in Tooele and Morgan counties).

Measures (shares are 0-1):
- pop, hh: projected residents and households, 2019-2050 (pop_proj_*, hh_proj_*).
- jobs_auto, jobs_transit: jobs reachable within a typical commute by car or transit, weighted by distance
  (weighted_ato_job{auto,transit}_{CY,FY1,FY2,FY3}: 2023 and the RTP phase years 2032, 2042, 2050).
- walk_transit, walk_parks, walk_trails: share of households within a 20-minute walk of frequent transit, a 10-minute walk of a park,
  a 10-minute walk of a trail (hh_20min_walk_transit_*, hh_10min_walk_parks_*, hh_10min_walk_trail_* over hh_proj_*).
- pop_centers: share of residents living in Wasatch Choice centers (pop_within_centers_* over pop_proj_*).
- hhjob_centers: share of households and jobs in Wasatch Choice centers (hhjob_wcc_pct_*).
- ht_share: housing plus transportation cost as a share of income, 2019-2024 (HPLUST_*).
- h_cost, t_cost: monthly housing and transportation cost, dollars, 2019-2024 (HCOST_*, TCOST_*).
"""
from __future__ import annotations

import json

import pandas as pd

from .db import connect, write_parquet
from .paths import DATA, META, RAW
from .util import update_manifest

SOURCE = RAW / "wfrc" / "progress.json"
OUT = DATA / "wfrc" / "progress.parquet"
YEARS = range(2019, 2051)
ATO = {"CY": 2023, "FY1": 2032, "FY2": 2042, "FY3": 2050}
COUNTIES = {"Davis": "49011", "Salt Lake": "49035", "Utah": "49049", "Weber": "49057"}
SMALL = {"Box Elder County - Southern": "fws-box-elder", "Davis County - Northern": "fws-northern-davis",
         "Davis County - Southern": "fws-southern-davis", "Salt Lake County - Northern": "fws-northern-salt-lake",
         "Salt Lake County - Southeast": "fws-southeast-salt-lake", "Salt Lake County - Southwest": "fws-southwest-salt-lake",
         "Weber County - Northern": "fws-northern-weber", "Weber County - Southern": "fws-southern-weber"}
REGION = {"Wasatch Front Regional Council Region": "mpo-wfrc"}
ALIAS = {"mill creek": "millcreek"}


def _norm(name: str) -> str:
    s = name.lower().removesuffix(" metro township").replace("-", " ").strip()
    return ALIAS.get(s, s)


def _rows(a: dict) -> list[tuple[str, int, float]]:
    out: list[tuple[str, int, float]] = []
    num = lambda k: a.get(k) if isinstance(a.get(k), (int, float)) else None
    for y in YEARS:
        pop, hh = num(f"pop_proj_{y}"), num(f"hh_proj_{y}")
        if pop: out.append(("pop", y, pop))
        if hh: out.append(("hh", y, hh))
        for m, f in (("walk_transit", "hh_20min_walk_transit"), ("walk_parks", "hh_10min_walk_parks"), ("walk_trails", "hh_10min_walk_trail")):
            v = num(f"{f}_{y}")
            if v is not None and hh: out.append((m, y, v / hh))
        v = num(f"pop_within_centers_{y}")
        if v is not None and pop: out.append(("pop_centers", y, v / pop))
        v = num(f"hhjob_wcc_pct_{y}")
        if v is not None: out.append(("hhjob_centers", y, v))
        for m, f in (("ht_share", "HPLUST"), ("h_cost", "HCOST"), ("t_cost", "TCOST")):
            v = num(f"{f}_{y}")
            if v: out.append((m, y, v))
    for code, y in ATO.items():
        for m, f in (("jobs_auto", "weighted_ato_jobauto"), ("jobs_transit", "weighted_ato_jobtransit")):
            v = num(f"{f}_{code}")
            if v: out.append((m, y, v))
    return out


def run(refresh: bool = False) -> None:
    if refresh or not SOURCE.exists():
        from . import wfrc
        wfrc.run(refresh)
    feats = [f["attributes"] for f in json.loads(SOURCE.read_text(encoding="utf-8"))["features"]]
    con = connect()
    geos = con.execute(f"SELECT geo_id, geo_type, geo_name FROM read_parquet('{(META / 'geographies.parquet').as_posix()}')").fetchall()
    places: dict[str, list[str]] = {}
    for gid, gtype, name in geos:
        if gtype == "place":
            places.setdefault(_norm(name), []).append(gid)
    gtype_of = {gid: gtype for gid, gtype, _ in geos}

    records, unmatched = [], []
    for a in feats:
        kind, name = a["GeoType"], a["GeoName"]
        if kind == "City":
            if not a.get("pop_proj_2023"):
                continue
            ids = places.get(_norm(name), [])
            gid = ids[0] if len(ids) == 1 else None
        elif kind == "County":
            gid = COUNTIES.get(name)
        elif kind == "Small Area":
            gid = SMALL.get(name)
        else:
            gid = REGION.get(name)
        if not gid:
            unmatched.append(f"{kind}: {name}")
            continue
        records += [(gid, gtype_of[gid], m, y, v) for m, y, v in _rows(a)]

    df = pd.DataFrame(records, columns=["geo_id", "geo_type", "measure", "year", "value"])
    assert not df.duplicated(["geo_id", "measure", "year"]).any(), "an area was matched twice"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    con.register("progress_df", df)
    write_parquet(con, "SELECT geo_id, geo_type, measure, year::SMALLINT AS year, value::DOUBLE AS value FROM progress_df", OUT, "geo_id, measure, year")
    update_manifest("wfrc_progress", {"source": "WFRC progress measures, ArcGIS item a7274c layer 0", "areas": int(df["geo_id"].nunique()),
                                      "rows": len(df), "unmatched": sorted(unmatched)})
    print(f"  progress: {df['geo_id'].nunique()} areas, {len(df)} rows; unmatched: {len(unmatched)}")
