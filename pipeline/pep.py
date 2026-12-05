"""Annual population estimates (Population Estimates Program) for the state, counties and places.

Written to data/pep/{state,county,place}.parquet with columns geo_id, geo_type, year, vintage, estimate,
method, source. The Kem C. Gardner Policy Institute's Utah Population Committee estimates (data/gpi/estimates.parquet, from
gpi.py) are used wherever they give a figure (source = "gpi"); the Census Bureau's fill in the other years and areas
(source = "census"). WFRC areas that are exactly a union of whole counties (the AOG, Morgan RPO) are summed from
the county estimates (method = aggregated); areas that cut through counties get no PEP series, since the
program does not publish estimates below the place level.
"""
from __future__ import annotations

import io

import pandas as pd
import requests

from .db import connect, write_parquet
from .paths import DATA, META, RAW
from .util import load_config, update_manifest


def download(base: str, path: str, refresh: bool = False) -> bytes:
    cache = RAW / "pep" / path.replace("/", "__")
    if cache.exists() and not refresh:
        return cache.read_bytes()
    r = requests.get(f"{base}/{path}", timeout=300)
    r.raise_for_status()
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_bytes(r.content)
    return r.content


def read_csv(raw: bytes) -> pd.DataFrame:
    return pd.read_csv(io.BytesIO(raw), dtype=str, encoding="latin-1")


def melt_estimates(df: pd.DataFrame, geo_ids: pd.Series, geo_type: str, vintage: int, years: list[int]) -> pd.DataFrame:
    cols = {f"POPESTIMATE{y}": y for y in range(years[0], years[1] + 1)}
    out = df.assign(geo_id=geo_ids)[["geo_id", *cols]].melt("geo_id", var_name="col", value_name="estimate")
    out["year"] = out["col"].map(cols)
    out["estimate"] = pd.to_numeric(out["estimate"])
    out["geo_type"], out["vintage"], out["method"], out["source"] = geo_type, vintage, "direct", "census"
    return out[["geo_id", "geo_type", "year", "vintage", "estimate", "method", "source"]]


def prefer_gpi(census: pd.DataFrame) -> pd.DataFrame:
    """GPI's estimate for every area and year it covers, the Census Bureau's for the rest."""
    path = DATA / "gpi" / "estimates.parquet"
    if not path.exists():
        return census
    gpi = pd.read_parquet(path).assign(vintage=lambda d: int(d["year"].max()), method="direct", source="gpi")
    key = ["geo_id", "year"]
    kept = census.merge(gpi[key], on=key, how="left", indicator=True)
    kept = kept[kept["_merge"] == "left_only"].drop(columns="_merge")
    return pd.concat([kept, gpi[census.columns]], ignore_index=True)


def parse(cfg: dict, state: str, refresh: bool = False) -> pd.DataFrame:
    frames = []
    for f in cfg["files"]:
        counties = read_csv(download(cfg["base"], f["counties"], refresh))
        counties = counties[counties["STATE"] == state]
        st = counties[counties["COUNTY"] == "000"]
        frames.append(melt_estimates(st, st["STATE"], "state", f["vintage"], f["years"]))
        co = counties[counties["COUNTY"] != "000"]
        frames.append(melt_estimates(co, co["STATE"] + co["COUNTY"], "county", f["vintage"], f["years"]))
        places = read_csv(download(cfg["base"], f["places"], refresh))
        places = places[(places["STATE"] == state) & (places["SUMLEV"] == "162")]  # incorporated places
        frames.append(melt_estimates(places, places["STATE"] + places["PLACE"], "place", f["vintage"], f["years"]))
    return pd.concat(frames, ignore_index=True)


def run(refresh: bool = False) -> None:
    cfg = load_config()
    long = prefer_gpi(parse(cfg["pep"], cfg["state"]["fips"], refresh))
    con = connect()
    con.register("pep_df", long)
    manifest = {}
    for geo_type in ("state", "county", "place"):
        dest = DATA / "pep" / f"{geo_type}.parquet"
        write_parquet(con, f"SELECT * FROM pep_df WHERE geo_type = '{geo_type}'", dest, "year, geo_id")
        manifest[geo_type] = int((long["geo_type"] == geo_type).sum())
        manifest[f"{geo_type}_gpi"] = int(((long["geo_type"] == geo_type) & (long["source"] == "gpi")).sum())
    # areas that are a union of whole counties: sum the county estimates
    areas = META / "area_counties.parquet"
    if areas.exists():
        con.execute(f"""
            CREATE OR REPLACE TEMP TABLE area_pep AS
            SELECT a.geo_id, split_part(a.geo_id, '-', 1) AS geo_type, p.year, p.vintage,
                   sum(p.estimate) AS estimate, 'aggregated' AS method, min(p.source) AS source
            FROM read_parquet('{areas.as_posix()}') a
            JOIN pep_df p ON p.geo_type = 'county' AND p.geo_id = a.county
            GROUP BY a.geo_id, p.year, p.vintage
        """)
        write_parquet(con, "SELECT * FROM area_pep", DATA / "pep" / "areas.parquet", "geo_id, year")
        manifest["areas"] = con.execute("SELECT count(*) FROM area_pep").fetchone()[0]
    update_manifest("pep", manifest)
    print(f"pep rows: {manifest}")
