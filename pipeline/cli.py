"""Command line entry point: `uv run profiles <command>`."""
from __future__ import annotations

import argparse

from dotenv import load_dotenv

from .paths import ROOT


def main(argv: list[str] | None = None) -> int:
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(prog="profiles", description="WFRC community profiles data pipeline")
    parser.add_argument("command", choices=["boundaries", "audit", "validate", "acs", "geographies", "crosswalk", "aggregate", "gpi", "pep", "hui", "bea", "lodes", "qcew", "wfrc", "progress", "projections", "centers", "county-measures", "qa", "export", "areas", "sources", "all"],
                        help="boundaries: snapshot ArcGIS boundaries; audit: compare with counties; "
                             "validate: check ACS tables; acs: pull ACS tables; geographies: build the "
                             "geography registry; crosswalk: Decennial block weights and block group shares; "
                             "aggregate: ACS tables for WFRC areas; gpi: Gardner Policy Institute estimates and projections from the workbooks in data/gpi; pep: annual population estimates (GPI first, Census for the rest); hui: WFRC housing unit inventory by area (after export); bea: BEA county employment 2001-2022 (final release); lodes: jobs, workers and commute flows; "
                             "qcew: county employment and wages by industry; wfrc: download WFRC open data; progress: Wasatch Choice progress measures; "
                             "projections: WFRC travel-model residents, households and jobs to 2050 (after export); centers: Wasatch Choice centers for the map; "
                             "county-measures: ACS labor force 20-64, part-time work and Gini for counties; "
                             "qa: crosswalk checks; export: web-ready map geometry; areas: rewrite config/areas.yml (the counties and places the picker lists) from the registry, keeping what is listed; sources: check local copies against config/sources.yml; all: everything")
    parser.add_argument("--refresh", action="store_true", help="ignore cached raw downloads and fetch again")
    args = parser.parse_args(argv)

    # Imported here so `--help` stays fast and a missing key only matters for stages that need it.
    from . import (
        acs,
        aggregate,
        areas,
        audit,
        bea,
        boundaries,
        centers,
        county_measures,
        crosswalk,
        export,
        geographies,
        gpi,
        hui,
        lodes,
        pep,
        progress,
        projections,
        qa,
        qcew,
        sources,
        wfrc,
    )

    con = None
    if args.command in ("boundaries", "all"):
        con = boundaries.run(args.refresh)
    if args.command in ("audit", "all"):
        audit.run(args.refresh, con)
    if args.command == "validate":
        acs.validate(args.refresh)
    if args.command in ("acs", "all"):
        acs.run(args.refresh)
    if args.command in ("geographies", "all"):
        geographies.run(args.refresh)
    if args.command in ("crosswalk", "all"):
        crosswalk.run(args.refresh)
    if args.command in ("aggregate", "all"):
        aggregate.run(args.refresh)
    if args.command in ("gpi", "all"):
        gpi.run(args.refresh)
    if args.command in ("pep", "all"):
        pep.run(args.refresh)
    if args.command in ("lodes", "all"):
        lodes.run(args.refresh)
    if args.command in ("qcew", "all"):
        qcew.run(args.refresh)
    if args.command == "wfrc":
        wfrc.run(args.refresh)
    if args.command in ("progress", "all"):
        progress.run(args.refresh)
    if args.command in ("export", "all"):
        export.run(args.refresh)
    if args.command in ("county-measures", "all"):
        county_measures.run(args.refresh)
    if args.command in ("centers", "all"):
        centers.run(args.refresh)
    if args.command in ("bea", "all"):
        bea.run(args.refresh)
    if args.command in ("hui", "all"):
        hui.run(args.refresh)
    if args.command in ("projections", "all"):
        projections.run(args.refresh)
    if args.command in ("qa", "all"):
        qa.run(args.refresh)
    if args.command == "areas":
        areas.run(args.refresh)
    if args.command in ("sources", "all"):
        sources.run(args.refresh)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
