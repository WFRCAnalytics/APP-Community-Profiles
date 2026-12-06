// The areas an area is shown among in the "across the region" pop-up, and the reference areas drawn as lines.
// - A city, town or metro township: every one inside the peer counties (site.peers; all of the state's when the list is empty),
//   found by the county that contains its centroid. A Census-designated place (unincorporated) is shown among the CDPs there instead.
// - A county: every county in the state. A workshop area: every workshop area.
// - The AOG, MPO, an RPO or the state: every county, with the area itself as a reference line.
import { centroids, geojson } from "./data";
import type { Db } from "./db";
import { BY_ID } from "./indicators";
import { site } from "./site";

// acs: an ACS indicator; wc: a Wasatch Choice progress measure; pep: the annual population estimate (GPI from 2020, the Census before);
// jobs: the jobs figure (BEA total employment where BEA covers the area, LODES jobs located here elsewhere; data.jobsAt);
// lodes: LODES jobs located here ("jobs"), workers who live here ("workers") or jobs per resident worker ("ratio").
// gpi: GPI's baseline projection of residents ("pop") or households ("hh"), for the state, counties and whole-county areas.
// year: compare this year instead of the one shown (the 2050 projections on the figures).
export type Spread = { kind: "acs" | "wc" | "pep" | "jobs" | "lodes" | "gpi"; id: string; year?: number };

// Counts (residents, households, housing units) only make sense among areas of the same kind: no region or state lines, and no
// pop-up for an area that has no peers of its own kind (the AOG, MPO, an RPO, the state).
export const isCount = (s: Spread) => (s.kind === "pep" || s.kind === "jobs" ? true : s.kind === "lodes" ? s.id !== "ratio" : s.kind === "acs" ? BY_ID[s.id]?.type === "count" : s.id === "pop" || s.id === "hh");
export const SAME_KIND = ["place", "county", "fws"];
export const spreadable = (s: Spread, type: string | undefined) => !!type && (!isCount(s) || SAME_KIND.includes(type));

// Counts span orders of magnitude (a town of a few hundred to a city of 200,000), so their strips and the pop-up use a log scale;
// shares, rates and medians sit in a narrow band and stay linear.
export const useLog = (s: Spread) => isCount(s);

/** A 0-1 position along [lo, hi], on a log scale when `log` (values at or below zero sit at the low end). */
export function scaler(lo: number, hi: number, log: boolean): (v: number) => number {
  if (!log) return (v) => (v - lo) / (hi - lo || 1);
  const a = Math.log10(Math.max(lo, 1e-9)), b = Math.log10(Math.max(hi, 1e-9));
  return (v) => (v <= 0 ? 0 : (Math.log10(v) - a) / (b - a || 1));
}

/** Tick values for a log axis: 1, 2 and 5 times each power of ten, thinned to about `n`; and the domain widened to the outer ticks. */
export function logTicks(lo: number, hi: number, n = 6): { ticks: number[]; lo: number; hi: number } {
  lo = Math.max(lo, 1);
  const all: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) all.push(m * 10 ** e);
  const below = all.filter((t) => t <= lo).at(-1) ?? all[0], above = all.find((t) => t >= hi) ?? all.at(-1)!;
  let ticks = all.filter((t) => t >= below && t <= above);
  if (ticks.length > n) ticks = ticks.filter((t) => String(t).startsWith("1") || t === below || t === above);
  return { ticks, lo: below, hi: above };
}

// Viridis, sampled at nine stops, for the dots: dark purple for the lowest values to yellow for the highest.
const VIRIDIS = ["#440154", "#472d7b", "#3b528b", "#2c728e", "#21918c", "#28ae80", "#5ec962", "#addc30", "#fde725"];
export function viridis(t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (VIRIDIS.length - 1), i = Math.min(VIRIDIS.length - 2, Math.floor(x)), f = x - i;
  const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const a = rgb(VIRIDIS[i]), b = rgb(VIRIDIS[i + 1]);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
}

export interface Peers { type: string; ids: string[]; noun: string; countyOf: Map<string, string> }

const cache = new Map<string, Promise<Peers>>();
export function peersOf(db: Db, type: string, cdp = false, kindOf: (id: string) => string | null | undefined = () => null): Promise<Peers> {
  const base = SAME_KIND.includes(type) ? type : "county", key = base === "place" && cdp ? "cdp" : base;
  if (!cache.has(key)) cache.set(key, (async (): Promise<Peers> => {
    if (base === "place") {
      const [pts, counties] = await Promise.all([centroids(db, "place"), geojson("county")]);
      const all = !site.peers.counties.length;
      const peer = counties.features.filter((f: any) => all || site.peers.counties.includes(f.properties.id));
      const where = all ? site.state.name : `the ${site.peers.label}`;
      const countyOf = new Map<string, string>();
      for (const [id, p] of pts) {
        if (id.startsWith("other") || (kindOf(id) === "CDP") !== cdp) continue;
        const c = peer.find((f: any) => inside(f.geometry, p.lon, p.lat));
        if (c) countyOf.set(id, c.properties.id);
      }
      return { type: "place", ids: [...countyOf.keys()], noun: cdp ? `unincorporated communities (CDPs) in ${where}` : `cities and towns in ${where}`, countyOf };
    }
    const fc = await geojson(base);
    const ids = fc.features.map((f: any) => f.properties.id as string).filter((id: string) => !id.startsWith("other"));
    return { type: key, ids, noun: base === "fws" ? "workshop areas" : `counties in ${site.state.name}`, countyOf: new Map() };
  })().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key)!;
}

// Planar point in polygon (even-odd over every ring), enough for a centroid against county outlines.
function inside(g: any, x: number, y: number): boolean {
  const polys: number[][][][] = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  let hit = false;
  for (const poly of polys) for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

// Reference lines for an area: its county (for a place), the region and the state. An area that is not among the peers (the AOG
// among counties) is drawn as a marked dot on the strip's centre line instead.
export function referencesFor(p: Peers, id: string, counts: boolean): string[] {
  const out: string[] = [];
  if (counts) return out;
  const county = p.countyOf.get(id);
  if (county) out.push(county);
  for (const b of site.benchmarks) if (b !== id && !out.includes(b) && b !== "mpo-wfrc") out.push(b);
  return out;
}

// A simple beeswarm: dots sorted by x, each placed at the smallest vertical offset where it does not overlap one already placed.
export function swarm<T extends { x: number }>(items: T[], r: number): (T & { dy: number })[] {
  const placed: (T & { dy: number })[] = [];
  const d = 2 * r + 0.6;
  for (const it of [...items].sort((a, b) => a.x - b.x)) {
    const near = placed.filter((p) => Math.abs(p.x - it.x) < d);
    let dy = 0;
    for (let k = 0; k < 200; k++) {
      dy = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (d / 2);
      if (near.every((p) => Math.hypot(p.x - it.x, p.dy - dy) >= d)) break;
    }
    placed.push({ ...it, dy });
  }
  return placed;
}
