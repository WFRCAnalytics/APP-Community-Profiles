"""Assemble the atlas prototype into one HTML file with its data inline.

    uv run python prototype/atlas/build.py            # data from data/web/atlas (built by `uv run profiles atlas`)

Writes, into prototype/atlas/dist/ (gitignored):
- atlas.html: the page as published to a claude.ai artifact (no <html>/<head>, the host wraps it);
- index.html: the same page wrapped in a full document, for local testing with the scripts in tests/.
"""
from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "web" / "atlas"
OUT = HERE / "dist"


def main() -> None:
    shell = (HERE / "shell.html").read_text(encoding="utf-8")
    app = (HERE / "app.js").read_text(encoding="utf-8")
    data = (DATA / "data.json").read_text(encoding="utf-8").replace("</", "<\\/")
    geo = (DATA / "geo.json").read_text(encoding="utf-8").replace("</", "<\\/")
    inline = (f'<script type="application/json" id="cp-data">{data}</script>\n'
              f'<script type="application/json" id="cp-geo">{geo}</script>\n')
    marker = '<script src="https://cdnjs'
    if marker not in shell:
        raise SystemExit("shell.html no longer loads its libraries from cdnjs; update build.py")
    page = shell.replace(marker, inline + marker, 1) + f"<script>\n{app}\n</script>\n"
    OUT.mkdir(exist_ok=True)
    (OUT / "atlas.html").write_text(page, encoding="utf-8")
    doc = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'
           + page + "</body></html>")
    (OUT / "index.html").write_text(doc, encoding="utf-8")
    print(f"wrote {OUT / 'atlas.html'} ({len(page) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
