// Assembles the report: runs the curated plan against a frozen view, and returns pages of plain data for Doc.tsx to lay out.
import { geojson } from "../lib/data";
import { datasets, type Dataset } from "../lib/registry";
import { INDICATORS } from "../lib/indicators";
import { PAGES, SOURCES, type GridPageDef } from "./plan";
import { SECTIONS } from "./sections";
import {
  EMPTY_TEXT, MAPS, empty, loadFlows, lodesTrend, loadIndicatorRows, loadMap, loadTiles, mapBases, tractYear,
  type Ctx, type IndicatorRow, type Orientation, type Panel, type Tile,
} from "./model";

type Feature = GeoJSON.Feature<GeoJSON.Geometry, any>;

export interface GridPage { type: "grid"; id: string; section: string; kicker: string; title: string; tiles: Tile[]; panels: Panel[] }
export interface TablePage { type: "table"; id: string; section: string; title: string; rows: ({ group: string } | IndicatorRow)[]; part: number; parts: number }
export type Page = GridPage | TablePage;

export interface ReportModel {
  ctx: Ctx;
  orientation: Orientation;
  generated: string;
  coverTiles: Tile[];
  /** The cover's area plate: the area, its neighbours of the same kind, the compared area, and the state. */
  locator: { state: Feature | null; area: Feature | null; cmp: Feature | null; neighbours: Feature[]; counties: Feature[] };
  /** The sections in the order chosen, for the contents. */
  sections: string[];
  /** The datasets the report draws on (config/sources.yml), for the contents page's list of sources. */
  sources: Dataset[];
  pages: Page[];
  mapYear: number;
}

/** `sections` are the ids of SECTIONS in the order the reader chose; all of them when omitted. */
export interface BuildOptions { orientation: Orientation; sections?: string[]; progress?: (done: number, total: number, label: string) => void }

const aborted = (ctx: Ctx) => { if (ctx.signal?.aborted) throw new DOMException("Report cancelled", "AbortError"); };
const lost = (what: string, e: unknown) => { console.error(`report: ${what}`, e); return empty("Could not load this panel."); };

/** Rows of the appendix table that fit on a page of the given height (header, footer and title block excluded). */
export const COVER_TILES = ["pop", "proj:pop", "median_income", "poverty", "median_value", "bachelors"];

export const tableRowsPerPage = (orientation: Orientation) => (orientation === "portrait" ? 41 : 29);

export async function buildReport(ctx: Ctx, { orientation, sections, progress }: BuildOptions): Promise<ReportModel> {
  const order = (sections ?? SECTIONS.map((x) => x.id)).filter((id) => SECTIONS.some((x) => x.id === id));
  const total = order.length + 2;
  let done = 0;
  const tick = (label: string) => progress?.(Math.min(++done, total), total, label);
  const pages: Page[] = [];

  const grid = async (def: GridPageDef) => {
    const [tiles, panels] = await Promise.all([
      def.tiles ? loadTiles(ctx, def.tiles.ids, def.tiles.jobs).catch((e) => { console.error("report: tiles", e); return [] as Tile[]; }) : Promise.resolve([] as Tile[]),
      Promise.all(def.panels.map(async (first): Promise<Panel> => {
        let p = first;
        let data = await p.load(ctx).catch((e) => lost(p.title, e));
        if (data.kind === "empty" && first.instead) { p = first.instead; data = await p.load(ctx).catch((e) => lost(p.title, e)); }
        const note = [p.note, data.kind === "line" ? data.note : undefined, SOURCES[p.source ?? "acs"](ctx)].filter(Boolean).join(" ");
        return { title: data.kind === "line" && data.title ? data.title : p.title, note, span: p.span, data };
      })),
    ]);
    pages.push({ type: "grid", id: def.id, section: def.section, kicker: def.kicker, title: def.title, tiles, panels });
  };

  // Commute flows (areas with LODES origin-destination data).
  const flows = async () => {
    const flow = await loadFlows(ctx).catch((e) => { console.error("report: flows", e); return null; });
    if (!flow) return;
    const summary = flow.map.kind === "flowsum";
    // A mapped area gets a big map; one too large to map gets the two-bar diagram in a single row, and the jobs and workers series fill the rest.
    const span: Panel["span"] = summary ? { portrait: [2, 1], landscape: [2, 1] } : { portrait: [2, 2], landscape: [2, 2] };
    const lodesNote = (what: string) => `${what} Source: LEHD LODES8, ${ctx.lodes}.`;
    const extra: Panel[] = summary
      ? await Promise.all([
          lodesTrend("wac")(ctx).catch((e) => lost("jobs", e)).then((data): Panel => ({ title: "Jobs located here over time", note: lodesNote("Jobs by place of work, all jobs."), data })),
          lodesTrend("rac")(ctx).catch((e) => lost("workers", e)).then((data): Panel => ({ title: "Resident workers over time", note: lodesNote("Workers by place of residence, all jobs."), data })),
        ])
      : [];
    const only = ctx.cmp ? ` ${ctx.sel.label} only.` : "";
    pages.push({
      type: "grid", id: "commute-flows", section: "Commute", kicker: "Commute", title: "Where people commute", tiles: flow.tiles,
      panels: [
        { title: "Commute flows", span, note: summary
          ? lodesNote(`Where ${ctx.sel.label}'s resident workers have their jobs, and who holds the jobs located there.`)
          : lodesNote(`Each flow runs from where workers live to where they work, with an arrow at the job end; colour and thickness show the number of jobs.`), data: flow.map },
        { title: "Commute balance", note: lodesNote(`Jobs: residents who work in each area (left) and workers who live there and work here (right), top 8.${only}`), data: flow.byArea },
        { title: "Commute mix", note: lodesNote(`Share of each group's jobs by worker earnings, industry class and age: residents who work elsewhere (commute out), people who live and work here, and workers who live elsewhere (commute in).${only}`), data: flow.mix },
        ...extra,
      ],
    });
  };

  // Tract maps: one set per area shown, classed on shared breaks so two areas compare fairly.
  const my = tractYear(ctx);
  const maps = async () => {
    const bases = await mapBases(ctx).catch((e) => { console.error("report: map geometry", e); return []; });
    const loaded = bases.length ? await Promise.all(MAPS.map((def) => loadMap(ctx, bases, def).catch((e) => { console.error("report: map", def.id, e); return bases.map((base) => ({ base, data: empty(EMPTY_TEXT) })); }))) : [];
    const mapNote = `Census tracts, ${my - 4}–${my} ACS${my === ctx.v ? "" : " (newest tracts)"}. Same classes on every map.`;
    bases.forEach((base, bi) => {
      for (let i = 0; i < MAPS.length; i += 6) {
        const slice = MAPS.slice(i, i + 6);
        pages.push({
          type: "grid", id: `maps-${bi}-${i / 6}`, section: "Maps", kicker: "Maps", title: `${base.label}: neighborhoods`, tiles: [],
          panels: slice.map((def, j): Panel => {
            const data = loaded[i + j]?.[bi]?.data ?? empty();
            if (data.kind === "map") data.uid = `${bi}-${i + j}`;
            return { title: def.title, note: mapNote, data };
          }),
        });
      }
    });
  };

  // Appendix: every indicator, as a table.
  const table = async () => {
    const rows = await loadIndicatorRows(ctx, INDICATORS);
    // Rows are dealt onto pages by hand (not left to wrap), so the contents can name exact page numbers. A group heading is never
    // the last row on a page, and a group that continues onto the next page repeats its heading.
    const per = tableRowsPerPage(orientation);
    const chunks: (IndicatorRow | { group: string })[][] = [[]];
    let group = "";
    for (const r of rows) {
      let cur = chunks[chunks.length - 1];
      const heading = r.group !== group;
      if (cur.length + (heading ? 2 : 1) > per) { cur = []; chunks.push(cur); if (!heading) cur.push({ group: r.group }); }
      if (heading) { group = r.group; cur.push({ group }); }
      cur.push(r);
    }
    chunks.forEach((rowsOnPage, p) => pages.push({ type: "table", id: `indicators-${p}`, section: "Appendix", title: "Indicators", rows: rowsOnPage, part: p + 1, parts: chunks.length }));
  };

  // The cover's key figures: one across every topic (people, income, housing, education, work, travel), so the brief's two pages
  // complement each other rather than repeat the overview's figures.
  const coverTiles = loadTiles(ctx, COVER_TILES).catch((e) => { console.error("report: cover tiles", e); return [] as Tile[]; });

  for (const id of order) {
    aborted(ctx);
    const def = PAGES.find((d) => d.id === id);
    const label = SECTIONS.find((x) => x.id === id)!.label;
    if (def) await grid(def);
    else if (id === "commute-flows") await flows();
    else if (id === "maps") await maps();
    else if (id === "indicators") await table();
    tick(label);
  }
  tick("Finishing");

  // Cover pieces.
  const [state, areas, cmpAreas, countyFc] = await Promise.all([
    geojson("state").catch(() => null),
    geojson(ctx.sel.type).catch(() => null),
    ctx.cmp ? geojson(ctx.cmp.type).catch(() => null) : null,
    geojson("county").catch(() => null),
  ]);
  // The datasets behind the report, in the order a reader meets them, from the registry the app's Sources panel uses.
  const SOURCE_IDS = ["acs", "gpi-estimates", "pep", "gpi-projections", "wfrc-progress", "wfrc-projections", "wfrc-hui", "bea", "lodes", "qcew", "wfrc-boundaries"];
  const reg = await datasets().catch(() => new Map<string, Dataset>());
  const sources = SOURCE_IDS.map((id) => reg.get(id)).filter((d): d is Dataset => !!d);
  const pick = (fc: GeoJSON.FeatureCollection | null, id: string): Feature | null => fc?.features.find((f: Feature) => f.properties.id === id) ?? null;

  return {
    ctx, orientation, generated: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    coverTiles: await coverTiles,
    locator: {
      state: state?.features?.[0] ?? null, area: pick(areas, ctx.sel.id), cmp: ctx.cmp ? pick(cmpAreas, ctx.cmp.id) : null,
      // As on the app's plate: neighbours of the same kind, without the catch-all "rest of" areas or anything too fine to read.
      // Every county in the state, for the cover's locator atlas.
      counties: (countyFc?.features ?? []) as Feature[],
      neighbours: ["place", "county", "fws", "center"].includes(ctx.sel.type) ? (areas?.features ?? []).filter((f: Feature) => f.properties.id !== ctx.sel.id && !String(f.properties.id).startsWith("other")) : [],
    },
    sections: order, sources,
    pages, mapYear: my,
  };
}
