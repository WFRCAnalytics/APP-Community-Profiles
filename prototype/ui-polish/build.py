"""Assembles index.html: src.html with data.json and the two WFRC logos inlined (the artifact is one self-contained page).

Run from the repo root after extract.py:
    .venv/Scripts/python.exe -I prototype/ui-polish/extract.py "D:/GitHub/APP-Community-Profiles"
    .venv/Scripts/python.exe -I prototype/ui-polish/build.py
"""
import base64
import pathlib

h = pathlib.Path(__file__).parent
logos = pathlib.Path(__file__).resolve().parents[2] / "web" / "src" / "assets"
s = (h / "src.html").read_text(encoding="utf-8")
# "</" inside the inlined JSON would end its <script> element early.
d = (h / "data.json").read_text(encoding="utf-8").replace("</", r"<\/")
for key, name in (("__LOGO_C__", "wfrc-color.png"), ("__LOGO_W__", "wfrc-white.png")):
    s = s.replace(key, base64.b64encode((logos / name).read_bytes()).decode())
(h / "index.html").write_text(s.replace("__DATA__", d), encoding="utf-8")
print((h / "index.html").stat().st_size // 1024, "KB")
