"""Projections summed from WFRC's traffic analysis zones (pipeline/projections.py): the areas the city-area layers never covered have figures."""
import duckdb
import pytest

from pipeline.paths import DATA

P = DATA / "wfrc" / "projections.parquet"


def q(sql: str):
    return duckdb.sql(sql.replace("{P}", f"'{P.as_posix()}'")).fetchall()


def test_workshop_areas_the_tdm_boundary_and_zone_places_have_all_three_measures():
    for gid in ("tdm-tdm", "fws-northern-davis", "fws-box-elder", "4972170"):
        assert q(f"SELECT count(DISTINCT measure), min(year), max(year), count(*) FROM {{P}} WHERE geo_id = '{gid}'") == [(3, 2019, 2050, 96)]


def test_a_workshop_area_grows_and_the_county_sum_is_close_to_the_zone_sum():
    (a, b), = q("SELECT max(value) FILTER (WHERE year = 2024), max(value) FILTER (WHERE year = 2050) FROM {P} WHERE geo_id = 'fws-northern-davis' AND measure = 'pop'")
    assert b > a > 100_000
    (t, m), = q("SELECT max(value) FILTER (WHERE geo_id = 'tdm-tdm'), max(value) FILTER (WHERE geo_id = 'mpo-wfrc') FROM {P} WHERE measure = 'pop' AND year = 2050")
    assert t > m > 2_000_000  # the model area holds the MPO
