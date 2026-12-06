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
    pep: ["gpi-estimates", "pep"], bea: ["bea"], hui: ["wfrc-hui"], lodes: ["lodes"], qcew: ["qcew"], wfrc: ["wfrc-progress"],
  };
  const proj = !s.projection ? [] : s.projectionBy === "gpi" ? ["gpi-projections"] : s.projectionBy === "both" ? ["gpi-projections", "wfrc-projections"] : ["wfrc-projections"];
  return [...new Set([...(own[s.kind] ?? []), ...proj])];
}
