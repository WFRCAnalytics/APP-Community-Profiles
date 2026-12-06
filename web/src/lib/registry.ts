// The datasets the app is built from (config/sources.yml, written to data/meta/sources.json by `profiles sources`): each with its
// publisher and the links a reader follows to the original. The Sources panel lists the links for the datasets an entry draws on.
import { dataUrl } from "./db";
import type { Source } from "./sources";

export interface Dataset { id: string; title: string; publisher: string; links?: { label: string; url: string }[] }

let cache: Promise<Map<string, Dataset>> | null = null;
export function datasets(): Promise<Map<string, Dataset>> {
  cache ??= fetch(dataUrl("meta/sources.json")).then((r) => r.json()).then((xs: Dataset[]) => new Map(xs.map((d) => [d.id, d])))
    .catch((e) => { cache = null; throw e; });
  return cache;
}

/** The registry ids behind a source: its dataset, any projection it carries, and for areas WFRC builds from block groups, their
 *  boundaries. (ACS tables are linked one by one in the panel, so the ACS itself adds no link here.) */
export function datasetIds(s: Source, custom: boolean): string[] {
  const own: Record<string, string[]> = {
    acs: ["acs", ...(custom ? ["wfrc-boundaries"] : [])],
    pep: ["gpi-estimates", "pep"], gpi: ["gpi-projections"], bea: ["bea"], hui: ["wfrc-hui"], lodes: ["lodes"], qcew: ["qcew"], wfrc: ["wfrc-progress"],
  };
  const proj = !s.projection ? [] : s.projectionBy === "gpi" ? ["gpi-projections"] : s.projectionBy === "both" ? ["gpi-projections", "wfrc-projections"] : ["wfrc-projections"];
  return [...new Set([...(own[s.kind] ?? []), ...proj])];
}

// ---- data.census.gov links for one table, year and area -------------------------------------------------------------------

import { areaCounties, type Ref } from "./data";
import type { Db } from "./db";
import { site } from "./site";

// Census geography codes as data.census.gov takes them in `g`: state, county, place, tract.
const PREFIX: Record<string, string> = { state: "0400000US", county: "0500000US", place: "1600000US", tract: "1400000US" };

/** The `g` value for the areas shown: each Census area by its own code; an area WFRC builds from whole counties (the region,
 *  Morgan RPO) by those counties; one that cuts across counties (workshop areas, the MPO), by the state. */
export async function censusGeo(db: Db, refs: Ref[]): Promise<string> {
  const codes: string[] = [];
  for (const r of refs) {
    if (PREFIX[r.type]) { codes.push(PREFIX[r.type] + r.id); continue; }
    const counties = await areaCounties(db, r.id).catch(() => []);
    codes.push(...(counties.length ? counties.map((c) => PREFIX.county + c) : [PREFIX.state + site.state.fips]));
  }
  return [...new Set(codes)].join(",");
}

/** A detailed (B, C) or subject (S) table of the ACS 5-year estimates on data.census.gov, for one year and the given areas. */
export const acsTableUrl = (table: string, year: number, g = "") =>
  `https://data.census.gov/table/${table.startsWith("S") ? "ACSST5Y" : "ACSDT5Y"}${year}.${table}${g ? `?g=${g}` : ""}`;
