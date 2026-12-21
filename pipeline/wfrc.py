"""WFRC open data used by the atlas, downloaded from WFRC's ArcGIS Online organization into raw/wfrc/.

- a7274c, layer 0: regional progress measures by GeoName (access to opportunities, walk access, centers,
  H+T cost, population and household projections);
- Taxable_Sales, layer 0: Utah State Tax Commission taxable sales by city and supersector, summed per fiscal year;
- WCV_Centers_and_Regional_Land_Uses, layer 0: Wasatch Choice centers and districts;
- Final_2023_RTP_Projects, layer 1: 2023 RTP project lines;
- Population_, Household_ and All_Jobs_Projections_TAZ_RTP_2023: travel demand model projections by traffic analysis zone, 2019-2050
  (9,815 zones statewide; the polygons come with the population layer only, the other two are matched by TAZID). WFRC's city-area layers
  of the same names are these zones summed by CityArea (they agree to the decimal), so they are not downloaded.
"""
from __future__ import annotations

import json
import time

import requests

from .paths import RAW

BASE = "https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services"
OUT = RAW / "wfrc"
SALES_YEARS = range(2015, 2026)  # fiscal years by End_Year; 2014 comes from Start_Year of the first file


def _get(url: str, params: dict) -> dict:
    last = ""
    for attempt in range(4):
        try:
            r = requests.get(url, params=params, timeout=300)
            if r.status_code == 200:
                d = r.json()
                if "error" not in d:
                    return d
                last = str(d["error"])
            else:
                last = f"HTTP {r.status_code}"
        except requests.RequestException as e:
            last = str(e)
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"{url}: {last}")


def _features(service: str, layer: int, params: dict) -> dict:
    """All features of a query, paging past the service's record limit."""
    url = f"{BASE}/{service}/FeatureServer/{layer}/query"
    out, off = None, 0
    while True:
        d = _get(url, {**params, "resultOffset": off, "resultRecordCount": 2000})
        if out is None:
            out = d
        else:
            out["features"] += d["features"]
        n = len(d.get("features", []))
        if n < 2000 and not d.get("exceededTransferLimit") and not d.get("properties", {}).get("exceededTransferLimit"):
            return out
        off += n


def _save(name: str, fetch, refresh: bool) -> None:
    path = OUT / name
    if path.exists() and not refresh:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(fetch()), encoding="utf-8")
    print(f"  wfrc: {name}")


def _sales(where: str, field: str) -> dict:
    return _get(f"{BASE}/Taxable_Sales/FeatureServer/0/query", {
        "where": f"{where} AND Supersector<>'Exclude' AND Supersector<>''",
        "groupByFieldsForStatistics": "City,Supersector",
        "outStatistics": json.dumps([{"statisticType": "sum", "onStatisticField": field, "outStatisticFieldName": "v"}]),
        "f": "json"})


def run(refresh: bool = False) -> None:
    geo = {"where": "1=1", "outFields": "*", "outSR": "4326", "geometryPrecision": "5", "f": "geojson"}
    _save("progress.json", lambda: _features("a7274c", 0, {"where": "1=1", "outFields": "*", "returnGeometry": "false", "f": "json"}), refresh)
    _save("sales_2014.json", lambda: _sales("Start_Year=2014", "Start_Value"), refresh)
    for y in SALES_YEARS:
        _save(f"sales_{y}.json", lambda y=y: _sales(f"End_Year={y}", "End_Value"), refresh)
    _save("centers.geojson", lambda: _features("WCV_Centers_and_Regional_Land_Uses", 0, {**geo, "maxAllowableOffset": "0.0002"}), refresh)
    _save("rtp_lines.geojson", lambda: _features("Final_2023_RTP_Projects", 1, {**geo, "maxAllowableOffset": "0.0003"}), refresh)
    taz = {"where": "1=1", "outFields": "TAZID,CityArea,CO_TAZID,CO_NAME,RELEASE,SECategory," + ",".join(f"YEAR{y}" for y in range(2019, 2051)),
           "outSR": "4326", "geometryPrecision": "5", "maxAllowableOffset": "0.0005", "f": "geojson"}
    _save("taz_population.geojson", lambda: _features("Population_Projections_TAZ_RTP_2023", 0, {**taz, "returnGeometry": "true"}), refresh)
    _save("taz_households.geojson", lambda: _features("Household_Projections_TAZ_RTP_2023", 0, {**taz, "returnGeometry": "false"}), refresh)
    _save("taz_jobs.geojson", lambda: _features("All_Jobs_Projections_TAZ_RTP_2023", 0, {**taz, "returnGeometry": "false"}), refresh)
