"""County economic measures from the ACS that WFRC's economic development district (WFEDD) reports, for Utah's counties and the
state: labor force participation of people 20 to 64 (S2301), the part-time share of workers 16 to 64 (S2303), and the Gini index of
household income inequality (B19083). They are not additive, so they exist only for the Census's own counties and state, not for
WFRC's custom areas.

Writes data/acs/county_measures.parquet: geo_id, geo_type, vintage, measure, value, moe.
- pop_2064: S2301_C01_021 (population 20 to 64 years), people.
- lfpr_2064: S2301_C02_021 (labor force participation rate, population 20 to 64 years), as a share 0-1.
- parttime: (S2303_C01_016 + S2303_C01_023) / (S2303_C01_009 + S2303_C01_016 + S2303_C01_023): workers 16 to 64 who usually worked
  15 to 34 or 1 to 14 hours a week, over all who usually worked any hours. Share 0-1; the margin of error is the Census's formula
  for a proportion.
- gini: B19083_001.

Subject-table columns are renumbered between releases, so each vintage's labels are read from the API and a vintage is kept only
where every column is the expected row (S2303 names its 16-to-64 universe from 2017; earlier releases are left out).
"""
from __future__ import annotations

import math

import pandas as pd

from .census import BASE, get_json
from .db import connect, write_parquet
from .paths import DATA, RAW
from .util import update_manifest

OUT = DATA / "acs" / "county_measures.parquet"
CACHE = RAW / "acs_county"
VINTAGES = range(2010, 2025)
SUBJECT = {
    "S2301_C01_021": lambda l: l.endswith("Total!!Population 20 to 64 years"),
    "S2301_C02_021": lambda l: l.endswith("Labor Force Participation Rate!!Population 20 to 64 years"),
    "S2303_C01_009": lambda l: "Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 35 or more hours per week" in l and l.endswith("week"),
    "S2303_C01_016": lambda l: "Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 15 to 34 hours per week" in l and l.endswith("week"),
    "S2303_C01_023": lambda l: "Population 16 to 64 years!!USUAL HOURS WORKED!!Usually worked 1 to 14 hours per week" in l and l.endswith("week"),
}


def _labels_ok(year: int, refresh: bool) -> dict[str, bool]:
    ok = {}
    for v, check in SUBJECT.items():
        try:
            meta = get_json(f"{BASE}/{year}/acs/acs5/subject/variables/{v}E.json", cache=CACHE / f"label_{year}_{v}.json", refresh=refresh)
            ok[v] = bool(check(meta.get("label", "")))
        except (RuntimeError, ValueError):  # get_json: the variable is not published that year (404), or the reply is not JSON
            ok[v] = False
    return ok


def _num(x) -> float | None:
    try:
        f = float(x)
    except (TypeError, ValueError):
        return None
    return None if f < -1 else f  # the API's jam values (-666666666 and so on) mean not published


def run(refresh: bool = False) -> None:
    records, kept = [], {}
    for y in VINTAGES:
        ok = _labels_ok(y, refresh)
        geos = [({"for": "county:*", "in": "state:49"}, "c"), ({"for": "state:49"}, "s")]
        for g, tag in geos:
            rows: dict[str, dict] = {}
            if ok["S2301_C01_021"] and ok["S2301_C02_021"] or all(ok[v] for v in ("S2303_C01_009", "S2303_C01_016", "S2303_C01_023")):
                cols = ",".join(f"{v}E,{v}M" for v in SUBJECT)
                s = get_json(f"{BASE}/{y}/acs/acs5/subject", {"get": cols, **g}, cache=CACHE / f"s_{y}_{tag}.json", refresh=refresh)
                for r in s[1:]:
                    d = dict(zip(s[0], r))
                    rows.setdefault("49" + d.get("county", ""), {}).update(d)
            d = get_json(f"{BASE}/{y}/acs/acs5", {"get": "B19083_001E,B19083_001M", **g}, cache=CACHE / f"b_{y}_{tag}.json", refresh=refresh)
            for r in d[1:]:
                x = dict(zip(d[0], r))
                rows.setdefault("49" + x.get("county", ""), {}).update(x)
            for gid, r in rows.items():
                gtype = "state" if gid == "49" else "county"
                def add(m, v, e, gid=gid, gtype=gtype, y=y):  # the loop's values bound now
                    if v is not None:
                        records.append((gid, gtype, y, m, v, e))
                if ok["S2301_C01_021"] and ok["S2301_C02_021"]:
                    add("pop_2064", _num(r.get("S2301_C01_021E")), _num(r.get("S2301_C01_021M")))
                    p, pm = _num(r.get("S2301_C02_021E")), _num(r.get("S2301_C02_021M"))
                    add("lfpr_2064", p / 100 if p is not None else None, pm / 100 if pm is not None else None)
                if all(ok[v] for v in ("S2303_C01_009", "S2303_C01_016", "S2303_C01_023")):
                    ft, a, b = (_num(r.get(f"{v}E")) for v in ("S2303_C01_009", "S2303_C01_016", "S2303_C01_023"))
                    fm, am, bm = (_num(r.get(f"{v}M")) or 0 for v in ("S2303_C01_009", "S2303_C01_016", "S2303_C01_023"))
                    if None not in (ft, a, b) and ft + a + b:
                        den, num = ft + a + b, a + b
                        share = num / den
                        num_m, den_m = math.hypot(am, bm), math.sqrt(fm ** 2 + am ** 2 + bm ** 2)
                        under = num_m ** 2 - share ** 2 * den_m ** 2
                        moe = math.sqrt(under if under > 0 else num_m ** 2 + share ** 2 * den_m ** 2) / den
                        add("parttime", share, moe)
                add("gini", _num(r.get("B19083_001E")), _num(r.get("B19083_001M")))
        kept[y] = sorted(k for k, v in ok.items() if v)
    df = pd.DataFrame(records, columns=["geo_id", "geo_type", "vintage", "measure", "value", "moe"])
    con = connect()
    con.register("cm_df", df)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    write_parquet(con, "SELECT geo_id, geo_type, vintage::SMALLINT AS vintage, measure, value::DOUBLE AS value, moe::DOUBLE AS moe FROM cm_df",
                  OUT, "geo_id, measure, vintage")
    update_manifest("acs_county_measures", {"source": "ACS 5-year S2301, S2303, B19083", "rows": len(df),
                                            "vintages_by_measure": {m: sorted(int(v) for v in df[df.measure == m].vintage.unique()) for m in df.measure.unique()}})
    print(f"  county measures: {len(df)} rows; " + "; ".join(f"{m} {df[df.measure == m].vintage.min()}-{df[df.measure == m].vintage.max()}" for m in sorted(df.measure.unique())))
