"""WFRC travel-model projections of residents, households and jobs, 2019-2050, by area.

Reads the three city-area layers `profiles wfrc` downloads into raw/wfrc/ (WFRC ArcGIS Online, 2023 Regional Transportation Plan):
- Population_Projections_City_Area_RTP_2023 (SECategory HHPOP: residents of households, not counting group quarters),
- Household_Projections_City_Area_RTP_2023 (TOTHH: households),
- All_Jobs_Projections_City_Area_RTP_2023 (ALLEMP: all jobs),
each with one value per year, YEAR2019 to YEAR2050. Features with a RELEASE (9.0.0) come from the travel demand model; the rest are the
layer's areas outside the model, which it carries without a release.

Writes data/wfrc/projections.parquet: geo_id, geo_type, measure (pop, hh, jobs), year, value.

Areas:
- A Census place takes the city area with its name that overlaps it ("Mill Creek" is Millcreek; "Kearns" is Kearns metro township).
  City areas follow WFRC's model geography, so they can take in land just outside the city limits.
- Counties, the WFRC AOG and MPO, and the state are the sum of the city areas whose interior point lies inside them. The
  county-wide "Balance of ..." areas are included there.
- Residents and households of the areas WFRC's progress-measure layer covers (the MPO, its counties and cities) are taken from that
  layer (data/wfrc/progress.parquet), which publishes the same model's figures already summed by WFRC.
- Workshop areas and tracts get none: city areas do not nest in them.
"""
from __future__ import annotations

import json

import pandas as pd
from shapely.geometry import shape
from shapely.validation import make_valid

from .db import connect, write_parquet
from .paths import DATA, META, RAW
from .util import update_manifest

LAYERS = {"pop": "tdm_population.geojson", "hh": "tdm_households.geojson", "jobs": "tdm_jobs.geojson"}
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

    sums: dict[tuple[str, str, int], float] = {}
    records, unmatched, unplaced = [], set(), set()
    for measure, fname in LAYERS.items():
        for f in json.loads((RAW / "wfrc" / fname).read_text(encoding="utf-8"))["features"]:
            p = f["properties"]
            series = {y: float(p[f"YEAR{y}"]) for y in YEARS if p.get(f"YEAR{y}") is not None}
            if not f.get("geometry") or not series:
                continue
            g = make_valid(shape(f["geometry"]))
            pt = g.representative_point()
            inside = [gid for gid, cg in containers.items() if cg.contains(pt)]
            if not inside:
                unplaced.add(p["CityArea"])
            for gid in inside:
                for y, v in series.items():
                    sums[(gid, measure, y)] = sums.get((gid, measure, y), 0.0) + v
            name = p["CityArea"]
            if name.lower().startswith("balance of"):
                continue
            key = _norm(name)
            if key not in by_name:  # "Tooele City" is the place Tooele
                key = key.removesuffix(" city").removesuffix(" town")
            hits = [gid for gid in by_name.get(key, []) if gid in places and places[gid].intersects(g)]
            if len(hits) == 1:
                records += [(hits[0], "place", measure, y, v) for y, v in series.items()]
            else:
                unmatched.add(name)
    records += [(gid, gtype_of.get(gid, gid.split("-")[0] if "-" in gid else ("state" if gid == "49" else "county")), m, y, v)
                for (gid, m, y), v in sums.items()]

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
    update_manifest("wfrc_projections", {"source": "WFRC travel-model city-area projections, RTP 2023 (" + ", ".join(LAYERS.values()) + ")",
                                         "areas": int(df["geo_id"].nunique()), "rows": len(df),
                                         "city_areas_without_a_place": sorted(unmatched), "city_areas_outside_utah": sorted(unplaced)})
    print(f"  projections: {df['geo_id'].nunique()} areas, {len(df)} rows; city areas without a place: {len(unmatched)}; outside: {len(unplaced)}")
