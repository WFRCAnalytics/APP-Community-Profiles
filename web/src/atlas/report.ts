// The PDF profile from the atlas: the same document and poster as the main app's "Report" button (report/generate.ts), for the place
// selected in the atlas and its first compared place. The main app's data engine (DuckDB over the published parquet files) and the PDF
// code are loaded on the first request only, so the atlas starts as fast as before.
import { acsVintages, lodesYears, qcewYears, registry, type Geography } from "../lib/data";
import { openDb, type Db } from "../lib/db";
import { formatHash } from "../lib/hash";
import { loadSite, site } from "../lib/site";
import type { AreaRef } from "../lib/specs";

interface Engine { db: Db; byId: Map<string, Geography>; names: Map<string, string>; vintages: number[]; lodes: number; qcew: number }
let engine: Promise<Engine> | null = null;

function start(): Promise<Engine> {
  engine ??= (async () => {
    const db = await openDb();
    await loadSite();
    const [geos, vintages, ly, qy] = await Promise.all([registry(db), acsVintages(db), lodesYears(db), qcewYears(db)]);
    return { db, byId: new Map(geos.map((g) => [g.geo_id, g])), names: new Map(geos.map((g) => [g.geo_id, g.geo_name])), vintages, lodes: ly.at(-1) ?? 0, qcew: qy.at(-1) ?? 0 };
  })().catch((e) => { engine = null; throw e; });
  return engine;
}

const label = (g: Geography) => (g.geo_type === "state" ? site.state.name : site.region_labels[g.geo_id] ?? g.geo_name);
const ref = (g: Geography): AreaRef => ({ id: g.geo_id, type: g.geo_type, label: label(g) });

export interface ReportRequest { id: string; cmp?: string; orientation: "portrait" | "landscape"; format: "document" | "poster"; signal?: AbortSignal; progress: (done: number, total: number, label: string) => void }

export async function buildPdf(r: ReportRequest): Promise<{ blob: Blob; filename: string }> {
  r.progress(0, 1, "Loading the data engine");
  const e = await start();
  const g = e.byId.get(r.id);
  if (!g) throw new Error("This place is not in the profile data.");
  const c = r.cmp ? e.byId.get(r.cmp) : undefined;
  const refs = [ref(g), ...(c ? [ref(c)] : [])];
  const years = e.vintages.filter((v) => !refs.some((x) => site.custom_types.includes(x.type)) || v >= site.custom_since);
  const v = years.at(-1) ?? e.vintages.at(-1) ?? 0;
  const base = new URL("./", location.href).href;
  const url = `${base}${formatHash({ type: g.geo_type, id: g.geo_id, cmp: c?.geo_id ?? "", v })}`;
  const { generateReport } = await import("../report/generate");
  return generateReport({
    db: e.db, sel: refs[0], cmp: refs[1], refs, v, years, latestVintage: e.vintages.at(-1) ?? v,
    lodes: Math.min(v, e.lodes), qcew: Math.min(v, e.qcew), acs: `${v - 4}–${v} American Community Survey`, names: e.names,
    state: site.state, outsideId: site.outside_id, url, signal: r.signal,
  }, { orientation: r.orientation, format: r.format, progress: r.progress });
}
