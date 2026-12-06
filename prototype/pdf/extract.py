"""Data for the PDF report redesign prototype (prototype/pdf/index.html): Davis County's real values for the mocked pages, and
simplified outlines for the cover's locator map. Writes data.json beside this script.

Run from the repository root:  uv run python prototype/pdf/extract.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import duckdb
from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = Path(__file__).with_name("data.json")
SEL, REGION, STATE = "49011", "aog-wfrc", "49"
V = 2024

con = duckdb.connect()


def acs(table_dir: str, geo_file: str, geo: str, variables: list[str], vintage: int | None = None) -> dict:
    """{vintage: {variable: estimate}} for one area."""
    vs = ",".join(f"'{v}'" for v in variables)
    where = f"AND vintage = {vintage}" if vintage else ""
    rows = con.sql(f"""SELECT vintage, variable, estimate FROM read_parquet('{DATA / 'acs' / table_dir / (geo_file + '.parquet')}')
                       WHERE geo_id = '{geo}' AND variable IN ({vs}) {where}""").fetchall()
    out: dict = {}
    for y, v, e in rows:
        out.setdefault(int(y), {})[v] = e
    return out


def b(table: str, *nums: int) -> list[str]:
    return [f"{table}_{n:03d}" for n in nums]


# Age and sex pyramid, five-year groups, 2024 (B01001; the Census splits some groups, merged here as the app does).
GROUPS = [("Under 5", [3], [27]), ("5–9", [4], [28]), ("10–14", [5], [29]), ("15–19", [6, 7], [30, 31]), ("20–24", [8, 9, 10], [32, 33, 34]),
          ("25–29", [11], [35]), ("30–34", [12], [36]), ("35–39", [13], [37]), ("40–44", [14], [38]), ("45–49", [15], [39]),
          ("50–54", [16], [40]), ("55–59", [17], [41]), ("60–64", [18, 19], [42, 43]), ("65–69", [20, 21], [44, 45]),
          ("70–74", [22], [46]), ("75–79", [23], [47]), ("80–84", [24], [48]), ("85+", [25], [49])]
pop = acs("population", "county", SEL, b("B01001", *range(1, 50)), V)[V]
total = pop["B01001_001"]
pyramid = [{"age": g, "men": sum(pop[f"B01001_{n:03d}"] for n in m) / total, "women": sum(pop[f"B01001_{n:03d}"] for n in w) / total} for g, m, w in GROUPS]
under18 = sum(pop[f"B01001_{n:03d}"] for n in [3, 4, 5, 6, 27, 28, 29, 30]) / total
working = sum(pop[f"B01001_{n:03d}"] for n in list(range(7, 20)) + list(range(31, 44))) / total
older = 1 - under18 - working
men = pop["B01001_002"] / total

mar = acs("population", "county", SEL, b("B12001", 1, 3, 4, 9, 10, 12, 13, 18, 19), V)[V]
m15 = mar["B12001_001"]
marital = [{"label": "Never married", "v": (mar["B12001_003"] + mar["B12001_012"]) / m15}, {"label": "Married", "v": (mar["B12001_004"] + mar["B12001_013"]) / m15},
           {"label": "Widowed", "v": (mar["B12001_009"] + mar["B12001_018"]) / m15}, {"label": "Divorced", "v": (mar["B12001_010"] + mar["B12001_019"]) / m15}]


def series(geo_file: str, geo: str, fn, vars_: list[str]) -> list[dict]:
    d = acs("population", geo_file, geo, vars_)
    return [{"x": y, "y": fn(d[y])} for y in sorted(d) if all(k in d[y] for k in vars_)]


age_vars = ["B01002_001"]
work_vars = b("B01001", 1, *range(7, 20), *range(31, 44))
work_fn = lambda r: sum(v for k, v in r.items() if k != "B01001_001") / r["B01001_001"]
median_age = {name: series(f, g, lambda r: r["B01002_001"], age_vars) for name, f, g in [("Davis County", "county", SEL), ("WFRC region", "aog", REGION), ("Utah", "state", STATE)]}
working_age = {name: series(f, g, work_fn, work_vars) for name, f, g in [("Davis County", "county", SEL), ("WFRC region", "aog", REGION), ("Utah", "state", STATE)]}

annual = [{"x": int(y), "y": v} for y, v in con.sql(f"SELECT year, estimate FROM read_parquet('{DATA / 'pep' / 'county.parquet'}') WHERE geo_id = '{SEL}' ORDER BY year").fetchall()]
proj = [{"x": int(y), "y": v, "lo": lo, "hi": hi} for y, v, lo, hi in con.sql(f"""
    SELECT year, max(value) FILTER (WHERE scenario='baseline'), max(value) FILTER (WHERE scenario='low'), max(value) FILTER (WHERE scenario='high')
    FROM read_parquet('{DATA / 'gpi' / 'projections.parquet'}') WHERE geo_id = '{SEL}' AND measure = 'pop' GROUP BY 1 ORDER BY 1""").fetchall()]

# Locator: Utah's counties and Davis County, projected to SVG units (equirectangular, longitude scaled by the cosine of the latitude).
counties = json.loads((DATA / "web" / "county.geojson").read_text())
lat0 = 39.5
k = math.cos(math.radians(lat0))


def project(geom, tol=0.004):
    g = shape(geom).simplify(tol, preserve_topology=True)
    polys = [g] if g.geom_type == "Polygon" else list(g.geoms)
    parts = []
    for p in polys:
        for ring in [p.exterior]:
            parts.append("M" + "L".join(f"{(x + 114.1) * k * 100:.1f},{(42.05 - y) * 100:.1f}" for x, y in ring.coords) + "Z")
    return "".join(parts)


WFRC = {"49011", "49029", "49035", "49045", "49057"}
locator = {"counties": [{"id": f["properties"]["id"], "d": project(f["geometry"]), "wfrc": f["properties"]["id"] in WFRC} for f in counties["features"]],
           "sel": project(next(f for f in counties["features"] if f["properties"]["id"] == SEL)["geometry"], 0.002)}

data = {
    "area": "Davis County", "kind": "County", "period": f"{V - 4}–{V}", "generated": "December 6, 2026",
    "figures": {
        "pop": 378570, "popChange": "+6.5% since July 2019", "pop2050": 492545, "pop2050Change": "+29% from 2025", "households": 115919,
        "housingUnits": 125428, "jobs": 212877, "medianAge": 32.5, "income": 110884,
    },
    "ageGroups": [{"label": "Under 18", "v": under18}, {"label": "18 to 64", "v": working}, {"label": "65 and over", "v": older}],
    "sex": [{"label": "Men", "v": men}, {"label": "Women", "v": 1 - men}],
    "marital": marital, "pyramid": pyramid, "medianAge": median_age, "workingAge": working_age, "annual": annual, "projection": proj,
    "locator": locator,
}
OUT.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1e3:.0f} kB)")
