"""Assembles index.html: src.html with data.json and the white WFRC logo inlined (the artifact is one self-contained page).

Run from the repo root after extract.py:  .venv/Scripts/python.exe -I prototype/header/build.py
"""
import base64
import pathlib

h = pathlib.Path(__file__).parent
logo = pathlib.Path(__file__).resolve().parents[2] / "web" / "src" / "assets" / "wfrc-white.png"
s = (h / "src.html").read_text(encoding="utf-8")
d = (h / "data.json").read_text(encoding="utf-8").replace("</", r"<\/")
s = s.replace("__LOGO_W__", base64.b64encode(logo.read_bytes()).decode()).replace("__DATA__", d)
(h / "index.html").write_text(s, encoding="utf-8")
print((h / "index.html").stat().st_size // 1024, "KB")
