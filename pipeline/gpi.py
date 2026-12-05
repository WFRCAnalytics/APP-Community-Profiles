"""Kem C. Gardner Policy Institute (GPI) population estimates and projections, from the Excel workbooks GPI publishes.

GPI's site turns away automated downloads, so the workbooks are downloaded by hand into data/source/gpi/ (config: gpi). Each one is
checked against the md5 recorded with its source address before it is read; a missing file is fetched from that address if the
host allows it, otherwise the run stops and names the file to download.

Writes
  data/gpi/estimates.parquet    geo_id, geo_type (state, county, place), year, estimate: Utah Population Committee July 1
                                estimates, 2020 on. Cities in two counties are summed; a county is the sum of its cities and its
                                unincorporated area, and the state the sum of the counties, as the committee controls them.
  data/gpi/projections.parquet  geo_id, geo_type (state, county), year, scenario, measure, value: the 2025-2065 projections
                                (scenario "baseline": population, births, deaths, natural change, net migration, six age groups,
                                households, jobs) and the 2030-2065 scenarios ("low", "high": population, households, jobs).
                                WFRC areas made of whole counties (the AOG, Morgan RPO) are added up from their counties.
pep.py reads estimates.parquet and prefers it to the Census Bureau's estimates for the years it covers.
"""
from __future__ import annotations

import hashlib
import re

import pandas as pd
import requests

from .db import connect, write_parquet
from .paths import DATA, META, ROOT
from .util import load_config, update_manifest

OUT = DATA / "gpi"
DETAIL = {
    "Population": "pop", "Births": "births", "Deaths": "deaths", "Natural Change": "natural_change", "Net Migration": "net_migration",
    "Population Ages 0-4": "age_0_4", "Population Ages 5-17": "age_5_17", "Population Ages 18-24": "age_18_24",
    "Population Ages 25-64": "age_25_64", "Population Ages 65-84": "age_65_84", "Population Ages 85+": "age_85_plus", "Households": "hh",
}


def workbook(cfg: dict, key: str, refresh: bool = False) -> pd.ExcelFile:
    """The workbook for one entry, checked against its recorded checksum."""
    f = cfg["files"][key]
    path = ROOT / cfg["dir"] / f["file"]
    if not path.exists() or refresh:
        r = requests.get(f["url"], timeout=300)
        if r.status_code != 200:
            raise SystemExit(f"gpi: download {f['url']} by hand into {path.parent} (the host answered {r.status_code})")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(r.content)
    md5 = hashlib.md5(path.read_bytes()).hexdigest()
    if md5 != f["md5"]:
        raise SystemExit(f"gpi: {path.name} has md5 {md5}, not the {f['md5']} recorded for {f['url']}. If GPI has published a new "
                         "version, record its address, checksum and date in config/config.yml.")
    return pd.ExcelFile(path)


def header_row(xl: pd.ExcelFile, sheet: str, first: str) -> int:
    """The row holding the column names: the first whose first cell is `first` (the sheets open with a few lines of notes)."""
    top = xl.parse(sheet, header=None, nrows=15)
    for i, v in enumerate(top.iloc[:, 0]):
        if str(v).strip() == first:
            return i
    raise ValueError(f"{sheet}: no row starting with {first!r}")


# GPI names that differ from the Census place names in the registry.
ALIASES = {"Heber City": "Heber"}


def geographies() -> tuple[dict[str, str], dict[str, str], str]:
    g = pd.read_parquet(META / "geographies.parquet")
    names = g.loc[g.geo_type == "place", "geo_name"]
    place = dict(zip(names, g.loc[g.geo_type == "place", "geo_id"]))
    # Metro townships are named "Kearns metro township" by the Census and "Kearns" by GPI.
    place |= {n.removesuffix(" metro township"): i for n, i in place.items() if n.endswith(" metro township")}
    place |= {gpi: place[census] for gpi, census in ALIASES.items() if census in place}
    county = dict(zip(g.loc[g.geo_type == "county", "geo_name"], g.loc[g.geo_type == "county", "geo_id"]))
    state = g.loc[g.geo_type == "state", "geo_id"].iloc[0]
    return place, county, state


def estimates(xl: pd.ExcelFile, place_ids: dict, county_ids: dict, state_id: str) -> tuple[pd.DataFrame, list[str]]:
    sheet = xl.sheet_names[0]
    df = xl.parse(sheet, header=header_row(xl, sheet, "County")).dropna(subset=["County", "Place"])
    years = {c: int(re.search(r"(\d{4})", str(c)).group(1)) for c in df.columns if str(c).startswith("July 1")}
    long = df.melt(["County", "Place"], list(years), var_name="col", value_name="estimate")
    long["year"] = long["col"].map(years)
    long["estimate"] = pd.to_numeric(long["estimate"])
    unincorporated = long["Place"].str.startswith("Unincorporated")
    unmatched = sorted(set(long.loc[~unincorporated & ~long["Place"].isin(place_ids), "Place"]))
    places = (long[~unincorporated & long["Place"].isin(place_ids)].assign(geo_id=lambda d: d["Place"].map(place_ids))
              .groupby(["geo_id", "year"], as_index=False)["estimate"].sum().assign(geo_type="place"))
    counties = (long.assign(geo_id=long["County"].map(county_ids)).dropna(subset=["geo_id"])
                .groupby(["geo_id", "year"], as_index=False)["estimate"].sum().assign(geo_type="county"))
    state = counties.groupby("year", as_index=False)["estimate"].sum().assign(geo_id=state_id, geo_type="state")
    out = pd.concat([state, counties, places], ignore_index=True)
    return out[["geo_id", "geo_type", "year", "estimate"]], unmatched


def geo_of(name: str, county_ids: dict, state_id: str) -> tuple[str | None, str | None]:
    n = str(name).strip().lower()
    if n in ("state of utah", "utah state", "utah", "state"):
        return state_id, "state"
    lower = {k.lower(): v for k, v in county_ids.items()}
    return (lower[n], "county") if n in lower else (None, None)


def projections(detail_xl: pd.ExcelFile, scen_xl: pd.ExcelFile, county_ids: dict, state_id: str) -> pd.DataFrame:
    frames = []
    d = detail_xl.parse("Demographic Detail", header=header_row(detail_xl, "Demographic Detail", "Geography"))
    d = d.melt(["Geography", "Year"], [c for c in d.columns if c in DETAIL], var_name="col", value_name="value")
    frames.append(d.assign(measure=d["col"].map(DETAIL), scenario="baseline"))
    j = detail_xl.parse("Total Employment by County", header=header_row(detail_xl, "Total Employment by County", "Geography"))
    frames.append(j.rename(columns={"Total Jobs": "value"}).assign(measure="jobs", scenario="baseline"))
    # The scenarios workbook's Baseline sheet repeats the projection above (checked: same values), so only Low and High are added.
    for sheet, scenario in (("Low", "low"), ("High", "high")):
        s = scen_xl.parse(sheet, header=header_row(scen_xl, sheet, "Geography"))
        s = s.melt(["Geography", "Year"], ["Population", "Households", "Employment"], var_name="col", value_name="value")
        frames.append(s.assign(measure=s["col"].map({"Population": "pop", "Households": "hh", "Employment": "jobs"}), scenario=scenario))
    out = pd.concat(frames, ignore_index=True).dropna(subset=["Geography", "Year", "value"])
    geo = out["Geography"].map(lambda n: geo_of(n, county_ids, state_id))
    out["geo_id"], out["geo_type"] = geo.str[0], geo.str[1]
    missing = sorted(set(out.loc[out["geo_id"].isna(), "Geography"].astype(str)))
    if missing:
        print(f"gpi projections: geographies not matched, left out: {missing}")
    out = out.dropna(subset=["geo_id"])
    out["year"] = out["Year"].astype(int)
    out["value"] = pd.to_numeric(out["value"])
    out = out[["geo_id", "geo_type", "year", "scenario", "measure", "value"]]
    # WFRC areas made of whole counties (the AOG, Morgan RPO) are the sums of their counties.
    areas = META / "area_counties.parquet"
    if areas.exists():
        a = pd.read_parquet(areas).rename(columns={"geo_id": "area", "county": "geo_id"})
        sums = (out[out.geo_type == "county"].merge(a, on="geo_id").groupby(["area", "year", "scenario", "measure"], as_index=False)["value"].sum()
                .rename(columns={"area": "geo_id"}))
        sums["geo_type"] = sums["geo_id"].str.split("-").str[0]
        out = pd.concat([out, sums[out.columns]], ignore_index=True)
    return out


def run(refresh: bool = False) -> None:
    cfg = load_config()["gpi"]
    place_ids, county_ids, state_id = geographies()
    est, unmatched = estimates(workbook(cfg, "estimates", refresh), place_ids, county_ids, state_id)
    proj = projections(workbook(cfg, "projections", refresh), workbook(cfg, "scenarios", refresh), county_ids, state_id)
    con = connect()
    con.register("est_df", est)
    con.register("proj_df", proj)
    write_parquet(con, "SELECT * FROM est_df", OUT / "estimates.parquet", "geo_type, geo_id, year")
    write_parquet(con, "SELECT * FROM proj_df", OUT / "projections.parquet", "scenario, measure, geo_id, year")
    if unmatched:
        print(f"gpi estimates: places with no matching Census place, counted only in their county: {unmatched}")
    update_manifest("gpi", {
        "files": {k: {x: str(f[x]) for x in ("url", "file", "md5", "published", "title")} for k, f in cfg["files"].items()},
        "estimates": {"rows": len(est), "years": [int(est.year.min()), int(est.year.max())], "places": int((est.geo_type == "place").sum() // est.year.nunique()),
                      "places_unmatched": unmatched},
        "projections": {"rows": len(proj), "years": [int(proj.year.min()), int(proj.year.max())], "scenarios": sorted(proj.scenario.unique())},
    })
    print(f"gpi: {len(est)} estimate rows, {len(proj)} projection rows")
