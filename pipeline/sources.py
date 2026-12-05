"""The source registry (config/sources.yml): checks that each dataset's local copy is present and writes the list, with that check,
to data/meta/sources.json, which the app reads for its Sources page and panel. A missing copy is listed with the command that
downloads it again from the recorded addresses."""
from __future__ import annotations

import json

import yaml

from .paths import META, ROOT
from .util import write_if_changed


def run(refresh: bool = False) -> None:
    reg = yaml.safe_load((ROOT / "config" / "sources.yml").read_text(encoding="utf-8"))["sources"]
    missing = []
    for s in reg:
        here = list(ROOT.glob(s["local"].rstrip("/"))) if any(c in s["local"] for c in "*?") else [ROOT / s["local"]]
        s["local_present"] = bool(here) and all(p.exists() for p in here)
        if not s["local_present"]:
            missing.append(f"{s['id']}: {s['local']} (uv run profiles {s['step']} --refresh)")
    write_if_changed(META / "sources.json", (json.dumps(reg, indent=2) + "\n").encode("utf-8"))
    print(f"sources: {len(reg)} datasets" + (f"; local copies missing: {missing}" if missing else ", every local copy present"))
