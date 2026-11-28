// The atlas map: MapLibre GL over the OpenFreeMap basemap (the same styles as the rest of the app), with flowmap.gl for commutes.
// legacy.js decides what each view shows and hands it over through `sync`; this module only draws. The SVG stage in legacy.js keeps
// rendering underneath, hidden, because map exports (PNG and SVG) are drawn from it.
import * as maplibregl from "maplibre-gl";
import { BLANK, STYLES } from "../lib/map";
import { SELECTED } from "../lib/classes";
import { ATLAS_FLOW_RAMPS } from "./flowcolors";

type Mode = "light" | "dark";
type Geom = GeoJSON.Geometry;
export interface PlaceState { id: string; color: string; op: number }
export interface InsideState {
  place: string;
  tracts: { id: string; g: Geom; color: string; tip: string }[];
  centers: { g: Geom; color: string; tip: string; dist: boolean }[];
  rtp: { g: Geom; mode: string; tip: string }[];
}
export interface BubbleState { id: string; lon: number; lat: number; r: number; color: string; op: number; ring: string }
export interface FlowState { places: { id: string; name: string; lon: number; lat: number }[]; flows: { origin: string; dest: string; count: number; name: string }[]; place: string }
export interface StageState {
  visible: boolean;
  places: PlaceState[];
  sel: string;
  peers: string[];
  inside: InsideState | null;
  bubbles: BubbleState[] | null;
  flows: FlowState | null;
  frame: null | { region: true } | { geoms: Geom[]; pad?: number; maxZoom?: number };
}
export interface StageHooks {
  hover: (hit: { id?: string; tip?: string } | null, e: MouseEvent) => void;
  click: (id: string) => void;
}

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const fc = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });

// CSS colors (custom properties, oklch) to rgb strings MapLibre can parse.
const probe = document.createElement("canvas").getContext("2d")!;
const cache = new Map<string, string>();
function rgb(c: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(c.trim());
  const raw = m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() : c;
  const key = raw;
  if (cache.has(key)) return cache.get(key)!;
  probe.canvas.width = probe.canvas.height = 1;
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = raw; probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  const out = a < 255 ? `rgba(${r},${g},${b},${(a / 255).toFixed(3)})` : `rgb(${r},${g},${b})`;
  cache.set(key, out);
  return out;
}

export class AtlasStage {
  map: maplibregl.Map;
  private mode: Mode;
  private geo: { places: Record<string, Geom>; counties: Record<string, Geom> };
  private state: StageState | null = null;
  private hotId: string | null = null;
  private ready = false;
  private overlay: any = null;
  private Flowmap: any = null;
  private framedKey = "";

  constructor(private el: HTMLElement, geo: { places: Record<string, Geom>; counties: Record<string, Geom> }, mode: Mode, private hooks: StageHooks) {
    this.geo = geo;
    this.mode = mode;
    this.map = new maplibregl.Map({ container: el, style: BLANK(mode) as any, bounds: [[-112.65, 40.35], [-111.6, 41.95]], fitBoundsOptions: { padding: 24 }, attributionControl: false, dragRotate: false, pitchWithRotate: false });
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    this.map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: "imperial" }), "bottom-left");
    // The basemap credits, in the page's own type (MapLibre's attribution control does not follow the page style).
    const credit = document.createElement("div");
    credit.className = "glattr";
    credit.innerHTML = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
    el.appendChild(credit);
    this.map.on("error", (e) => console.warn("atlas map:", (e as any).error?.message ?? e));
    this.map.on("style.load", () => this.addLayers());
    this.loadBasemap();
    new ResizeObserver(() => this.map.resize()).observe(el);
    Promise.all([import("@deck.gl/mapbox"), import("@flowmap.gl/layers")]).then(([m, f]) => {
      this.Flowmap = f.FlowmapLayer;
      this.overlay = new m.MapboxOverlay({ interleaved: false, layers: [] });
      this.map.addControl(this.overlay);
      if (this.state) this.drawFlows();
    }).catch((e) => console.warn("flow layer did not load:", e));
    this.wire();
  }

  // The basemap is fetched; until it arrives (or if it cannot be) the layers draw on a plain background.
  private loadBasemap() {
    fetch(STYLES[this.mode]).then((r) => r.json()).then((style) => { this.ready = false; this.map.setStyle(style, { diff: false }); }).catch(() => {});
  }

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    cache.clear();
    this.ready = false;
    this.map.setStyle(BLANK(mode) as any, { diff: false });
    this.loadBasemap();
  }

  private before(): string | undefined {
    // Draw under the basemap's place labels so town names stay readable over the shading.
    const layers = this.map.getStyle()?.layers ?? [];
    return layers.find((l) => l.type === "symbol")?.id;
  }

  private addLayers() {
    const m = this.map, before = this.before(), dark = this.mode === "dark";
    const placeFeatures = Object.entries(this.geo.places).map(([id, g]) => ({ type: "Feature" as const, properties: { id }, geometry: g }));
    m.addSource("places", { type: "geojson", data: fc(placeFeatures), promoteId: "id" });
    m.addSource("counties", { type: "geojson", data: fc(Object.entries(this.geo.counties).map(([id, g]) => ({ type: "Feature", properties: { id }, geometry: g }))) });
    for (const s of ["tracts", "mask", "centers", "rtp", "sel", "bubbles"]) m.addSource(s, { type: "geojson", data: EMPTY });
    m.addLayer({ id: "places-fill", type: "fill", source: "places", paint: { "fill-color": ["coalesce", ["feature-state", "color"], "#cccccc"], "fill-opacity": ["coalesce", ["feature-state", "op"], 0] } }, before);
    m.addLayer({ id: "tracts-fill", type: "fill", source: "tracts", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.85 } }, before);
    m.addLayer({ id: "tracts-line", type: "line", source: "tracts", paint: { "line-color": dark ? "#0b1a26" : "#ffffff", "line-width": 0.6 } }, before);
    m.addLayer({ id: "mask", type: "fill", source: "mask", paint: { "fill-color": dark ? "#0b1a26" : "#f4f5f2", "fill-opacity": 0.62 } }, before);
    m.addLayer({ id: "centers-fill", type: "fill", source: "centers", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.8 } }, before);
    m.addLayer({ id: "centers-line", type: "line", source: "centers", paint: { "line-color": dark ? "#e8eef2" : "#16232c", "line-width": 1, "line-opacity": 0.7, "line-dasharray": ["case", ["get", "dist"], ["literal", [3, 2]], ["literal", [1, 0]]] } }, before);
    m.addLayer({ id: "rtp-line", type: "line", source: "rtp", layout: { "line-cap": "round" }, paint: {
      "line-color": ["match", ["get", "mode"], "Transit", rgb("var(--accent)"), "Highway", dark ? "#e8eef2" : "#16232c", dark ? "#a3b8c6" : "#4f5e69"],
      "line-width": ["match", ["get", "mode"], "Highway", 3.4, "Transit", 3, 1.6],
      "line-dasharray": ["match", ["get", "mode"], "Active Transportation", ["literal", [1, 2]], ["literal", [1, 0]]] } }, before);
    m.addLayer({ id: "places-line", type: "line", source: "places", paint: { "line-color": dark ? "#0b1a26" : "#ffffff", "line-width": ["case", ["boolean", ["feature-state", "hot"], false], 2.2, 0.7], "line-opacity": ["coalesce", ["feature-state", "lineOp"], 0.9] } }, before);
    m.addLayer({ id: "counties-line", type: "line", source: "counties", paint: { "line-color": dark ? "#5b7184" : "#7f8c96", "line-width": 1, "line-opacity": 0.8 } }, before);
    m.addLayer({ id: "bubbles", type: "circle", source: "bubbles", paint: { "circle-radius": ["get", "r"], "circle-color": ["get", "color"], "circle-opacity": ["get", "op"], "circle-stroke-color": ["get", "ring"], "circle-stroke-width": ["case", ["get", "strong"], 2.6, 0.8] } });
    m.addLayer({ id: "sel-line", type: "line", source: "sel", layout: { "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["get", "w"], "line-dasharray": ["case", ["get", "dash"], ["literal", [2, 1.5]], ["literal", [1, 0]]] } });
    this.ready = true;
    if (this.state) this.apply(this.state, true);
  }

  private wire() {
    const m = this.map;
    const pick = (e: maplibregl.MapMouseEvent) => {
      if (!this.ready) return null;
      const order = ["bubbles", "rtp-line", "centers-fill", "tracts-fill", "places-fill"].filter((l) => m.getLayer(l));
      const f = m.queryRenderedFeatures(e.point, { layers: order })[0];
      if (!f) return null;
      if (f.layer.id === "places-fill" || f.layer.id === "bubbles") {
        const id = String(f.properties?.id);
        const st = this.state?.places.find((p) => p.id === id);
        if (f.layer.id === "places-fill" && (!st || st.op < 0.05) && !this.state?.inside) return null;
        return { id };
      }
      return { tip: String(f.properties?.tip ?? "") };
    };
    m.on("mousemove", (e) => {
      const hit = pick(e);
      m.getCanvas().style.cursor = hit?.id ? "pointer" : "";
      this.setHot(hit?.id ?? null);
      this.hooks.hover(hit, e.originalEvent);
    });
    m.on("mouseout", (e) => { this.setHot(null); this.hooks.hover(null, e.originalEvent); });
    m.on("click", (e) => { const hit = pick(e); if (hit?.id) this.hooks.click(hit.id); });
  }

  setHot(id: string | null) {
    if (!this.ready || !this.map.isStyleLoaded() || id === this.hotId) return;
    if (this.hotId && this.geo.places[this.hotId]) this.map.setFeatureState({ source: "places", id: this.hotId }, { hot: false });
    this.hotId = id;
    if (id && this.geo.places[id]) this.map.setFeatureState({ source: "places", id }, { hot: true });
  }

  sync(state: StageState) {
    this.el.hidden = !state.visible;
    this.state = state;
    if (state.visible) this.map.resize();
    if (this.ready && this.map.isStyleLoaded()) this.apply(state, false);
    this.drawFlows();
  }

  private apply(s: StageState, all: boolean) {
    const m = this.map;
    for (const p of s.places) m.setFeatureState({ source: "places", id: p.id }, { color: rgb(p.color), op: p.op, lineOp: p.op < 0.05 ? 0 : 0.9 });
    const selF: GeoJSON.Feature[] = [];
    const add = (id: string, color: string, w: number, dash = false) => { const g = this.geo.places[id] ?? this.geo.counties[id]; if (g) selF.push({ type: "Feature", properties: { color: rgb(color), w, dash }, geometry: g }); };
    s.peers.forEach((id, i) => add(id, `var(--peer-${i + 1})`, 2.4));
    add(s.sel, s.flows ? SELECTED[this.mode] : "var(--accent)", s.flows ? 2 : 3.2, !!this.geo.counties[s.sel]);
    (m.getSource("sel") as maplibregl.GeoJSONSource).setData(fc(selF));
    const ins = s.inside;
    (m.getSource("tracts") as maplibregl.GeoJSONSource).setData(fc(ins ? ins.tracts.map((t) => ({ type: "Feature", properties: { color: rgb(t.color), tip: t.tip }, geometry: t.g })) : []));
    (m.getSource("centers") as maplibregl.GeoJSONSource).setData(fc(ins ? ins.centers.map((c) => ({ type: "Feature", properties: { color: rgb(c.color), tip: c.tip, dist: c.dist }, geometry: c.g })) : []));
    (m.getSource("rtp") as maplibregl.GeoJSONSource).setData(fc(ins ? ins.rtp.map((r) => ({ type: "Feature", properties: { mode: r.mode, tip: r.tip }, geometry: r.g })) : []));
    (m.getSource("mask") as maplibregl.GeoJSONSource).setData(ins ? this.mask(ins.place) : EMPTY);
    const bub = s.bubbles ? [...s.bubbles].sort((a, b) => b.r - a.r) : [];
    (m.getSource("bubbles") as maplibregl.GeoJSONSource).setData(fc(bub.map((b) => ({ type: "Feature", properties: { id: b.id, r: b.r, color: rgb(b.color), op: b.op, ring: rgb(b.ring), strong: b.ring !== "var(--halo)" }, geometry: { type: "Point", coordinates: [b.lon, b.lat] } }))));
    if (s.frame) this.frame(s.frame, all);
  }

  // Everything outside the selected place, so tracts that cross its edge fade there.
  private mask(id: string): GeoJSON.FeatureCollection {
    const g = this.geo.places[id] ?? this.geo.counties[id];
    if (!g) return EMPTY;
    const holes = g.type === "Polygon" ? [g.coordinates[0]] : g.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : [];
    return fc([{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[-115, 39], [-109, 39], [-109, 43], [-115, 43], [-115, 39]], ...holes] } }]);
  }

  private frame(f: NonNullable<StageState["frame"]>, force: boolean) {
    const key = JSON.stringify("region" in f ? "region" : f.geoms.map((g) => (g as any).coordinates?.length)) + (this.state?.sel ?? "") + (this.state?.inside ? "i" : this.state?.flows ? "f" : "");
    if (key === this.framedKey && !force) return;
    this.framedKey = key;
    const opts = { padding: 36, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700 };
    if ("region" in f) { this.map.fitBounds([[-112.65, 40.35], [-111.6, 41.95]], opts); return; }
    const b = new maplibregl.LngLatBounds();
    const ext = (c: any) => (typeof c[0] === "number" ? b.extend(c as [number, number]) : c.forEach(ext));
    f.geoms.forEach((g) => ext((g as any).coordinates));
    if (!b.isEmpty()) this.map.fitBounds(b, { ...opts, padding: f.pad ?? 36, maxZoom: f.maxZoom ?? 14 });
  }

  private drawFlows() {
    if (!this.overlay || !this.Flowmap) return;
    const s = this.state, fl = s?.visible ? s.flows : null;
    if (!fl) { this.overlay.setProps({ layers: [] }); return; }
    const dark = this.mode === "dark";
    // The same look as the current app's flow map (lib/flowmap.ts): straight flows with a half arrowhead, the atlas brick ramp, fading.
    this.overlay.setProps({ layers: [new this.Flowmap({
      id: "atlas-flows",
      data: { locations: fl.places, flows: fl.flows },
      getLocationId: (p: any) => p.id, getLocationName: (p: any) => p.name, getLocationLon: (p: any) => p.lon, getLocationLat: (p: any) => p.lat,
      getFlowOriginId: (f: any) => f.origin, getFlowDestId: (f: any) => f.dest, getFlowMagnitude: (f: any) => f.count,
      colorScheme: [...ATLAS_FLOW_RAMPS[this.mode]], darkMode: dark, flowLinesRenderingMode: "straight", flowLineThicknessScale: 1.5,
      fadeEnabled: true, fadeAmount: 15, adaptiveScalesEnabled: true, locationTotalsEnabled: true, locationLabelsEnabled: false, clusteringEnabled: false,
      highlightColor: SELECTED[this.mode], maxTopFlowsDisplayNum: 5000, pickable: true,
      onHover: (info: any, event: any) => {
        const o = info?.object, e = (event?.srcEvent?.originalEvent ?? event?.srcEvent) as MouseEvent | undefined;
        if (!e) return;
        if (!o) { this.hooks.hover(null, e); return; }
        if (o.type === "flow") { const f = fl.flows.find((x) => x.origin === String(o.origin.id) && x.dest === String(o.dest.id)); this.hooks.hover({ tip: `<b>${(o.count as number).toLocaleString("en-US")}</b> ${f?.name ?? ""}` }, e); }
        else this.hooks.hover({ id: String(o.id) }, e);
      },
      onClick: (info: any) => { const o = info?.object; if (o?.type === "location" && String(o.id) !== fl.place) this.hooks.click(String(o.id)); },
    })] });
  }
}
