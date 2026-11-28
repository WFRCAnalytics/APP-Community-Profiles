"""Atlas data: one JSON of measures per area and one of simplified geometry, for the atlas page.

Reads the tracked data in data/ (ACS, PEP, LODES, QCEW, geographies, web geometry) and WFRC's open data in
raw/wfrc/ (`profiles wfrc`), and writes data/web/atlas/data.json and geo.json. County ACS measures that are not
in data/ (S2301, S2303, B19083) come from `profiles atlas-county`, which needs a Census API key.
"""
from __future__ import annotations

import json
import math
import os
import re
from collections import defaultdict

import duckdb
from shapely import make_valid
from shapely.geometry import mapping, shape

from .paths import DATA, RAW

REPO = DATA.as_posix()
DL = (RAW / "wfrc").as_posix()
OUT = (DATA / "web" / "atlas").as_posix()
COUNTIES = {"49003": "Box Elder", "49011": "Davis", "49029": "Morgan", "49035": "Salt Lake", "49045": "Tooele", "49057": "Weber"}
WFRC_COUNTIES = ["49011", "49029", "49035", "49045", "49057"]
REGION, STATE = "aog-wfrc", "49"
COUNTY_ACS = DATA / "web" / "atlas" / "county_acs.json"


def merge_tdm(data: dict, place_shapes: dict, county_shapes: dict) -> None:
    """Travel demand model city-area population, households (TOTHH) and jobs (ALLEMP), 2019-2050. A place takes the city area
    with its name that overlaps it; counties and the region sum every city area whose interior point they contain."""
    areas = data["areas"]
    norm = lambda s: {"mill creek": "millcreek"}.get(s.lower().replace(" city", "").replace(" town", "").replace("-", " ").strip(),
                                                    s.lower().replace(" city", "").replace(" town", "").replace("-", " ").strip())
    byname = defaultdict(list)
    for pid, a in areas.items():
        if a["kind"] in ("City", "Town", "Metro township", "CDP"):
            byname[norm(a["name"])].append(pid)
    res: dict = {}
    for key, fname in (("pop", "tdm_population.geojson"), ("hh", "tdm_households.geojson"), ("emp", "tdm_jobs.geojson")):
        for f in json.load(open(f"{DL}/{fname}", encoding="utf-8"))["features"]:
            p = f["properties"]
            series = {y: p[f"YEAR{y}"] for y in range(2019, 2051) if p.get(f"YEAR{y}") is not None}
            g = make_valid(shape(f["geometry"])) if f.get("geometry") else None
            if g is None:
                continue
            pt = g.representative_point()
            cty = next((cid for cid, cg in county_shapes.items() if cg.contains(pt)), None)
            for tgt in ([cty] if cty else []) + ([REGION] if cty in WFRC_COUNTIES else []):
                acc = res.setdefault(tgt, {}).setdefault(key, {})
                for y, v in series.items():
                    acc[y] = acc.get(y, 0) + v
            cands = [pid for pid in byname.get(norm(p["CityArea"]), []) if pid in place_shapes and place_shapes[pid][0].intersects(g)]
            if cands:
                res.setdefault(cands[0], {})[key] = series
    for gid, v in res.items():
        if gid in areas:
            areas[gid]["tdm"] = {k: {y: round(x) for y, x in s.items()} for k, s in v.items()}


def merge_county_acs(data: dict) -> None:
    if COUNTY_ACS.exists():
        for gid, o in json.loads(COUNTY_ACS.read_text(encoding="utf-8")).items():
            if gid in data["areas"]:
                data["areas"][gid]["cty"] = o


def county_acs(refresh: bool = False) -> None:
    """Labor force ages 20-64 and its participation (S2301), part-time share of workers (S2303) and the Gini index
    (B19083), ACS 5-year 2019-2024, for the six counties and Utah. Labels were checked to be the same in every year."""
    from .census import get_json
    out: dict = {}
    for y in range(2019, 2025):
        for geo, extra in ((",".join(c[2:] for c in COUNTIES), {"in": "state:49"}), (None, {})):
            g = {"for": f"county:{geo}", **extra} if geo else {"for": "state:49"}
            s = get_json(f"https://api.census.gov/data/{y}/acs/acs5/subject", {"get": "S2301_C01_021E,S2301_C02_021E,S2303_C01_009E,S2303_C01_016E,S2303_C01_023E", **g},
                         cache=RAW / "acs_county" / f"s_{y}_{'c' if geo else 's'}.json", refresh=refresh)
            d = get_json(f"https://api.census.gov/data/{y}/acs/acs5", {"get": "B19083_001E", **g},
                         cache=RAW / "acs_county" / f"b_{y}_{'c' if geo else 's'}.json", refresh=refresh)
            for row in [dict(zip(s[0], r)) for r in s[1:]]:
                gid = "49" + row["county"] if "county" in row else "49"
                o = out.setdefault(gid, {})
                ft, p15, p1 = (float(row[k] or 0) for k in ("S2303_C01_009E", "S2303_C01_016E", "S2303_C01_023E"))
                o.setdefault("pop2064", {})[y] = int(float(row["S2301_C01_021E"]))
                o.setdefault("lfpr2064", {})[y] = float(row["S2301_C02_021E"])
                o.setdefault("parttime", {})[y] = round(100 * (p15 + p1) / (ft + p15 + p1), 2) if ft + p15 + p1 else None
            for row in [dict(zip(d[0], r)) for r in d[1:]]:
                gid = "49" + row["county"] if "county" in row else "49"
                out.setdefault(gid, {}).setdefault("gini", {})[y] = float(row["B19083_001E"])
    COUNTY_ACS.parent.mkdir(parents=True, exist_ok=True)
    COUNTY_ACS.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"  atlas: county ACS measures for {len(out)} areas")


def build() -> None:
    os.makedirs(OUT, exist_ok=True)
    c = duckdb.connect()
    q = lambda s: c.sql(s).fetchall()


    def rnd(geom, nd=4):
        def r(coords):
            if isinstance(coords[0], (int, float)):
                return [round(coords[0], nd), round(coords[1], nd)]
            return [r(x) for x in coords]
        g = mapping(geom)
        return {"type": g["type"], "coordinates": r(g["coordinates"])}


    def load_geo(name):
        return json.load(open(f"{REPO}/web/{name}.geojson", encoding="utf-8"))["features"]

    # ---------------- geography ----------------
    names = {r[0]: (r[1], r[2]) for r in q(f"select geo_id, geo_name, kind from read_parquet('{REPO}/meta/geographies.parquet')")}
    county_shapes = {f["properties"]["id"]: make_valid(shape(f["geometry"])) for f in load_geo("county") if f["properties"]["id"] in COUNTIES}
    place_shapes = {}
    for f in load_geo("place"):
        g = make_valid(shape(f["geometry"]))
        pt = g.representative_point()
        for cid, cg in county_shapes.items():
            if cg.contains(pt):
                place_shapes[f["properties"]["id"]] = (g, cid)
                break
    tract_shapes = {f["properties"]["id"]: make_valid(shape(f["geometry"])) for f in load_geo("tract") if f["properties"]["id"][:5] in COUNTIES}


    def clean(n):
        return re.sub(r"\s+(city|town|CDP|metro township)$", "", n)


    def kind_of(pid):
        n, k = names[pid]
        if "metro township" in n.lower():
            return "Metro township"
        return {"city": "City", "town": "Town", "CDP": "CDP"}.get(k, "City")


    places = {}
    for pid, (g, cid) in place_shapes.items():
        places[pid] = {"id": pid, "name": clean(names[pid][0]), "kind": kind_of(pid), "county": cid}
    areas = {cid: {"id": cid, "name": f"{COUNTIES[cid]} County", "kind": "County", "county": None} for cid in COUNTIES}
    areas.update(places)
    areas[REGION] = {"id": REGION, "name": "WFRC region", "kind": "Region", "county": None}
    areas[STATE] = {"id": STATE, "name": "Utah", "kind": "State", "county": None}
    ids_place, ids_county = list(places), list(COUNTIES)
    lit = lambda xs: ",".join(f"'{x}'" for x in xs)
    GEOFILE = {"place": ids_place, "county": ids_county, "aog": [REGION], "state": [STATE]}

    # ---------------- ACS ----------------
    TABLES = ["B19013", "B25077", "B25064", "B25003", "B25002", "B11012", "B25070", "B25091", "B25024", "B25034", "B01001", "B01002",
              "B03002", "B08301", "B08013", "B23025", "B15003", "B17001", "C16001", "B18101", "B28002", "B25044"]
    VINT = [2014, 2019, 2024]
    SERIES_VARS = ["B19013_001", "B25077_001", "B25064_001", "B25002_001", "B01001_001", "B25003_001"]
    acs = defaultdict(dict)  # (id, vintage) -> var -> (est, moe)
    pat = "|".join(TABLES)
    for gt, ids in GEOFILE.items():
        rows = q(f"""select geo_id, vintage, variable, estimate, moe from read_parquet('{REPO}/acs/*/{gt}.parquet', union_by_name=true)
                    where geo_id in ({lit(ids)}) and regexp_matches(variable, '^({pat})_')
                    and (vintage in ({lit(VINT).replace("'", "")}) or variable in ({lit(SERIES_VARS)}))""")
        for gid, v, var, e, m in rows:
            acs[(gid, v)][var] = (e, m)


    def V(gid, v, var):
        return acs.get((gid, v), {}).get(var, (None, None))


    def ssum(gid, v, vars_):
        e = 0; m2 = 0; ok = False
        for x in vars_:
            a, b = V(gid, v, x)
            if a is not None:
                ok = True; e += a; m2 += (b or 0) ** 2
        return (e, math.sqrt(m2)) if ok else (None, None)


    def share(gid, v, num, den, minus=()):
        n, nm = ssum(gid, v, num)
        d, _ = ssum(gid, v, den)
        if minus:
            mm, _ = ssum(gid, v, minus)
            d = d - (mm or 0) if d is not None else None
        if n is None or not d:
            return None
        cv = (nm / 1.645) / n if n else 1.0
        return [round(100 * n / d, 2), round(cv, 3)]


    def med(gid, v, var):
        e, m = V(gid, v, var)
        if e is None or e <= 0:
            return None
        return [e, round((m or 0) / 1.645 / e, 3)]


    B = lambda t, *n: [f"{t}_{i:03d}" for i in n]
    CPI = {2014: 236.736, 2019: 255.657, 2024: 313.689}  # CPI-U annual averages


    def acs_metrics(gid):
        o = {}
        for v in VINT:
            d = {}
            d["inc"] = med(gid, v, "B19013_001")
            d["val"] = med(gid, v, "B25077_001")
            d["rent"] = med(gid, v, "B25064_001")
            d["age"] = med(gid, v, "B01002_001")
            d["own"] = share(gid, v, ["B25003_002"], ["B25003_001"])
            d["vac"] = share(gid, v, ["B25002_003"], ["B25002_001"])
            d["units"] = V(gid, v, "B25002_001")[0]
            d["hh"] = V(gid, v, "B25003_001")[0]
            d["burdenR"] = share(gid, v, B("B25070", 7, 8, 9, 10), ["B25070_001"], ["B25070_011"])
            d["burdenO"] = share(gid, v, B("B25091", 8, 9, 10, 11, 19, 20, 21, 22), ["B25091_001"], ["B25091_012", "B25091_023"])
            bn, bm = ssum(gid, v, B("B25070", 7, 8, 9, 10) + B("B25091", 8, 9, 10, 11, 19, 20, 21, 22))
            bd = (ssum(gid, v, ["B25070_001", "B25091_001"])[0] or 0) - (ssum(gid, v, ["B25070_011", "B25091_012", "B25091_023"])[0] or 0)
            d["burden"] = [round(100 * bn / bd, 2), round(bm / 1.645 / bn, 3)] if bn and bd else None
            d["lfpr"] = share(gid, v, ["B23025_002"], ["B23025_001"])
            d["unemp"] = share(gid, v, ["B23025_005"], ["B23025_003"])
            d["bach"] = share(gid, v, B("B15003", 22, 23, 24, 25), ["B15003_001"])
            d["assoc"] = share(gid, v, ["B15003_021"], ["B15003_001"])
            d["pov"] = share(gid, v, ["B17001_002"], ["B17001_001"])
            d["transit"] = share(gid, v, ["B08301_010"], ["B08301_001"])
            tt, _ = V(gid, v, "B08013_001"); w = (V(gid, v, "B08301_001")[0] or 0) - (V(gid, v, "B08301_021")[0] or 0)
            d["travel"] = round(tt / w, 1) if tt and w > 0 else None
            o[v] = d
        v = 2024
        tot = lambda t: V(gid, v, f"{t}_001")[0] or 0
        pct = lambda t, vars_: round(100 * (ssum(gid, v, vars_)[0] or 0) / tot(t), 2) if tot(t) else None
        o["htype"] = [["Single-family detached", pct("B25024", ["B25024_002"])], ["Townhome or attached", pct("B25024", ["B25024_003"])],
                      ["2 to 4 units", pct("B25024", B("B25024", 4, 5))], ["5 to 19 units", pct("B25024", B("B25024", 6, 7))],
                      ["20 or more units", pct("B25024", B("B25024", 8, 9))], ["Mobile home or other", pct("B25024", B("B25024", 10, 11))]]
        o["built"] = [["Before 1960", pct("B25034", B("B25034", 9, 10, 11))], ["1960s–70s", pct("B25034", B("B25034", 7, 8))],
                      ["1980s–90s", pct("B25034", B("B25034", 5, 6))], ["2000s", pct("B25034", ["B25034_004"])],
                      ["2010s", pct("B25034", ["B25034_003"])], ["2020 or later", pct("B25034", ["B25034_002"])]]
        o["race"] = [["White", pct("B03002", ["B03002_003"])], ["Hispanic or Latino", pct("B03002", ["B03002_012"])],
                     ["Asian", pct("B03002", ["B03002_006"])], ["Pacific Islander", pct("B03002", ["B03002_007"])],
                     ["Black", pct("B03002", ["B03002_004"])], ["Two or more, other", pct("B03002", B("B03002", 5, 8, 9))]]
        o["hhtype"] = [["Married couple", pct("B11012", ["B11012_002"])], ["Cohabiting couple", pct("B11012", ["B11012_005"])],
                       ["Living alone", pct("B11012", ["B11012_009", "B11012_014"])],
                       ["Single parent", pct("B11012", ["B11012_010", "B11012_015"])],
                       ["Other", pct("B11012", B("B11012", 11, 12, 16, 17))]]
        o["mode"] = [["Drove alone", pct("B08301", ["B08301_003"])], ["Carpooled", pct("B08301", ["B08301_004"])],
                     ["Public transit", pct("B08301", ["B08301_010"])], ["Walked or biked", pct("B08301", ["B08301_018", "B08301_019"])],
                     ["Worked from home", pct("B08301", ["B08301_021"])], ["Other", pct("B08301", ["B08301_016", "B08301_017", "B08301_020"])]]
        bands = [("0–9", [3, 4]), ("10–19", [5, 6, 7]), ("20–29", [8, 9, 10, 11]), ("30–39", [12, 13]), ("40–49", [14, 15]),
                 ("50–59", [16, 17]), ("60–69", [18, 19, 20, 21]), ("70+", [22, 23, 24, 25])]
        pyr = []
        for lab, ix in bands:
            row = {"b": lab}
            for vv, key in ((2024, ""), (2014, "p")):
                t = V(gid, vv, "B01001_001")[0] or 0
                m = sum((V(gid, vv, f"B01001_{i:03d}")[0] or 0) for i in ix)
                f = sum((V(gid, vv, f"B01001_{i + 24:03d}")[0] or 0) for i in ix)
                row["m" + key] = round(100 * m / t, 2) if t else 0
                row["f" + key] = round(100 * f / t, 2) if t else 0
            pyr.append(row)
        o["pyr"] = pyr
        t = V(gid, v, "B01001_001")[0] or 0
        under18 = sum((V(gid, v, f"B01001_{i:03d}")[0] or 0) for i in [3, 4, 5, 6, 27, 28, 29, 30])
        o65 = sum((V(gid, v, f"B01001_{i:03d}")[0] or 0) for i in list(range(20, 26)) + list(range(44, 50)))
        o["u18"] = round(100 * under18 / t, 2) if t else None
        o["o65"] = round(100 * o65 / t, 2) if t else None
        o["lang"] = round(100 - 100 * (V(gid, v, "C16001_002")[0] or 0) / tot("C16001"), 2) if tot("C16001") else None
        dis = [4, 7, 10, 13, 16, 19, 23, 26, 29, 32, 35, 38]
        o["disab"] = pct("B18101", [f"B18101_{i:03d}" for i in dis])
        o["bband"] = pct("B28002", ["B28002_004"])
        o["noveh"] = pct("B25044", ["B25044_003", "B25044_010"])
        o["series"] = {k: {yr: V(gid, yr, var)[0] for yr in range(2010, 2025) if V(gid, yr, var)[0]} for k, var in
                       (("inc", "B19013_001"), ("val", "B25077_001"), ("rent", "B25064_001"), ("units", "B25002_001"), ("pop", "B01001_001"), ("hh", "B25003_001"))}
        return o

    # ---------------- PEP ----------------
    pep = defaultdict(dict)
    for gt, f in (("place", "place"), ("county", "county"), ("aog", "areas"), ("state", "state")):
        for gid, yr, e in q(f"select geo_id, year, estimate from read_parquet('{REPO}/pep/{f}.parquet') where geo_id in ({lit(GEOFILE[gt])})"):
            pep[gid][yr] = int(e)

    # ---------------- LODES ----------------
    CNS = {"Retail": [7], "Health care": [16], "Education": [15], "Manufacturing": [5], "Construction": [4],
           "Transportation & warehousing": [8], "Wholesale": [6], "Accommodation & food": [18],
           "Professional & management": [12, 13], "Admin & support": [14], "Finance & real estate": [10, 11],
           "Public administration": [20], "Information": [9], "Other": [1, 2, 3, 17, 19]}
    wac, rac = defaultdict(dict), defaultdict(dict)
    for gt in ("place", "county", "aog", "state"):
        for gid, yr, var, j in q(f"select geo_id, year, variable, jobs from read_parquet('{REPO}/lodes/wac/{gt}.parquet') where geo_id in ({lit(GEOFILE[gt])}) and year >= 2013 and (variable = 'C000' or (year = 2023 and (variable like 'CNS%' or variable like 'CE%')))"):
            wac[gid][(yr, var)] = j
        if gt != "state":
            try:
                for gid, yr, var, j in q(f"select geo_id, year, variable, jobs from read_parquet('{REPO}/lodes/rac/{gt}.parquet') where geo_id in ({lit(GEOFILE[gt])}) and variable='C000' and year >= 2013"):
                    rac[gid][(yr, var)] = j
            except Exception as e:
                print("rac", gt, e)
    for gid, yr, var, j in q(f"select geo_id, year, variable, jobs from read_parquet('{REPO}/lodes/rac/state.parquet') where variable='C000' and year>=2013") if os.path.exists(f"{REPO}/lodes/rac/state.parquet") else []:
        rac[gid][(yr, var)] = j

    all_place_names = {k: clean(v[0]) for k, v in names.items()}
    cent = {r[0]: (round(r[2], 4), round(r[3], 4)) for r in q(f"select geo_id, geo_type, lon, lat from read_parquet('{REPO}/meta/centroids.parquet')")}
    od = defaultdict(list)
    for gt, ids in (("place", ids_place), ("county", ids_county)):
        rows = q(f"""select origin_id, dest_id, S000 from read_parquet('{REPO}/lodes/od/{gt}.parquet') where year=2023 and (origin_id in ({lit(ids)}) or dest_id in ({lit(ids)}))""")
        for o_, d_, s in rows:
            od[o_].append(("out", d_, s)); od[d_].append(("in", o_, s))


    def commute(gid):
        live = sum(s for k, x, s in od[gid] if k == "out" and x == gid)
        jobs = wac[gid].get((2023, "C000")); res = rac[gid].get((2023, "C000"))
        outs = sorted([(x, s) for k, x, s in od[gid] if k == "out" and x != gid], key=lambda t: -t[1])[:50]
        ins = sorted([(x, s) for k, x, s in od[gid] if k == "in" and x != gid], key=lambda t: -t[1])[:50]
        fmt = lambda lst: [{"id": x, "name": all_place_names.get(x, "Rest of Utah" if x.startswith("other") or x.startswith("rest") else x), "n": s, "xy": cent.get(x) if x[:1].isdigit() else None} for x, s in lst]
        return {"live": live, "inC": (jobs - live) if jobs else None, "outC": (res - live) if res else None, "res": res,
                "to": fmt(outs), "from": fmt(ins)}

    # ---------------- QCEW (county) ----------------
    qcew = defaultdict(dict)
    for gid, yr, own, ind, var, val in q(f"select geo_id, year, ownership, industry, variable, value from read_parquet('{REPO}/qcew/county.parquet') where geo_id in ({lit(ids_county)})"):
        if ind == "10" and own == "0":
            qcew[gid][f"{var}_{yr}"] = val
        if yr == 2025 and own == "5" and var == "employment" and ind not in ("10", "99"):
            qcew[gid].setdefault("sectors", {})[ind] = val
    for gid, yr, own, ind, var, val in q(f"select geo_id, year, ownership, industry, variable, value from read_parquet('{REPO}/qcew/state.parquet') where year=2025 and own='5' and variable='employment'".replace("own=", "ownership=")):
        if ind not in ("10", "99"):
            qcew["49"].setdefault("sectors", {})[ind] = val
    qcodes = {r[0]: r[1] for r in q(f"select code, label from read_parquet('{REPO}/meta/qcew_codes.parquet') where kind='industry'")} if False else {r[1]: r[2] for r in q(f"select * from read_parquet('{REPO}/meta/qcew_codes.parquet')") if r[0] == 'industry'}

    # ---------------- WFRC progress measures ----------------
    a7 = json.load(open(f"{DL}/progress.json", encoding="utf-8"))["features"]
    WCOUNTY = {"Box Elder": "49003", "Davis": "49011", "Salt Lake": "49035", "Weber": "49057"}
    byname = defaultdict(list)
    for f in a7:
        a = f["attributes"]; byname[(a["GeoType"], a["GeoName"])].append(a)
    wfrc = {}
    issues = []


    def pack(a):
        hh = lambda y: a.get(f"hh_proj_{y}") or 0
        pop = lambda y: a.get(f"pop_proj_{y}") or 0
        sh = lambda k, y: round(100 * (a.get(f"{k}_{y}") or 0) / hh(y), 1) if hh(y) else None
        return {
            "ato": [a.get("weighted_ato_jobauto_CY"), a.get("weighted_ato_jobauto_FY1"), a.get("weighted_ato_jobauto_FY2"), a.get("weighted_ato_jobauto_FY3")],
            "atoT": [a.get("weighted_ato_jobtransit_CY"), a.get("weighted_ato_jobtransit_FY1"), a.get("weighted_ato_jobtransit_FY2"), a.get("weighted_ato_jobtransit_FY3")],
            "pop": {y: round(pop(y)) for y in range(2019, 2051)}, "hh": {y: round(hh(y)) for y in range(2019, 2051)},
            "transit": sh("hh_20min_walk_transit", 2025), "parks": sh("hh_10min_walk_parks", 2025), "trails": sh("hh_10min_walk_trail", 2025),
            "ctr": round(100 * (a.get("pop_within_centers_2025") or 0) / pop(2025), 1) if pop(2025) else None,
            "ctr50": round(100 * (a.get("pop_within_centers_2050") or 0) / pop(2050), 1) if pop(2050) else None,
            "ht": {y: (round(100 * a[f"HPLUST_{y}"], 1) if a.get(f"HPLUST_{y}") else None) for y in range(2019, 2025)},
            "hcost": a.get("HCOST_2023"), "tcost": a.get("TCOST_2023"),
        }

    for pid, p in places.items():
        rows = byname.get(("City", p["name"]), [])
        if len(rows) == 1 and (rows[0].get("pop_proj_2025") or 0) > 0:
            wfrc[pid] = pack(rows[0])
        elif rows:
            issues.append(f"{p['name']}: {len(rows)} rows / zero values")
    for nm, cid in WCOUNTY.items():
        rows = byname.get(("County", nm), [])
        if rows: wfrc[cid] = pack(rows[0])
    r = byname.get(("Region", "Wasatch Front Regional Council Region"))
    if r: wfrc[REGION] = pack(r[0])
    issues.append("'Davis County' also appears as a City row with zero values (ignored)") if byname.get(("City", "Davis County")) else None

    # ---------------- taxable sales ----------------
    TSNAME = {"Tooele City": "Tooele", "Morgan City": "Morgan"}
    ts = defaultdict(lambda: defaultdict(float)); tsmix = defaultdict(dict)
    for y in range(2015, 2026):
        for f in json.load(open(f"{DL}/sales_{y}.json", encoding="utf-8"))["features"]:
            a = f["attributes"]; nm = TSNAME.get(a["City"], a["City"])
            ts[nm][y] += a["v"] or 0
            if y == 2025: tsmix[nm][a["Supersector"]] = a["v"] or 0
    for f in json.load(open(f"{DL}/sales_2014.json", encoding="utf-8"))["features"]:
        a = f["attributes"]; nm = TSNAME.get(a["City"], a["City"]); ts[nm][2014] += a["v"] or 0

    # ---------------- centers, RTP, tracts per place ----------------
    cfeat = [f for f in json.load(open(f"{DL}/centers.geojson", encoding="utf-8"))["features"] if f["properties"].get("MPO") == "WFRC"]
    for f in cfeat: f["_g"] = make_valid(shape(f["geometry"]))
    rfeat = json.load(open(f"{DL}/rtp_lines.geojson", encoding="utf-8"))["features"]
    for f in rfeat: f["_g"] = shape(f["geometry"]) if f["geometry"] else None
    CTR_ORDER = ["Metropolitan Center", "Urban Center", "City Center", "Neighborhood Center"]


    def area_shape(gid):
        if gid in place_shapes: return place_shapes[gid][0]
        if gid in county_shapes: return county_shapes[gid]
        return None


    def planning(gid):
        g = area_shape(gid)
        if g is None: return None
        gb = g.buffer(0)
        cs, land = [], defaultdict(float)
        for i, f in enumerate(cfeat):
            if f["_g"].intersects(gb):
                inter = f["_g"].intersection(gb).area
                if inter / max(f["_g"].area, 1e-12) < 0.05: continue
                if not any(x["name"] == f["properties"]["CenterName"] and x["type"] == f["properties"]["CenterType"] for x in cs): cs.append({"i": i, "name": f["properties"]["CenterName"] or "Unnamed", "type": f["properties"]["CenterType"]})
                land[f["properties"]["CenterType"]] += inter
        tot = gb.area
        rt = defaultdict(lambda: {"n": 0, "miles": 0.0, "cost": 0.0}); rids = []
        for i, f in enumerate(rfeat):
            lg = f["_g"]
            if lg is None or not lg.intersects(gb): continue
            frac = lg.intersection(gb).length / max(lg.length, 1e-12)
            if frac < 0.1: continue
            pr = f["properties"]; key = f"{pr['mode']}|{pr['phase']}"
            rt[key]["n"] += 1; rt[key]["miles"] += (pr.get("miles") or 0) * frac; rt[key]["cost"] += (pr.get("cost") or 0) * frac
            rids.append(i)
        tr = [tid for tid, tg in tract_shapes.items() if tg.intersects(gb) and tg.intersection(gb).area > 1e-8] if gid in place_shapes else [tid for tid in tract_shapes if tid[:5] == gid]
        return {"centers": cs, "ctrLand": {k: round(100 * v / tot, 2) for k, v in land.items()},
                "rtp": [{"mode": k.split("|")[0], "phase": int(k.split("|")[1]), **{kk: round(vv, 1) for kk, vv in v.items()}} for k, v in rt.items()],
                "rtpIds": rids, "tracts": tr}

    # ---------------- assemble ----------------
    data = {"areas": {}, "sectorsQ": qcodes, "issues": [x for x in issues if x], "cpi": CPI}
    for gid, a in areas.items():
        d = dict(a)
        d["pop"] = pep.get(gid, {})
        d["acs"] = acs_metrics(gid)
        d["jobs"] = {yr: wac[gid].get((yr, "C000")) for yr in range(2013, 2024) if wac[gid].get((yr, "C000"))}
        d["sectors"] = {k: sum(wac[gid].get((2023, f"CNS{i:02d}"), 0) for i in v) for k, v in CNS.items()}
        d["earn"] = [wac[gid].get((2023, f"CE0{i}")) for i in (1, 2, 3)]
        d["res"] = {yr: rac[gid].get((yr, "C000")) for yr in (2013, 2018, 2023) if rac[gid].get((yr, "C000"))}
        if gid in places or gid in COUNTIES: d["commute"] = commute(gid)
        if gid in wfrc: d["wfrc"] = wfrc[gid]
        nm = d["name"] if d["kind"] != "County" else None
        if nm and nm in ts: d["tax"] = {y: round(v) for y, v in sorted(ts[nm].items())}; d["taxMix"] = {k: round(v) for k, v in tsmix[nm].items()}
        if d["kind"] == "County":
            tot = defaultdict(float); mix = defaultdict(float)
            for pid, p in places.items():
                if p["county"] == gid and p["name"] in ts:
                    for y, v in ts[p["name"]].items(): tot[y] += v
            un = f"{COUNTIES[gid]} County (Unincorporated)"
            if un in ts:
                for y, v in ts[un].items(): tot[y] += v
            if tot: d["tax"] = {y: round(v) for y, v in sorted(tot.items())}
        if gid in COUNTIES: d["qcew"] = qcew[gid]
        if gid == STATE: d["qcew"] = qcew["49"]
        pl = planning(gid)
        if pl: d["plan"] = pl
        data["areas"][gid] = d
    # region and state tax
    tot = defaultdict(float)
    for nm, ser in ts.items():
        for y, v in ser.items(): tot[y] += v
    data["areas"][STATE]["tax"] = {y: round(v) for y, v in sorted(tot.items())}
    rt = defaultdict(float)
    for cid in ["49011", "49029", "49035", "49045", "49057"]:
        for y, v in data["areas"][cid].get("tax", {}).items(): rt[y] += v
    data["areas"][REGION]["tax"] = {y: round(v) for y, v in sorted(rt.items())}

    # tract values (2024) for maps
    tv = {}
    rows = q(f"""select geo_id, variable, estimate, moe from read_parquet('{REPO}/acs/*/tract.parquet', union_by_name=true)
               where vintage=2024 and substr(geo_id,1,5) in ({lit(COUNTIES)}) and variable in ('B19013_001','B25003_001','B25003_003','B01001_001','B25070_001','B25070_011','B25070_007','B25070_008','B25070_009','B25070_010','B01002_001')""")
    tvar = defaultdict(dict)
    for gid, var, e, m in rows: tvar[gid][var] = e
    for tid, d in tvar.items():
        g = tract_shapes.get(tid)
        if g is None: continue
        lat = g.centroid.y
        km2 = g.area * (111.32 ** 2) * math.cos(math.radians(lat))
        rd = (d.get("B25070_001") or 0) - (d.get("B25070_011") or 0)
        tv[tid] = {
            "inc": d.get("B19013_001") if (d.get("B19013_001") or 0) > 0 else None,
            "rent": round(100 * d["B25003_003"] / d["B25003_001"], 1) if d.get("B25003_001") else None,
            "dens": round(d.get("B01001_001", 0) / km2) if km2 > 0 else None,
            "burdenR": round(100 * sum(d.get(f"B25070_{i:03d}", 0) for i in (7, 8, 9, 10)) / rd, 1) if rd > 50 else None,
            "age": d.get("B01002_001") if (d.get("B01002_001") or 0) > 0 else None,
        }
    data["tracts"] = tv
    merge_tdm(data, place_shapes, county_shapes)
    merge_county_acs(data)
    json.dump(data, open(f"{OUT}/data.json", "w", encoding="utf-8"), separators=(",", ":"))

    geo = {
        "counties": {cid: rnd(g.simplify(0.0008)) for cid, g in county_shapes.items()},
        "places": {pid: rnd(g.simplify(0.00025)) for pid, (g, _) in place_shapes.items()},
        "tracts": {tid: rnd(g.simplify(0.0003)) for tid, g in tract_shapes.items()},
        "centers": [{"name": f["properties"]["CenterName"], "type": f["properties"]["CenterType"], "g": rnd(f["_g"].simplify(0.0002))} for f in cfeat],
        "rtp": [{"name": f["properties"]["name"], "mode": f["properties"]["mode"], "phase": f["properties"]["phase"], "cost": f["properties"]["cost"],
                 "type": f["properties"]["improvement_type"], "g": rnd(f["_g"].simplify(0.0003))} for f in rfeat if f["_g"] is not None],
    }
    json.dump(geo, open(f"{OUT}/geo.json", "w", encoding="utf-8"), separators=(",", ":"))
    print(f"  atlas: {len(places)} places, {sum(1 for p in places if p in wfrc)} with WFRC measures, "
          f"{sum(1 for p in places if places[p]['name'] in ts)} with taxable sales, "
          f"{sum(1 for p in places if 'tdm' in data['areas'][p])} with travel-model projections; "
          f"data.json {os.path.getsize(f'{OUT}/data.json') / 1e6:.2f} MB, geo.json {os.path.getsize(f'{OUT}/geo.json') / 1e6:.2f} MB")
    for issue in data["issues"]:
        print(f"  atlas: note: {issue}")


def run(refresh: bool = False) -> None:
    build()
