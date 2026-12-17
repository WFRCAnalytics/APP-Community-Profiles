// The map: MapLibre GL over the OpenFreeMap basemap (Positron in light mode, Dark in dark mode) with a choropleth of one
// indicator. If the basemap cannot be fetched the polygons still draw on a plain background.
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

// The worker is served as a file of its own, so it loads the same in dev, preview and the built site.
maplibregl.setWorkerUrl(new URL(workerUrl, document.baseURI).href);

export const STYLES = { light: "https://tiles.openfreemap.org/styles/positron", dark: "https://tiles.openfreemap.org/styles/dark" };
import { makeTooltip, type TipData } from "./charts";
import { change, median, type TipVisual } from "./tipcharts";
import type { Method } from "./format";
import { CENTER_TYPES } from "./centers";
import { labelPoints } from "./labelpoint";
import { BIVARIATE, COMPARED, NO_DATA, RAMPS, SELECTED, biColor, colorFor, quantileBreaks, type Mode } from "./classes";
export { BIVARIATE, COMPARED, SELECTED, RAMPS, colorFor, quantileBreaks };
export type { Mode };

export const BLANK = (mode: Mode) => ({
  version: 8 as const,
  sources: {},
  layers: [{ id: "bg", type: "background" as const, paint: { "background-color": mode === "dark" ? "#0A1F2E" : "#EEF2F5" } }],
});

export interface Legend {
  title: string;
  items: { color: string; text: string }[];
  edges: number[]; // class boundaries, min first and max last
  colors: string[]; // one color per class
  bi?: { cutsA: number[]; cutsB: number[]; rows: string[][] }; // set for a bivariate map
}

export interface MapView {
  layer: "areas" | "tracts";
  shapes: GeoJSON.FeatureCollection; // the polygons being colored
  focus: GeoJSON.FeatureCollection; // the selected (role "sel") and compared (role "cmp") areas
  values: Map<string, number | null>;
  values2?: Map<string, number | null>; // a second variable draws a bivariate map
  history?: Map<string, { x: number; y: number }[]>; // each area's value in every period, for the trend line in the hover tooltip
  details?: Map<string, { moe: number | null; method: Method }>; // margin of error and method of each area's value, for the hover tooltip
  period?: number; // the period the map shows, marked on that trend line
  periodLabel?: (x: number) => string; // how a year reads in the tooltip; ACS periods ("2015–19") unless given
  noun?: string; // what the areas are called in the tooltip ("counties")
  short?: (v: number) => string; // compact figures for the tooltip axis ($48K)
  diff?: (v: number, median: number) => string; // "28% above median"
  pctPoints?: boolean;                          // the values are shares, so a change is in percentage points
  bi?: { x: { label: string; format: (v: number | null | undefined) => string }; y: { label: string; format: (v: number | null | undefined) => string } }; // the two variables of a bivariate map
  bounds?: [[number, number], [number, number]]; // fit here instead of to the selected areas
  names: Map<string, string>;
  format: (v: number | null | undefined) => string;
  label: string;
  fitKey: string; // refit the map when this changes
  onSelect?: (id: string, shift: boolean) => void;
}

const ordinal = (n: number) => {
  const r = n % 100, s = ["th", "st", "nd", "rd"];
  return `${n}${s[(r - 20) % 10] ?? s[r] ?? s[0]}`;
};

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

// Bounds of every coordinate in a feature collection, or null when it has none.
export function boundsOf(fc: GeoJSON.FeatureCollection): maplibregl.LngLatBounds | null {
  const bounds = new maplibregl.LngLatBounds();
  const extend = (c: any) => (typeof c[0] === "number" ? bounds.extend(c) : c.forEach(extend));
  fc.features.forEach((f) => extend((f.geometry as any).coordinates));
  return bounds.isEmpty() ? null : bounds;
}

const ICON = (paths: string) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

// Render a MapLibre map at a higher pixel ratio, wait until its tiles are drawn, and read the canvas in the same task as a final
// redraw (a WebGL canvas can only be read right after it is drawn). The cap keeps the canvas inside what browsers allow.
export async function snapshotMap(map: maplibregl.Map, ratio: number): Promise<{ canvas: HTMLCanvasElement; url: string }> {
  const prev = map.getPixelRatio(), canvas = map.getCanvas();
  const box = canvas.getBoundingClientRect();
  const r = Math.min(ratio, 8000 / Math.max(1, box.width), 8000 / Math.max(1, box.height));
  map.setPixelRatio(r);
  try {
    await new Promise<void>((res) => {
      const t = setTimeout(res, 20000);
      map.once("idle", () => { clearTimeout(t); res(); });
      map.triggerRepaint();
    });
    map.redraw();
    return { canvas, url: canvas.toDataURL("image/png") };
  } finally {
    map.setPixelRatio(prev);
  }
}

// Zoom, compass and a zoom-to-selected button at the top right of every map. The compass needle tilts with the map; clicking it
// turns the map back to north and level, and leaves the zoom and the place alone (zooming to the selected area is the button below it).
export function addViewControls(map: maplibregl.Map, selected: () => void) {
  const nav = new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true });
  map.addControl(nav, "top-right");
  const compass = (nav as any)._container?.querySelector(".maplibregl-ctrl-compass") as HTMLButtonElement | null;
  if (compass) {
    compass.dataset.hint = "Face north and level the tilt";
    compass.setAttribute("aria-label", "Face north and level the tilt");
  }
  map.addControl(new ZoomToControl(selected), "top-right");
}

// A map control button, drawn like the zoom and compass buttons, that zooms to the selected area.
export class ZoomToControl implements maplibregl.IControl {
  private el?: HTMLDivElement;
  constructor(private onClick: () => void) {}
  onAdd() {
    const el = document.createElement("div");
    el.className = "maplibregl-ctrl maplibregl-ctrl-group ctrl-reset";
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.hint = "Zoom to the selected area";
    b.setAttribute("aria-label", "Zoom to the selected area");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/></svg>';
    b.addEventListener("click", this.onClick);
    el.append(b);
    this.el = el;
    return el;
  }
  onRemove() {
    this.el?.remove();
  }
}

// ---- vector export ---------------------------------------------------------------------------------------------------

// A GeoJSON geometry as an SVG path in the map container's pixels, projected exactly as the map draws it.
export function geoPath(map: maplibregl.Map, g: any): string {
  if (!g) return "";
  const pt = (c: number[]) => { const p = map.project(c as [number, number]); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; };
  const ring = (r: number[][]) => `M${r.map(pt).join("L")}Z`;
  const line = (l: number[][]) => `M${l.map(pt).join("L")}`;
  if (g.type === "Polygon") return g.coordinates.map(ring).join("");
  if (g.type === "MultiPolygon") return g.coordinates.flatMap((p: number[][][]) => p.map(ring)).join("");
  if (g.type === "LineString") return line(g.coordinates);
  if (g.type === "MultiLineString") return g.coordinates.map(line).join("");
  if (g.type === "GeometryCollection") return g.geometries.map((x: any) => geoPath(map, x)).join("");
  return "";
}
export const xmlEscape = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export class MapController {
  map: maplibregl.Map;
  mode: Mode;
  view: MapView | null = null;
  onLegend: (l: Legend | null) => void = () => {};
  private fitted = "";
  private tooltip: ReturnType<typeof makeTooltip>;
  private styleToken = 0;
  private handlersBound = false;
  private onMouseUp?: (e: MouseEvent) => void;

  constructor(container: HTMLElement, mode: Mode) {
    this.mode = mode;
    this.map = new maplibregl.Map({
      container, style: BLANK(mode) as any, center: [-111.9, 40.7], zoom: 8, attributionControl: { compact: true },
    });
    this.tooltip = makeTooltip(this.map.getContainer());
    this.map.getContainer().append(this.tooltip.tip);
    addViewControls(this.map, () => this.zoomToSelected());
    this.map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: "imperial" }), "bottom-left");
    this.map.on("error", (e) => console.warn("map:", e.error?.message ?? e));
    new ResizeObserver(() => this.map.resize()).observe(container);
    this.loadStyle(mode);
  }

  private async loadStyle(mode: Mode) {
    const token = ++this.styleToken;
    let style: any = BLANK(mode);
    try {
      const r = await fetch(STYLES[mode]);
      if (r.ok) style = await r.json();
    } catch { /* offline: plain background */ }
    if (token !== this.styleToken) return;
    this.shapeKey = "";
    this.map.setStyle(style, { diff: false });
    const ready = () => {
      if (token !== this.styleToken) return;
      this.install();
      this.render();
    };
    if (this.map.isStyleLoaded()) ready(); else this.map.once("style.load", ready);
  }

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.loadStyle(mode);
  }

  // Sources and layers are added above the basemap fills but below its labels.
  private install() {
    const map = this.map;
    if (map.getSource("areas")) return;
    const mode = this.mode;
    // Data goes above the basemap's roads and water but below its labels: the first label layer after the last non-label one.
    const layers = map.getStyle().layers;
    const lastShape = layers.reduce((n, l, i) => (l.type === "symbol" ? n : i), -1);
    const before = layers.slice(lastShape + 1).find((l) => l.type === "symbol")?.id;
    for (const id of ["areas", "tracts", "focus"]) map.addSource(id, { type: "geojson", data: EMPTY, promoteId: "id" });
    map.addSource("centers", { type: "geojson", data: this.centers ?? EMPTY });
    map.addSource("area-labels", { type: "geojson", data: EMPTY });
    this.baseFilters.clear(); // a new style has new label layers, with their own original filters
    if (mode === "dark") {
      // A scrim over the dark basemap keeps its roads and labels quiet so the data reads first.
      map.addLayer({ id: "scrim", type: "background", paint: { "background-color": "#0A1F2E", "background-opacity": 0.38 } }, before);
    }
    const add = (layer: maplibregl.LayerSpecification) => map.addLayer(layer, before);
    const line = mode === "dark" ? "#0A1F2E" : "#FFFFFF";
    add({ id: "areas-fill", type: "fill", source: "areas", paint: { "fill-color": NO_DATA[mode], "fill-opacity": this.shading(), "fill-color-transition": { duration: 600, delay: 0 } } });
    add({ id: "areas-line", type: "line", source: "areas", paint: { "line-color": line, "line-width": 0.8, "line-opacity": 0.9 } });
    add({ id: "tracts-fill", type: "fill", source: "tracts", paint: { "fill-color": NO_DATA[mode], "fill-opacity": this.shading(), "fill-color-transition": { duration: 600, delay: 0 } } });
    add({ id: "tracts-line", type: "line", source: "tracts", paint: { "line-color": line, "line-width": 0.4, "line-opacity": 0.8 } });
    // Wasatch Choice centers and districts over the shading, in WFRC's colors by type.
    const vis = this.centers ? "visible" : "none";
    const byType: any = ["match", ["get", "type"], ...CENTER_TYPES.flatMap((t) => [t.type, t.color]), "#b2b2b2"];
    add({ id: "centers-fill", type: "fill", source: "centers", layout: { visibility: vis }, paint: { "fill-color": byType, "fill-opacity": 0.92 } });
    add({ id: "centers-line", type: "line", source: "centers", layout: { visibility: vis }, paint: { "line-color": mode === "dark" ? "#0A1F2E" : "#3a3a3a", "line-width": 0.6, "line-opacity": 0.7 } });
    // Selected: a surface-colored casing under an accent-colored line. Compared: a dashed brick line.
    add({ id: "focus-casing", type: "line", source: "focus", paint: { "line-color": line, "line-width": 8, "line-opacity": 1 }, layout: { "line-join": "round" } });
    add({ id: "focus-cmp", type: "line", source: "focus", filter: ["==", ["get", "role"], "cmp"], paint: { "line-color": COMPARED[mode], "line-width": 3, "line-dasharray": [2, 1.2] }, layout: { "line-join": "round" } });
    add({ id: "focus-sel", type: "line", source: "focus", filter: ["==", ["get", "role"], "sel"], paint: { "line-color": SELECTED[mode], "line-width": 3.4 }, layout: { "line-join": "round" } });
    // County and place names sit above everything else. They come from one point per area (area-labels), not from the outlines: a
    // symbol layer on polygons labels every piece of every tile an area crosses, so an area drawn in several pieces (islands) or over
    // several tiles was named several times. Larger areas win when two names collide.
    map.addLayer({
      id: "areas-label", type: "symbol", source: "area-labels",
      layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 11.5, "text-max-width": 6, "text-allow-overlap": false, "symbol-sort-key": ["get", "rank"] },
      paint: { "text-color": mode === "dark" ? "#E8ECF3" : "#131A27", "text-halo-color": mode === "dark" ? "#0A1F2E" : "#FFFFFF", "text-halo-width": 1.6 },
    });
    this.bindHandlers();
  }

  // Layer events survive a style swap on the map object, so they are bound once.
  private bindHandlers() {
    if (this.handlersBound) return;
    this.handlersBound = true;
    const map = this.map;
    // A center under the pointer takes the tooltip from the area it sits in.
    const centerAt = (point: maplibregl.PointLike) => (this.centers ? map.queryRenderedFeatures(point, { layers: ["centers-fill"] })[0] : undefined);
    map.on("mousemove", "centers-fill", (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties as { name: string; type: string; city: string };
      const color = CENTER_TYPES.find((t) => t.type === p.type)?.color;
      this.tooltip.showTip(e.originalEvent, { title: p.name || p.type, rows: [{ label: p.type, value: "", color }], foot: p.city || undefined });
    });
    map.on("mouseleave", "centers-fill", () => this.tooltip.hideTip());
    for (const layer of ["areas", "tracts"] as const) {
      map.on("mousemove", `${layer}-fill`, (e) => {
        const f = e.features?.[0];
        if (!f || !this.view || this.view.layer !== layer) return;
        if (centerAt(e.point)) return;
        map.getCanvas().style.cursor = layer === "areas" && this.view.onSelect ? "pointer" : "";
        const id = String(f.properties.id);
        this.tooltip.showTip(e.originalEvent, this.tip(id, layer));
      });
      map.on("mouseleave", `${layer}-fill`, () => { this.tooltip.hideTip(); map.getCanvas().style.cursor = ""; });
      map.on("click", `${layer}-fill`, (e) => {
        if (layer === "areas" && this.view?.onSelect && e.features?.[0]) this.view.onSelect(String(e.features[0].properties.id), e.originalEvent.shiftKey);
      });
    }
    // Shift-drag draws a zoom box, and MapLibre swallows the click that a Shift-click would make, so a Shift-click (a press and a
    // release in nearly the same place) is read here and compares the area under it. Both paths set the same area, so a click that
    // does get through is harmless.
    const surface = map.getCanvasContainer();
    let down: { x: number; y: number } | null = null;
    surface.addEventListener("mousedown", (e) => { down = e.shiftKey && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; }, true);
    this.onMouseUp = (e) => {
      const from = down;
      down = null;
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) >= 4 || this.view?.layer !== "areas" || !this.view.onSelect) return;
      const r = surface.getBoundingClientRect(), point: [number, number] = [e.clientX - r.left, e.clientY - r.top];
      if (centerAt(point)) return;
      const f = map.queryRenderedFeatures(point, { layers: ["areas-fill"] })[0];
      if (f) this.view.onSelect(String(f.properties?.id), true);
    };
    window.addEventListener("mouseup", this.onMouseUp);
  }

  // Beyond the number: how far the area is from the typical one and where it sits among all of them, and its trend against the median area.
  private tip(id: string, layer: "areas" | "tracts"): TipData {
    const view = this.view!;
    const v = view.values.get(id), title = view.names.get(id) ?? id;
    if (view.values2 && view.bi) return this.biTip(id, title);
    if (v == null) return { title, rows: [{ value: "No data", color: "var(--accent)" }] };
    const det = view.details?.get(id);
    const row = { value: view.format(v), color: "var(--accent)", sub: [view.label, view.period ? (view.periodLabel ?? ((x: number) => `${x - 4}–${x}`))(view.period) : ""].filter(Boolean).join(", "), moe: det?.moe == null ? undefined : `±${view.format(det.moe)}`, method: det?.method };
    const visuals: TipVisual[] = [];
    const all = this.distribution(), short = view.short ?? view.format;
    if (all.values.length >= 3) {
      visuals.push({ kind: "rank", head: [`Among ${all.values.length} ${view.noun ?? "areas"}`, view.diff?.(v, all.median)], values: all.values, value: v, median: all.median, short });
    }
    const points = view.history?.get(id);
    if (points && points.length > 1) {
      const typical = this.typical(), span = view.periodLabel ?? ((x: number) => `${x - 4}–${String(x).slice(2)}`);
      const mine = change(points, view.pctPoints), theirs = change(typical, view.pctPoints);
      visuals.push({ kind: "trend", head: [`Since ${span(points[0].x)}`, mine ?? undefined], points, typical, at: view.period, key: theirs ? `Median area ${theirs}` : undefined });
    }
    // Census tracts were redrawn in 2020, so a trend across that year joins two sets of boundaries.
    const foot = layer === "tracts" && points?.some((p) => p.x < 2020) && points.some((p) => p.x >= 2020) ? "Tract boundaries changed in 2020" : undefined;
    return { title, rows: [row], visuals, foot, hero: true };
  }

  // A bivariate map: both values, the third of the areas each falls in, and the cell of the key.
  private biTip(id: string, title: string): TipData {
    const view = this.view!, bi = view.bi!, cuts = this.biCuts;
    const a = view.values.get(id), b = view.values2!.get(id);
    const third = (x: number | null | undefined, c: number[] | undefined) => {
      if (x == null || !c) return "";
      return ["Lowest third", "Middle third", "Top third"][Math.min(2, c.filter((q) => x >= q).length)];
    };
    const k = (x: number, c: number[]) => Math.min(2, c.filter((q) => x >= q).length);
    const cell: [number, number] | null = a != null && b != null && cuts ? [2 - k(b, cuts.b), k(a, cuts.a)] : null;
    const colors = [...BIVARIATE[this.mode]].reverse().map((r) => [...r]);
    return { title, rows: [], hero: true, visuals: [{ kind: "bivar", cell, colors, metrics: [
      { label: bi.x.label, value: a == null ? "No data" : bi.x.format(a), level: third(a, cuts?.a) },
      { label: bi.y.label, value: b == null ? "No data" : bi.y.format(b), level: third(b, cuts?.b) },
    ] }] };
  }

  private biCuts: { a: number[]; b: number[] } | null = null;

  private spread: { src: MapView["values"]; values: number[]; median: number } | null = null;
  private distribution() {
    const view = this.view!;
    if (this.spread?.src !== view.values) {
      const values = [...view.values.values()].filter((x): x is number => x != null);
      this.spread = { src: view.values, values, median: median(values) };
    }
    return this.spread;
  }

  // The median of every area in each period, the benchmark line on the trend.
  private typicalOf: { src: NonNullable<MapView["history"]>; line: { x: number; y: number }[] } | null = null;
  private typical() {
    const history = this.view?.history;
    if (!history) return undefined;
    if (this.typicalOf?.src !== history) {
      const by = new Map<number, number[]>();
      for (const pts of history.values()) for (const p of pts) (by.get(p.x) ?? by.set(p.x, []).get(p.x)!).push(p.y);
      const line = [...by].filter(([, ys]) => ys.length >= 3).sort((a, b) => a[0] - b[0]).map(([x, ys]) => ({ x, y: median(ys) }));
      this.typicalOf = { src: history, line };
    }
    return this.typicalOf.line;
  }

  // Wasatch Choice centers drawn over the map, or none.
  private centers: GeoJSON.FeatureCollection | null = null;
  setCenters(fc: GeoJSON.FeatureCollection | null) {
    this.centers = fc;
    const map = this.map;
    if (!map.getSource("centers")) return; // installed with the next style
    (map.getSource("centers") as maplibregl.GeoJSONSource).setData(fc ?? EMPTY);
    for (const id of ["centers-fill", "centers-line"]) map.setLayoutProperty(id, "visibility", fc ? "visible" : "none");
    // The shading steps back while centers are shown, so both can be read.
    this.applyShading();
    if (!fc) this.tooltip.hideTip();
  }

  // How see-through the shading is, 0 (as drawn) to 1 (clear), so the basemap beneath can be read; outlines and labels stay.
  private fade = 0;
  setTransparency(t: number) {
    this.fade = Math.min(1, Math.max(0, t));
    this.applyShading();
  }
  // The shading's opacity: it steps back while centers are shown, then fades by the transparency.
  private shading() { return (this.centers ? 0.45 : 0.88) * (1 - this.fade); }
  private applyShading() {
    const map = this.map;
    if (!map.getLayer("areas-fill")) return; // installed with the next style
    for (const id of ["areas-fill", "tracts-fill"]) map.setPaintProperty(id, "fill-opacity", this.shading());
  }

  update(view: MapView) {
    this.view = view;
    this.render();
  }

  private shapeKey = "";
  private colors = new Map<string, string>();

  // The map as vector shapes in the container's pixels, for an SVG export: the shaded areas (or tracts), the centers when shown,
  // and the selected and compared outlines, each area titled with its name. The basemap (streets, terrain, labels) is a raster
  // drawing and is left out.
  vector(): string {
    const view = this.view, map = this.map;
    if (!view) return "";
    const mode = this.mode, areas = view.layer === "areas", line = mode === "dark" ? "#0A1F2E" : "#FFFFFF";
    const out: string[] = [`<g fill-rule="evenodd" stroke="${line}" stroke-width="${areas ? 0.8 : 0.4}" stroke-linejoin="round">`];
    const svgFade = +((this.centers ? 0.45 : 1) * (1 - this.fade)).toFixed(3);
    for (const f of view.shapes.features) {
      const id = String(f.properties?.id), d = geoPath(map, f.geometry);
      if (d) out.push(`<path d="${d}" fill="${this.colors.get(id) ?? NO_DATA[mode]}"${svgFade < 1 ? ` fill-opacity="${svgFade}"` : ""}><title>${xmlEscape(view.names.get(id) ?? id)}</title></path>`);
    }
    out.push("</g>");
    if (this.centers) {
      out.push(`<g stroke="${mode === "dark" ? "#0A1F2E" : "#3a3a3a"}" stroke-width="0.6" stroke-opacity="0.7">`);
      for (const f of this.centers.features) {
        const p = f.properties as { name?: string; type?: string }, d = geoPath(map, f.geometry);
        if (d) out.push(`<path d="${d}" fill="${CENTER_TYPES.find((t) => t.type === p.type)?.color ?? "#b2b2b2"}" fill-opacity="0.92"><title>${xmlEscape(p.name || p.type || "")}</title></path>`);
      }
      out.push("</g>");
    }
    for (const f of view.focus.features) {
      const d = geoPath(map, f.geometry), cmp = f.properties?.role === "cmp";
      if (!d) continue;
      out.push(`<path d="${d}" fill="none" stroke="${line}" stroke-width="8" stroke-linejoin="round"/>`);
      out.push(`<path d="${d}" fill="none" stroke="${cmp ? COMPARED[mode] : SELECTED[mode]}" stroke-width="${cmp ? 3 : 3.4}" stroke-linejoin="round"${cmp ? ' stroke-dasharray="6 3.6"' : ""}/>`);
    }
    return out.join("");
  }

  // The basemap names towns, villages and cities itself. Where one has the name of an area the map is already labelling (Morgan
  // County and the town of Morgan, a city shown as an area), the area's name is the one kept and the basemap's twin is hidden, so a
  // name is never drawn twice. With no area names (tracts) the basemap's own filters are restored.
  private baseFilters = new Map<string, any>();
  private hideBasemapDuplicates(names: string[]) {
    const map = this.map, layers = map.getStyle()?.layers ?? [];
    for (const l of layers) {
      if (l.type !== "symbol" || (l as any)["source-layer"] !== "place") continue;
      if (!this.baseFilters.has(l.id)) this.baseFilters.set(l.id, (l as any).filter ?? null);
      const orig = this.baseFilters.get(l.id);
      const own = ["!", ["in", ["coalesce", ["get", "name_en"], ["get", "name"]], ["literal", [...new Set(names)]]]];
      map.setFilter(l.id, names.length ? (orig ? ["all", orig, own] : own) as any : orig);
    }
  }

  private render() {
    const view = this.view, map = this.map;
    if (!view || !map.getSource("areas")) return;
    const mode = this.mode;
    const areas = view.layer === "areas";
    const bi = !!view.values2;
    const cuts = quantileBreaks([...view.values.values()], bi ? 3 : 5);
    const cuts2 = bi ? quantileBreaks([...view.values2!.values()], 3) : [];
    this.biCuts = bi ? { a: cuts, b: cuts2 } : null;
    const ids = view.shapes.features.map((f) => String(f.properties?.id));
    // The shapes only change with the layer, the extent or the selection; a new year only changes the colors, which fade.
    const key = `${view.layer}|${ids.length}|${ids[0]}|${ids.at(-1)}|${view.focus.features.map((f) => `${f.properties?.id}${f.properties?.role}`).join()}`;
    if (key !== this.shapeKey) {
      this.shapeKey = key;
      (map.getSource("areas") as maplibregl.GeoJSONSource).setData(areas ? view.shapes : EMPTY);
      (map.getSource("area-labels") as maplibregl.GeoJSONSource).setData(areas ? labelPoints(view.shapes) : EMPTY);
      this.hideBasemapDuplicates(areas ? view.shapes.features.map((f) => String(f.properties?.name ?? "")).filter(Boolean) : []);
      (map.getSource("tracts") as maplibregl.GeoJSONSource).setData(areas ? EMPTY : view.shapes);
      (map.getSource("focus") as maplibregl.GeoJSONSource).setData(view.focus);
    }
    this.colors = new Map(ids.map((id) => [id, bi ? biColor(view.values.get(id), view.values2!.get(id), cuts, cuts2, mode) : colorFor(view.values.get(id), cuts, mode)]));
    if (ids.length) {
      map.setPaintProperty(areas ? "areas-fill" : "tracts-fill", "fill-color", ["match", ["get", "id"], ...ids.flatMap((id) => [id, this.colors.get(id)!]), NO_DATA[mode]] as any);
    }
    if (view.fitKey !== this.fitted && (view.bounds || view.focus.features.length)) {
      this.fitted = view.fitKey;
      const bounds = new maplibregl.LngLatBounds();
      const extend = (c: any) => (typeof c[0] === "number" ? bounds.extend(c) : c.forEach(extend));
      if (view.bounds) bounds.extend(view.bounds[0]).extend(view.bounds[1]);
      else view.focus.features.forEach((f) => extend((f.geometry as any).coordinates));
      map.resize();
      map.fitBounds(bounds, { padding: view.bounds ? 12 : 56, duration: 500, maxZoom: 12 });
    }
    map.setLayoutProperty("areas-label", "visibility", areas ? "visible" : "none");
    this.onLegend(this.legend(cuts, view, cuts2));
  }

  private legend(cuts: number[], view: MapView, cuts2: number[] = []): Legend | null {
    const values = [...view.values.values()].filter((v): v is number => v != null && Number.isFinite(v));
    if (!values.length) return null;
    const lo = Math.min(...values), hi = Math.max(...values);
    const ramp = RAMPS[this.mode];
    const flat = lo === hi;
    const edges = flat ? [lo, hi] : [lo, ...cuts, hi];
    const classes = flat ? 1 : cuts.length + 1;
    const colors = Array.from({ length: classes }, (_, i) => ramp[Math.round((i / Math.max(1, classes - 1)) * (ramp.length - 1))]);
    const bi = view.values2 ? { cutsA: cuts, cutsB: cuts2, rows: [...BIVARIATE[this.mode]].reverse().map((r) => [...r]) } : undefined;
    return { title: view.label, bi, edges, colors, items: colors.map((color, i) => ({ color, text: `${view.format(edges[i])} – ${view.format(edges[i + 1])}` })) };
  }

  // The map drawn at `ratio` device pixels per CSS pixel (for a 300 dpi export), as a PNG data URL; the screen goes back after.
  async snapshot(ratio: number): Promise<{ canvas: HTMLCanvasElement; url: string }> {
    return snapshotMap(this.map, ratio);
  }

  // Close on the selected areas (not the compared ones), whatever extent the map was fitted to.
  zoomToSelected() {
    const focus = this.view?.focus;
    if (!focus) return;
    const sel = { ...focus, features: focus.features.filter((f) => f.properties?.role === "sel") };
    const bounds = boundsOf(sel.features.length ? sel : focus);
    if (bounds) this.map.fitBounds(bounds, { padding: 56, duration: 500, maxZoom: 12, bearing: 0, pitch: 0 });
  }

  destroy() {
    if (this.onMouseUp) window.removeEventListener("mouseup", this.onMouseUp);
    this.map.remove();
  }
}
