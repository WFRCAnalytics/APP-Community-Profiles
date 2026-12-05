"""Writes data.json for the header prototype: the Utah outline (for the area icon), Layton and Kaysville, the other Davis
County places and Layton's contour rings (reused from prototype/ui-polish/data.json), rounded to 5 decimals.

Run from the repo root:  .venv/Scripts/python.exe -I prototype/header/extract.py
"""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parents[2]
web = root / "data" / "web"
ui = json.loads((root / "prototype" / "ui-polish" / "data.json").read_text(encoding="utf-8"))


def rnd(g):
    if isinstance(g, list):
        return [rnd(x) for x in g]
    return round(g, 5)


def geom(fc, gid):
    for f in fc["features"]:
        if f["properties"].get("id") == gid:
            return f["geometry"]
    raise KeyError(gid)


state = json.loads((web / "state.geojson").read_text(encoding="utf-8"))["features"][0]["geometry"]
places = json.loads((web / "place.geojson").read_text(encoding="utf-8"))


def thin(ring, step):
    return ring[::step] + [ring[0]]


# Utah needs only its corners at icon size.
st = state["coordinates"] if state["type"] == "Polygon" else max(state["coordinates"], key=lambda p: len(p[0]))
out = {
    "state": [rnd(thin(st[0], max(1, len(st[0]) // 120)))],
    "sel": rnd(geom(places, "4943660")["coordinates"]), "selType": geom(places, "4943660")["type"],
    "cmp": rnd(geom(places, "4940360")["coordinates"]), "cmpType": geom(places, "4940360")["type"],
    "places": [{"t": p["g"]["type"], "c": rnd(p["g"]["coordinates"]), "n": ui["names"].get(p["id"], "")} for p in ui["loc"]["places"] if p["id"] not in ("4943660", "4940360")],
    "rings": [rnd(r["coordinates"]) for r in ui["loc"]["rings"]],
    "county": rnd(ui["loc"]["county"]["coordinates"]),
}
(pathlib.Path(__file__).parent / "data.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print(len(json.dumps(out)) // 1024, "KB")
