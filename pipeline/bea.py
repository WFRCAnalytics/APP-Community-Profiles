"""Bureau of Economic Analysis county employment (CAEMP25N): every job, including the self-employed, farm and military, the
count the Kem C. Gardner Policy Institute projects. BEA discontinued the county table in November 2024; its last release
covers 2001-2022.

The zip (config: bea) is downloaded into raw/bea/ and checked against its recorded md5; Utah's file inside it is kept in
data/source/bea/ as the offline copy, and read from there when the zip is gone.

Writes data/bea/employment.parquet: geo_id, geo_type (state, county, and the WFRC areas made of whole counties: aog, rpo),
year, line, label, value. `line` is BEA's line code: 10 total employment, 20 wage and salary jobs, 40 proprietors, 70 farm,
100-1900 private industries, 2000 government (2001 federal civilian, 2002 military, 2010 state and local). Values BEA
withholds ((D), (NA)) are left out, not set to zero.
"""
from __future__ import annotations

import hashlib
import io
import zipfile

import pandas as pd
import requests

from .db import connect, write_parquet
from .paths import DATA, META, RAW, ROOT
from .util import load_config, update_manifest

ZIP = RAW / "bea" / "CAEMP25N.zip"
COPY = DATA / "source" / "bea"


def utah_csv(cfg: dict, refresh: bool = False) -> bytes:
    """Utah's CSV: from the zip when it can be had (checked against its md5), else from the kept copy."""
    copy = COPY / cfg["member"]
    if refresh or (not ZIP.exists() and not copy.exists()):
        r = requests.get(cfg["url"], timeout=300)
        r.raise_for_status()
        ZIP.parent.mkdir(parents=True, exist_ok=True)
        ZIP.write_bytes(r.content)
    if ZIP.exists():
        md5 = hashlib.md5(ZIP.read_bytes()).hexdigest()
        if md5 != cfg["md5"]:
            raise SystemExit(f"bea: {ZIP.name} has md5 {md5}, not the {cfg['md5']} recorded for {cfg['url']}")
        raw = zipfile.ZipFile(ZIP).read(cfg["member"])
        COPY.mkdir(parents=True, exist_ok=True)
        if not copy.exists() or copy.read_bytes() != raw:
            copy.write_bytes(raw)
        return raw
    return copy.read_bytes()


def run(refresh: bool = False) -> None:
    cfg = load_config()["bea"]
    d = pd.read_csv(io.BytesIO(utah_csv(cfg, refresh)), dtype=str, encoding="latin-1")
    d = d[d["LineCode"].notna()]
    d["fips"] = d["GeoFIPS"].str.strip().str.strip('"')
    years = [c for c in d.columns if c.isdigit()]
    long = d.melt(["fips", "LineCode", "Description"], years, var_name="year", value_name="value")
    long["value"] = pd.to_numeric(long["value"], errors="coerce")  # (D), (NA) and the like become missing
    long = long.dropna(subset=["value"])
    long["line"] = long["LineCode"].str.strip().astype(int)
    long["label"] = long["Description"].str.strip().str.replace(r"\s*\d+/$", "", regex=True)
    long["year"] = long["year"].astype(int)
    long["geo_type"] = long["fips"].map(lambda f: "state" if f.endswith("000") else "county")
    long["geo_id"] = long["fips"].map(lambda f: f[:2] if f.endswith("000") else f)
    out = long[["geo_id", "geo_type", "year", "line", "label", "value"]]
    # WFRC areas made of whole counties: the sums of their counties, where every county has the value.
    areas = META / "area_counties.parquet"
    if areas.exists():
        a = pd.read_parquet(areas).rename(columns={"geo_id": "area", "county": "geo_id"})
        n = a.groupby("area").size()
        j = out[out.geo_type == "county"].merge(a, on="geo_id")
        s = j.groupby(["area", "year", "line", "label"]).agg(value=("value", "sum"), k=("value", "size")).reset_index()
        s = s[s["k"] == s["area"].map(n)].rename(columns={"area": "geo_id"})
        s["geo_type"] = s["geo_id"].str.split("-").str[0]
        out = pd.concat([out, s[out.columns]], ignore_index=True)
    con = connect()
    con.register("bea_df", out)
    write_parquet(con, "SELECT * FROM bea_df", DATA / "bea" / "employment.parquet", "geo_type, geo_id, line, year")
    update_manifest("bea", {"source": {k: str(cfg[k]) for k in ("url", "md5", "published", "title")}, "rows": len(out),
                            "years": [int(out.year.min()), int(out.year.max())], "areas": int(out.geo_id.nunique())})
    print(f"bea: {len(out)} rows, {out.geo_id.nunique()} areas, {out.year.min()}-{out.year.max()}")
