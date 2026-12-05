"""Assembles index.html: src.html with data.json, the two WFRC logos and the before-and-after screenshots inlined
(the artifact is one self-contained page).

Run from the repo root after extract.py:
    .venv/Scripts/python.exe -I prototype/ui-polish/extract.py "D:/GitHub/APP-Community-Profiles"
    .venv/Scripts/python.exe -I prototype/ui-polish/build.py
before.cjs takes ba/before-*.jpg from the running app; check.cjs takes ba/after-*.jpg from this page. Build, run
check.cjs, then build again so the proposal shows the latest after shots.
"""
import base64
import json
import pathlib

h = pathlib.Path(__file__).parent
logos = pathlib.Path(__file__).resolve().parents[2] / "web" / "src" / "assets"
s = (h / "src.html").read_text(encoding="utf-8")
# "</" inside the inlined JSON would end its <script> element early.
d = (h / "data.json").read_text(encoding="utf-8").replace("</", r"<\/")
shots = {p.stem: "data:image/jpeg;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((h / "ba").glob("*.jpg"))}
for key, name in (("__LOGO_C__", "wfrc-color.png"), ("__LOGO_W__", "wfrc-white.png")):
    s = s.replace(key, base64.b64encode((logos / name).read_bytes()).decode())
s = s.replace("__SHOTS__", json.dumps(shots)).replace("__DATA__", d)
(h / "index.html").write_text(s, encoding="utf-8")
print((h / "index.html").stat().st_size // 1024, "KB,", len(shots), "shots")
