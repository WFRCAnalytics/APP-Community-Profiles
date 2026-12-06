// Wasatch Choice progress measures (WFRC's progress-measure layer, ArcGIS item a7274c), built by `profiles progress` into
// data/wfrc/progress.parquet. They lead each thematic tab and make up the summary on the overview.
import { dataUrl, sql, type Db } from "./db";
import { fmtCompact, fmtInt, fmtMoney, fmtPct } from "./format";

export type Point = { x: number; y: number };
export interface Measure {
  id: string;
  label: string;
  fmt: (v: number) => string;
  // "now": the value for the year shown, with 2050 beside it. "2050": the 2050 projection, with the change from the year shown.
  lead: "now" | "2050";
  fields: string;
  note: string;
}

const M = (id: string, label: string, fmt: Measure["fmt"], lead: Measure["lead"], fields: string, note: string): Measure => ({ id, label, fmt, lead, fields, note });
export const MEASURES: Record<string, Measure> = Object.fromEntries([
  M("pop", "Residents in 2050", fmtInt, "2050", "pop_proj_*", "Projected residents from WFRC's travel demand model, 2019 to 2050."),
  M("hh", "Households in 2050", fmtInt, "2050", "hh_proj_*", "Projected households from WFRC's travel demand model, 2019 to 2050."),
  M("ht_share", "Housing and transportation cost", (v) => fmtPct(v, 0), "now", "HPLUST_*", "Housing plus transportation cost as a share of income, 2019 to 2024."),
  M("h_cost", "Housing cost a month", fmtMoney, "now", "HCOST_*", "Typical monthly housing cost, 2019 to 2024."),
  M("t_cost", "Transportation cost a month", fmtMoney, "now", "TCOST_*", "Typical monthly transportation cost, 2019 to 2024."),
  M("jobs_auto", "Jobs reachable by car", fmtCompact, "now", "weighted_ato_jobauto_CY, _FY1, _FY2, _FY3", "Jobs within a typical commute by car, nearer jobs weighted more; 2023 and the RTP phase years 2032, 2042 and 2050."),
  M("jobs_transit", "Jobs reachable by transit", fmtCompact, "now", "weighted_ato_jobtransit_CY, _FY1, _FY2, _FY3", "Jobs within a typical commute by transit, nearer jobs weighted more; 2023 and the RTP phase years 2032, 2042 and 2050."),
  M("walk_transit", "Households near frequent transit", (v) => fmtPct(v, 0), "now", "hh_20min_walk_transit_* / hh_proj_*", "Share of households within a 20-minute walk of frequent transit."),
  M("walk_parks", "Households near a park", (v) => fmtPct(v, 0), "now", "hh_10min_walk_parks_* / hh_proj_*", "Share of households within a 10-minute walk of a park."),
  M("walk_trails", "Households near a trail", (v) => fmtPct(v, 0), "now", "hh_10min_walk_trail_* / hh_proj_*", "Share of households within a 10-minute walk of a trail."),
  M("pop_centers", "Residents in centers", (v) => fmtPct(v, 0), "now", "pop_within_centers_* / pop_proj_*", "Share of residents living in Wasatch Choice centers."),
  M("hhjob_centers", "Households and jobs in centers", (v) => fmtPct(v, 0), "now", "hhjob_wcc_pct_*", "Share of households and jobs in Wasatch Choice centers."),
].map((m) => [m.id, m]));

// The overview's groups, each leading to the tab it belongs to (none for the measures with no tab yet).
export const GROUPS: { label: string; tab?: string; sub?: string; ids: string[] }[] = [
  { label: "Growth", tab: "people", ids: ["pop", "hh"] },
  { label: "Housing costs", tab: "housing", sub: "affordability", ids: ["ht_share", "h_cost", "t_cost"] },
  { label: "Access to jobs", tab: "economy", ids: ["jobs_auto", "jobs_transit"] },
  { label: "Getting around", tab: "around", ids: ["walk_transit"] },
  { label: "Parks, trails and centers", ids: ["walk_parks", "walk_trails", "pop_centers", "hhjob_centers"] },
];

export const SOURCE = "WFRC Wasatch Choice progress measures (ArcGIS item a7274c)";

// WFRC publishes the measures for its model region, which is the MPO planning area, not the whole AOG (Tooele and Morgan counties
// are outside it). The AOG borrows the MPO's values, and says so.
export const STAND_IN: Record<string, { id: string; note: string }> = {
  "aog-wfrc": { id: "mpo-wfrc", note: "For the WFRC model region (the MPO planning area); Tooele and Morgan counties are outside it." },
};

let cache: Promise<Map<string, Map<string, Point[]>>> | null = null;
export function progressData(db: Db) {
  cache ??= sql<{ geo_id: string; measure: string; year: number; value: number }>(db,
    `SELECT geo_id, measure, year::INTEGER AS year, value FROM read_parquet('${dataUrl("wfrc/progress.parquet")}') ORDER BY geo_id, measure, year`)
    .then((rows) => {
      const out = new Map<string, Map<string, Point[]>>();
      for (const r of rows) {
        const a = out.get(r.geo_id) ?? out.set(r.geo_id, new Map()).get(r.geo_id)!;
        (a.get(r.measure) ?? a.set(r.measure, []).get(r.measure)!).push({ x: r.year, y: r.value });
      }
      return out;
    })
    .catch((e) => { cache = null; throw e; });
  return cache;
}

export const seriesFor = (all: Map<string, Map<string, Point[]>>, id: string, measure: string) =>
  all.get(id)?.get(measure) ?? all.get(STAND_IN[id]?.id ?? "")?.get(measure) ?? null;

// The point for the year shown: that year if the series has it, else the latest year before it, else the first.
export function at(s: Point[], year: number): Point {
  let p = s[0];
  for (const q of s) if (q.x <= year) p = q;
  return p;
}

// The headline value and its companion line for a measure, per its lead.
export function figure(m: Measure, s: Point[], year: number) {
  const now = at(s, year), end = s.at(-1)!;
  if (m.lead === "2050") {
    const chg = now.y ? end.y / now.y - 1 : null;
    return { value: m.fmt(end.y), year: end.x, meta: chg == null ? `from ${m.fmt(now.y)} in ${now.x}` : `${chg >= 0 ? "+" : ""}${(chg * 100).toFixed(0)}% from ${now.x}` };
  }
  return { value: m.fmt(now.y), year: now.x, meta: end.x > now.x ? `${now.x}; ${m.fmt(end.y)} in ${end.x}` : String(now.x) };
}
