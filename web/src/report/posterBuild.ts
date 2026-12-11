// The poster: one fixed page of the most important figures, charts and maps, on a 24 by 36 inch sheet. Like the document it is built
// from a frozen view with the same loaders; this file only says which ones, and where they sit.
import { SPECS } from "../lib/specs";
import {
  EMPTY_TEXT, MAPS, empty, growth, jobsBy, loadFlows, loadMap, loadTiles, mapBases, pyramid, rate, share, trend, vehicleBars,
  type Ctx, type Loader, type Orientation, type Panel, type Tile,
} from "./model";
import { geojson } from "../lib/data";
import { SOURCES, type Source } from "./plan";

type Feature = GeoJSON.Feature<GeoJSON.Geometry, any>;

/** The sheet, in points, and the design canvas the page is laid out on (the sheet is the canvas scaled by `ZOOM`). */
export const ZOOM = 2;
export const SHEET: Record<Orientation, { W: number; H: number }> = { portrait: { W: 1728, H: 2592 }, landscape: { W: 2592, H: 1728 } };
export const CANVAS: Record<Orientation, { W: number; H: number }> = {
  portrait: { W: SHEET.portrait.W / ZOOM, H: SHEET.portrait.H / ZOOM },
  landscape: { W: SHEET.landscape.W / ZOOM, H: SHEET.landscape.H / ZOOM },
};
export const GRID: Record<Orientation, { cols: number; rows: number }> = { portrait: { cols: 3, rows: 6 }, landscape: { cols: 6, rows: 3 } };

/** A panel in its place, with the topic it belongs to (a section of the document, for its colour and its label). */
export interface PosterCell { panel: Panel; col: number; row: number; cs: number; rs: number; topic: string }
export interface PosterModel {
  ctx: Ctx;
  orientation: Orientation;
  generated: string;
  tiles: Tile[];
  cells: PosterCell[];
  mapYear: number;
  /** The header's locator: the state's counties, the area lit and the compared area outlined (as on the document's cover). */
  locator: { state: Feature | null; area: Feature | null; cmp: Feature | null; neighbours: Feature[]; counties: Feature[] };
}

const TILES = ["pop", "households", "housing_units", "jobs", "median_age", "median_income", "poverty", "bachelors", "unemployment", "renters", "median_rent", "median_value"];

type Rect = [number, number, number, number];   // column, row, columns, rows
interface Slot { title: string; topic: string; note?: string; source?: Source; load: Loader; at: Partial<Record<Orientation, Rect>> }

// The fixed layout: where each panel sits in the 3 by 6 (portrait) or 6 by 3 (landscape) grid. The 2 by 2 block holds the live and work
// diagram, or four charts in its place for an area without commute data.
const SLOTS: Slot[] = [
  { title: "Age and sex", topic: "People", note: "Share of the population in each 5-year age group.", load: pyramid(), at: { portrait: [0, 0, 1, 2], landscape: [0, 0, 2, 2] } },
  { title: "Residents to 2065", topic: "People", source: "growth", load: growth("pop"), at: { portrait: [1, 0, 1, 1], landscape: [2, 0, 1, 1] } },
  { title: "Median household income", topic: "Income and poverty", load: trend("median_income"), at: { portrait: [2, 0, 1, 1], landscape: [3, 0, 1, 1] } },
  { title: "Race and Hispanic origin", topic: "People", load: share(SPECS.raceEthnicity, { sort: true, top: 6 }), at: { portrait: [1, 1, 1, 1], landscape: [4, 0, 1, 1] } },
  { title: "Own or rent", topic: "Households", load: share(SPECS.tenure), at: { portrait: [2, 1, 1, 1], landscape: [5, 0, 1, 1] } },
  { title: "Household income", topic: "Income and poverty", note: "Dollars of each year.", load: share(SPECS.income), at: { portrait: [0, 2, 1, 1], landscape: [5, 2, 1, 1] } },
  { title: "Jobs by industry", topic: "Jobs and economy", source: "lodes", note: "Share of jobs located here.", load: jobsBy("industry", { sort: true, top: 8 }), at: { portrait: [0, 3, 1, 1], landscape: [4, 2, 1, 1] } },
  { title: "How workers get to work", topic: "Commute", load: share(SPECS.commuteMode), at: { portrait: [0, 4, 1, 1], landscape: [0, 2, 1, 1] } },
  { title: "Educational attainment (25 and over)", topic: "Education", load: share(SPECS.education), at: { portrait: [0, 5, 1, 1], landscape: [1, 2, 1, 1] } },
];
// Shown only where there is no commute data: they fill the 2 by 2 block in the diagram's place.
const FALLBACK: Slot[] = [
  { title: "Travel time to work", topic: "Commute", load: share(SPECS.travelTime), at: { portrait: [1, 4, 1, 1], landscape: [2, 1, 1, 1] } },
  { title: "Median gross rent", topic: "Housing", load: trend("median_rent"), at: { portrait: [2, 4, 1, 1], landscape: [3, 1, 1, 1] } },
  { title: "Poverty by age", topic: "Income and poverty", note: "Share of each age group below the poverty level.", load: rate("povertyByAge"), at: { portrait: [1, 5, 1, 1], landscape: [2, 2, 1, 1] } },
  { title: "Vehicles available", topic: "Households", note: "Share of all households.", load: vehicleBars(), at: { portrait: [2, 5, 1, 1], landscape: [3, 2, 1, 1] } },
];
// The two tract maps are tall in portrait (two rows each), so the map has room to be read.
const MAP_SLOTS: { id: string; at: Record<Orientation, Rect> }[] = [
  { id: "median_income", at: { portrait: [1, 2, 1, 2], landscape: [4, 1, 1, 1] } },
  { id: "poverty", at: { portrait: [2, 2, 1, 2], landscape: [5, 1, 1, 1] } },
];
const FLOW_AT: Record<Orientation, Rect> = { portrait: [1, 4, 2, 2], landscape: [2, 1, 2, 2] };

/** Every panel's place in the grid for one orientation, with or without the live and work diagram (pure, so the layout is unit tested). */
export function posterRects(o: Orientation, withFlow: boolean): { title: string; col: number; row: number; cs: number; rs: number }[] {
  const rect = (title: string, a: Rect) => ({ title, col: a[0], row: a[1], cs: a[2], rs: a[3] });
  return [
    ...SLOTS.flatMap((s) => (s.at[o] ? [rect(s.title, s.at[o]!)] : [])),
    ...(withFlow ? [rect("Live and work", FLOW_AT[o])] : FALLBACK.map((s) => rect(s.title, s.at[o]!))),
    ...MAP_SLOTS.map((m) => rect(m.id, m.at[o])),
  ];
}

export async function buildPoster(ctx: Ctx, { orientation, progress }: { orientation: Orientation; progress?: (done: number, total: number, label: string) => void }): Promise<PosterModel> {
  const aborted = () => { if (ctx.signal?.aborted) throw new DOMException("Report cancelled", "AbortError"); };
  let done = 0;
  const total = 5;
  const tick = (label: string) => progress?.(++done, total, label);
  const lost = (what: string, e: unknown) => { console.error(`poster: ${what}`, e); return empty("Could not load this panel."); };
  const cells: PosterCell[] = [];
  const add = (panel: Panel, a: Rect, topic: string) => cells.push({ panel, col: a[0], row: a[1], cs: a[2], rs: a[3], topic });

  aborted();
  const tiles = await loadTiles(ctx, TILES).catch((e) => { console.error("poster: tiles", e); return [] as Tile[]; });
  tick("Key figures");

  // Charts.
  aborted();
  const flow = await loadFlows(ctx).catch((e) => { console.error("poster: flows", e); return null; });
  const withFlow = flow?.map.kind === "livework";
  const slots = [...SLOTS.filter((s) => s.at[orientation]), ...(withFlow ? [] : FALLBACK)];
  const made = await Promise.all(slots.map(async (s) => {
    const data = await s.load(ctx).catch((e) => lost(s.title, e));
    const note = [s.note, data.kind === "line" ? data.note : undefined, SOURCES[s.source ?? "acs"](ctx)].filter(Boolean).join(" ");
    return { s, panel: { title: data.kind === "line" && data.title ? data.title : s.title, note, data } as Panel };
  }));
  for (const { s, panel } of made) add(panel, s.at[orientation]!, s.topic);
  tick("Charts");

  // The live and work diagram, in the 2 by 2 block.
  if (flow && flow.map.kind === "livework") {
    add({
      title: "Live and work", note: `Jobs: workers who live elsewhere and work in ${ctx.sel.label} (commute in), people who live and work there, and residents who work elsewhere (commute out), with the top 5 destinations of residents and top 5 origins of workers. The lists leave out people who live and work in ${ctx.sel.label} and the rest of the state and other states, which are not single places. Source: LEHD LODES8, ${ctx.lodes}.`,
      data: flow.map,
    }, FLOW_AT[orientation], "Commute");
  }
  tick("Live and work");

  // Tract maps of the selected area only (a comparison is carried by the charts and figures).
  aborted();
  const solo: Ctx = { ...ctx, refs: [ctx.sel], cmp: undefined };
  const bases = await mapBases(solo).catch((e) => { console.error("poster: map geometry", e); return []; });
  const mapYear = ctx.v >= 2021 ? ctx.v : ctx.latestVintage;
  for (const m of MAP_SLOTS) {
    const def = MAPS.find((x) => x.id === m.id)!;
    const out = bases.length ? await loadMap(solo, bases, def).catch((e) => { console.error("poster: map", m.id, e); return null; }) : null;
    const data = out?.[0]?.data ?? empty(EMPTY_TEXT);
    if (data.kind === "map") data.uid = `poster-${m.id}`;
    add({ title: def.title, note: `Census tracts, ${mapYear - 4}–${mapYear} American Community Survey.${ctx.cmp ? ` Shown for ${ctx.sel.label} only.` : ""}`, data }, m.at[orientation], "Maps");
  }
  tick("Maps");

  // The header's locator.
  const [state, areas, cmpAreas, countyFc] = await Promise.all([
    geojson("state").catch(() => null), geojson(ctx.sel.type).catch(() => null),
    ctx.cmp ? geojson(ctx.cmp.type).catch(() => null) : null, geojson("county").catch(() => null),
  ]);
  const pick = (fc: GeoJSON.FeatureCollection | null, id: string): Feature | null => fc?.features.find((f: Feature) => f.properties.id === id) ?? null;
  const locator = { state: state?.features?.[0] ?? null, area: pick(areas, ctx.sel.id), cmp: ctx.cmp ? pick(cmpAreas, ctx.cmp.id) : null, neighbours: [], counties: (countyFc?.features ?? []) as Feature[] };

  tick("Finishing");
  return { ctx, orientation, tiles, cells, mapYear, locator, generated: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) };
}
