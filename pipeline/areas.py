"""Which counties and places the area picker lists: config/areas.yml.

The file names every county and, nested under it, every city, town and CDP inside it (a place belongs to the county that holds
its interior point, as meta/centroids.parquet gives it, the same rule the app's "across the region" view uses). A line is listed
in the picker when it is written out and left out when it is commented out:

    Davis County:
      county: "49011"            # comment this line out to leave the county out and still list its places
      places:
        - "4943660"  # Layton
        # - "4900001"  # a place left out (it still opens from its address)

`profiles areas` writes the file from the registry, keeping whatever is currently listed, and adds new areas commented out. The
export step reads it (never the other way round), checks it, and gives the app the two lists in data/meta/app.json.
"""
from __future__ import annotations

import json

import pandas as pd
import yaml
from shapely.geometry import Point, shape

from .paths import DATA, META, ROOT

FILE = ROOT / "config" / "areas.yml"

HEADER = """\
# The counties and places the area picker lists. Every county is here, with the cities, towns and CDPs inside it (by the
# place's interior point) under it. A line that is written out is listed; a line that is commented out is not, but the
# area still opens from its address (#type=place&id=...).
#
#   - To hide a place, comment out its line. To show it, remove the "#".
#   - To list a county, keep its `county:` line; comment it out to list only the county's places (as for Utah County).
#   - The name after each id is a comment, for reading; the ids are what count.
#
# `uv run python -m pipeline areas` rewrites this file from the registry, keeping what is listed now and adding any new
# area commented out. `uv run python -m pipeline export` checks it and passes it to the app.
"""


def _names() -> tuple[dict[str, str], dict[str, tuple[str, str | None]]]:
    """(county id -> name, place id -> (name, kind))."""
    g = pd.read_parquet(META / "geographies.parquet")
    counties = dict(zip(g[g.geo_type == "county"].geo_id, g[g.geo_type == "county"].geo_name))
    p = g[g.geo_type == "place"]
    places = {r.geo_id: (r.geo_name, None if pd.isna(r.kind) else r.kind) for r in p.itertuples()}
    return counties, places


def county_of() -> dict[str, str]:
    """Place id -> id of the county that holds the place's interior point (the shapes the app draws, so the app and this agree)."""
    fc = json.loads((DATA / "web" / "county.geojson").read_text(encoding="utf-8"))
    polys = [(f["properties"]["id"], shape(f["geometry"])) for f in fc["features"]]
    pts = pd.read_parquet(META / "centroids.parquet")
    out: dict[str, str] = {}
    for r in pts[pts.geo_type == "place"].itertuples():
        if r.geo_id.startswith("other"):
            continue
        hit = [i for i, poly in polys if poly.contains(Point(r.lon, r.lat))]
        if hit:
            out[r.geo_id] = hit[0]
    return out


def parse(text: str) -> tuple[dict[str, dict], set[str]]:
    """The file's blocks (county name -> {"county": id or None, "places": [ids]}) and every id named, as written."""
    doc = yaml.safe_load(text) or {}
    blocks: dict[str, dict] = {}
    for name, body in doc.items():
        body = body or {}
        blocks[str(name)] = {"county": None if body.get("county") is None else str(body["county"]),
                             "places": [str(i) for i in body.get("places") or []]}
    return blocks, {i for b in blocks.values() for i in ([b["county"]] if b["county"] else []) + b["places"]}


def listed(text: str | None = None) -> dict[str, list[str]]:
    """What the app lists: {"counties": [...], "places": [...]} (ids, sorted)."""
    blocks, _ = parse(FILE.read_text(encoding="utf-8") if text is None else text)
    return {"counties": sorted(b["county"] for b in blocks.values() if b["county"]),
            "places": sorted(i for b in blocks.values() for i in b["places"])}


def render(counties: dict[str, str], places: dict[str, tuple[str, str | None]], home: dict[str, str],
           on_counties: set[str], on_places: set[str]) -> str:
    """The file's text: every county and place, the ones in on_counties and on_places written out and the rest commented out."""
    by_county: dict[str, list[str]] = {c: [] for c in counties}
    for pid, cid in home.items():
        if pid in places:
            by_county[cid].append(pid)
    lines = [HEADER]
    for cid in sorted(counties, key=counties.get):
        lines.append(f"{counties[cid]}:")
        lines.append(f'  {"" if cid in on_counties else "# "}county: "{cid}"')
        lines.append("  places:" if by_county[cid] else "  places: []")
        for pid in sorted(by_county[cid], key=lambda i: places[i][0]):
            name, kind = places[pid]
            label = name if kind in (None, "city") else f"{name} ({kind})"
            lines.append(f'    {"" if pid in on_places else "# "}- "{pid}"  # {label}')
        lines.append("")
    return "\n".join(lines)


def run(refresh: bool = False) -> None:
    """Write config/areas.yml from the registry, keeping what the current file lists. The first time (no file) every county and place
    inside the counties in config app.listed is listed, as the picker did before this file."""
    counties, places = _names()
    home = county_of()
    if FILE.exists():
        now = listed()
        on_counties, on_places = set(now["counties"]), set(now["places"])
    else:
        raise SystemExit(f"{FILE} does not exist: create it from the picker's current list first (see docs/EXTENDING.md).")
    FILE.write_text(render(counties, places, home, on_counties, on_places), encoding="utf-8", newline="\n")
    print(f"areas: {len(counties)} counties and {len(places)} places; {len(on_counties)} counties and {len(on_places)} places listed")


def check(text: str | None = None) -> None:
    """Stop on a county or place that is not there, a block whose name is not its county's, or a place under the wrong county."""
    counties, places = _names()
    name_to_id = {n: i for i, n in counties.items()}
    home = county_of()
    blocks, _ = parse(FILE.read_text(encoding="utf-8") if text is None else text)
    bad: list[str] = []
    for name, b in blocks.items():
        cid = name_to_id.get(name)
        if cid is None:
            bad.append(f"{name!r} is not a county's name")
            continue
        if b["county"] is not None and b["county"] != cid:
            bad.append(f"{name}: county {b['county']} is {counties.get(b['county'], 'not a county')}")
        for pid in b["places"]:
            if pid not in places:
                bad.append(f"{name}: {pid} is not a place")
            elif home.get(pid) != cid:
                bad.append(f"{name}: {places[pid][0]} ({pid}) lies in {counties.get(home.get(pid), 'no county')}")
    if bad:
        raise ValueError("config/areas.yml: " + "; ".join(bad))
