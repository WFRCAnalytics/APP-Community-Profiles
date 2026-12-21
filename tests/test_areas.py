"""config/areas.yml: the counties and places the picker lists. Commented-out lines are left out; the file is checked against the registry."""
import pytest

from pipeline import areas

TEXT = """\
Davis County:
  county: "49011"
  places:
    - "4943660"  # Layton
    # - "4900001"  # left out
Utah County:
  # county: "49049"
  places:
    - "4962470"  # Provo
Beaver County:
  # county: "49001"
  places:
    # - "4904060"  # Beaver
"""


def test_listed_reads_only_the_lines_that_are_written_out():
    assert areas.listed(TEXT) == {"counties": ["49011"], "places": ["4943660", "4962470"]}


def test_a_county_can_be_left_out_while_its_places_are_listed():
    blocks, ids = areas.parse(TEXT)
    assert blocks["Utah County"]["county"] is None and blocks["Utah County"]["places"] == ["4962470"]
    assert "49049" not in ids and blocks["Beaver County"]["places"] == []


def test_render_comments_out_what_is_not_listed_and_round_trips():
    counties = {"49011": "Davis County", "49049": "Utah County"}
    places = {"4943660": ("Layton", "city"), "4962470": ("Provo", "city"), "4928810": ("Genola", "town")}
    home = {"4943660": "49011", "4962470": "49049", "4928810": "49049"}
    text = areas.render(counties, places, home, {"49011"}, {"4943660", "4962470"})
    assert '# - "4928810"  # Genola (town)' in text and '# county: "49049"' in text
    assert areas.listed(text) == {"counties": ["49011"], "places": ["4943660", "4962470"]}


@pytest.mark.parametrize("text", [
    'Nowhere County:\n  county: "49999"\n  places: []\n',                      # not a county's name
    'Davis County:\n  county: "49049"\n  places: []\n',                         # the wrong county id
    'Davis County:\n  county: "49011"\n  places:\n    - "9999999"\n',          # not a place
    'Davis County:\n  county: "49011"\n  places:\n    - "4962470"\n',          # Provo lies in Utah County
])
def test_check_stops_on_a_wrong_county_or_place(text):
    with pytest.raises(ValueError, match="areas.yml"):
        areas.check(text)
