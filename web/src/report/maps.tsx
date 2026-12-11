// Vector maps for the report, drawn with d3-geo into react-pdf shapes: a tract choropleth of one area. There is no basemap, so a map is crisp at any zoom, works offline and has no tile
// licence to carry. A quiet ground of neighbouring counties gives each map its place, the way a basemap would.
import { Circle, ClipPath, Defs, G, Path, Rect, Svg } from "@react-pdf/renderer";
import { geoArea, geoCentroid, geoMercator, geoPath, type GeoProjection } from "d3-geo";
import type { ReactElement } from "react";
import { NO_DATA, RAMPS, colourFor } from "../lib/classes";
import { Txt, fit, type Fmt } from "./charts";
import { C } from "./theme";

type Feature = GeoJSON.Feature<GeoJSON.Geometry, any>;
const n2 = (n: number) => Math.round(n * 100) / 100;
const LEG = 24;

const GROUND = "#eef1f5";   // the map's page, a little cooler than the panel
const LAND = "#f8f9fb";     // neighbouring counties
const LAND_LINE = "#cbd2dc";
const LABEL = "#7b8596";

const corners = (west: number, south: number, east: number, north: number): GeoJSON.MultiPoint => ({ type: "MultiPoint", coordinates: [[west, south], [east, north]] });
const countyName = (names: Map<string, string>, id: string) => (names.get(id) ?? "").replace(/ County$/, "").toUpperCase();

/** County names placed where there is room, dropping any that would sit on one already placed. */
function countyLabels(context: Feature[], names: Map<string, string>, project: GeoProjection, w: number, h: number, busy: [number, number][]): { x: number; y: number; s: string }[] {
  const out: { x: number; y: number; s: string; box: [number, number, number, number] }[] = [];
  for (const f of context) {
    const s = countyName(names, f.properties.id);
    if (!s) continue;
    const p = project(geoCentroid(f as any) as [number, number]);
    if (!p || p[0] < 14 || p[0] > w - 14 || p[1] < 10 || p[1] > h - 8) continue;
    // A name would only sit on the data where tracts are crowded together, so it is left off there.
    if (busy.filter(([x, y]) => Math.abs(x - p[0]) < 14 && Math.abs(y - p[1]) < 8).length > 3) continue;
    const tw = s.length * 4.8 * 0.55, box: [number, number, number, number] = [p[0] - tw / 2, p[1] - 5, tw, 7];
    if (out.some((o) => box[0] < o.box[0] + o.box[2] && o.box[0] < box[0] + box[2] && box[1] < o.box[1] + o.box[3] && o.box[1] < box[1] + box[3])) continue;
    out.push({ x: p[0], y: p[1] + 2, s, box });
  }
  return out;
}

/** What a tract map is fitted to: where people live. A tract far larger than the typical one (more than eight times the median: a lake,
 *  a mountain range, open range with a town at one edge) would shrink every other tract to a speck, so the frame can leave such tracts
 *  out and let them run past the edge. It takes the tighter of that and the area's outline; with no outsized tract, or fewer than
 *  three left, it is the area's outline. */
export function mapFrame(area: Feature, tracts: Feature[]): Feature | GeoJSON.FeatureCollection {
  if (tracts.length < 4) return area;
  const sizes = tracts.map((t) => geoArea(t as any)), med = [...sizes].sort((a, b) => a - b)[Math.floor(sizes.length / 2)];
  const rest = tracts.filter((_, i) => sizes[i] <= med * 8);
  if (rest.length === tracts.length || rest.length < 3) return area;
  // Whichever is tighter: the area's own outline (a city, whose tracts reach past its limits) or the typical tracts (a county
  // that takes in part of a lake).
  const fc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: rest as any };
  const path = geoPath(geoMercator().fitExtent([[0, 0], [1000, 1000]], area as any));
  const box = (f: any) => { const [[x0, y0], [x1, y1]] = path.bounds(f); return (x1 - x0) * (y1 - y0); };
  return box(fc) < box(area) ? fc : area;
}

export function ChoroplethMap({ w, h, uid, tracts, values, cuts, area, tick, context, names }: {
  w: number; h: number; uid: string; tracts: Feature[]; values: Map<string, number | null>; cuts: number[]; area: Feature; tick: Fmt;
  context: Feature[]; names: Map<string, string>;
}): ReactElement {
  const mh = h - LEG;
  const main = geoMercator().fitExtent([[6, 6], [w - 6, mh - 6]], mapFrame(area, tracts) as any);
  const draw = (project: GeoProjection, outline: number) => {
    const path = geoPath(project);
    return (
      <G>
        {context.map((f) => { const d = path(f as any); return d ? <Path key={f.properties.id} d={d} fill={LAND} stroke={LAND_LINE} strokeWidth={0.4} /> : null; })}
        {tracts.map((t) => {
          const v = values.get(t.properties.id), d = path(t as any);
          return d ? <Path key={t.properties.id} d={d} fill={v == null ? NO_DATA.light : colourFor(v, cuts, "light")} stroke={C.white} strokeWidth={0.09} /> : null;
        })}
        <Path d={path(area as any) ?? ""} fill="none" stroke={C.white} strokeWidth={outline + 0.7} strokeLinejoin="round" />
        <Path d={path(area as any) ?? ""} fill="none" stroke={C.sel} strokeWidth={outline} strokeLinejoin="round" />
      </G>
    );
  };

  const labels = countyLabels(context, names, main, w, mh, tracts.map((t) => main(geoCentroid(t as any) as [number, number])).filter((p): p is [number, number] => !!p));
  const noData = tracts.some((t) => values.get(t.properties.id) == null);
  const classes = RAMPS.light.length;
  const sw = Math.min(28, (w - 8 - (noData ? 40 : 0)) / classes);
  const x0 = (w - sw * classes - (noData ? 36 : 0)) / 2;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Defs><ClipPath id={`m${uid}`}><Rect x={0} y={0} width={w} height={mh} /></ClipPath></Defs>
      <Rect x={0} y={0} width={w} height={mh} fill={GROUND} rx={3} />
      <G clipPath={`url(#m${uid})`}>{draw(main, 0.45)}</G>
      {labels.length >= 2 && labels.map((l) => <Txt key={l.s} x={l.x} y={l.y} s={l.s} size={4.8} fill={LABEL} anchor="middle" weight={600} halo />)}
      {RAMPS.light.map((c, i) => <Rect key={c} x={n2(x0 + i * sw)} y={mh + 5} width={n2(sw - 1)} height={5} fill={c} />)}
      {cuts.map((v, i) => <Txt key={i} x={x0 + (i + 1) * sw - 0.5} y={mh + 18} s={tick(v)} size={5.4} fill={C.muted} anchor="middle" />)}
      {noData && <G><Rect x={n2(x0 + classes * sw + 6)} y={mh + 5} width={8} height={5} fill={NO_DATA.light} /><Txt x={x0 + classes * sw + 17} y={mh + 10} s="No data" size={5.4} fill={C.muted} /></G>}
    </Svg>
  );
}
