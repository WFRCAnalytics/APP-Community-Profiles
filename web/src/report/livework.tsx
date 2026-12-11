// The Live and Work figure: the balance diagram of the WFRC Commute Patterns app (commute in, live and work here, commute out: two tapered
// ribbons and a ring of two circling arrows), drawn in the report's colours, with a faint outline of the area behind the ring and the five
// areas most residents work in and most workers live in. In a panel that is tall enough the diagram runs across the top and the two lists
// stand side by side below it; in a wide, short one the lists stack on the right. It fills the space the commute flow map used to take.
import { Circle, G, Line, Path, Polygon, Rect, Svg } from "@react-pdf/renderer";
import { geoMercator, geoPath } from "d3-geo";
import type { ReactElement } from "react";
import { HERE_COLOUR, IN_COLOUR, OUT_COLOUR, Txt, fit, type Fmt } from "./charts";
import { C } from "./theme";

type Feature = GeoJSON.Feature<GeoJSON.Geometry, any>;
const n2 = (n: number) => Math.round(n * 100) / 100;

export interface Segment { label: string; value: number }

export interface LiveWorkProps {
  w: number; h: number; area: Feature | null; fmt: Fmt;
  live: number; inflow: number; outflow: number;
  liveSub: string; inSub: string; outSub: string;
  origins: Segment[]; dests: Segment[];
}

/** The five rows of one list: rank, name and number, and a bar on a pale track. */
function Ranked({ x, y, w, h, title, sub, colour, rows, fmt }: { x: number; y: number; w: number; h: number; title: string; sub: string; colour: string; rows: Segment[]; fmt: Fmt }): ReactElement {
  const step = Math.min(22, (h - 17) / 5), max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <G>
      <Circle cx={n2(x + 3)} cy={n2(y + 4.6)} r={3} fill={colour} />
      <Txt x={x + 10} y={y + 7} s={title} size={7.2} weight={800} />
      <Txt x={x + w} y={y + 7} s={fit(sub, w - 10 - title.length * 7.2 * 0.56 - 8, 6.6)} size={6.6} fill={C.muted} anchor="end" />
      <Line x1={x} x2={x + w} y1={y + 12} y2={y + 12} stroke={C.border} strokeWidth={0.6} />
      {rows.map((r, i) => {
        const ry = y + 17 + i * step, trackW = w - 11, fill = Math.max(2, trackW * (r.value / max));
        return (
          <G key={r.label}>
            <Txt x={x} y={ry + 6.4} s={String(i + 1)} size={6.2} fill={C.faint} weight={700} />
            <Txt x={x + 11} y={ry + 6.4} s={fit(r.label, w - 11 - fmt(r.value).length * 6.6 * 0.55 - 5, 6.8)} size={6.8} />
            <Txt x={x + w} y={ry + 6.4} s={fmt(r.value)} size={6.8} weight={800} anchor="end" />
            <Rect x={x + 11} y={ry + 9.2} width={n2(trackW)} height={2.4} rx={1.2} fill={C.grid} />
            <Rect x={x + 11} y={ry + 9.2} width={n2(fill)} height={2.4} rx={1.2} fill={colour} fillOpacity={0.85} />
          </G>
        );
      })}
    </G>
  );
}

const IN_INK = "#216977", OUT_INK = "#63428f";

/** The Commute Patterns balance diagram in a box of w by h: drawn on a 270-high canvas as the app does, scaled to the box. */
function Diagram({ w, h, area, fmt, live, inflow, outflow, liveSub }: Omit<LiveWorkProps, "origins" | "dests" | "inSub" | "outSub">): ReactElement {
  const R = 88, LMAX = 170, peak = Math.max(inflow, outflow, 1);
  // Each arrow is as long as its flow is large: the larger one LMAX from the ring, the other in proportion (never under 60% of it), so the
  // pair stays balanced and neither runs out to the edge of the plot.
  const lenIn = LMAX * (0.6 + 0.4 * (inflow / peak)), lenOut = LMAX * (0.6 + 0.4 * (outflow / peak));
  // The figures sit above and below their arrows, beside the ring, so the composition is at least as wide as they need.
  const left = Math.min(-R + 36 - lenIn, -R - 108), right = Math.max(R - 36 + lenOut, R + 108);
  const k = Math.min(h / 270, w / (right - left + 20)), W = w / k, H = h / k, cy = H / 2;
  const cx = W / 2 - (left + right) / 2;
  const sw = 12, ahW = 8, ahL = 11, topY = cy - R, botY = cy + R;
  const arc = (a: number, b: number) => `M${n2(cx + R * Math.cos(a))},${n2(cy + R * Math.sin(a))}A${R},${R} 0 0,1 ${n2(cx + R * Math.cos(b))},${n2(cy + R * Math.sin(b))}`;
  const rad = (d: number) => (d * Math.PI) / 180;
  const RW_MAX = 78, RW_MIN = 22, W_TIP = 10, tipLen = 22, overlap = 36;
  const rwIn = Math.max(RW_MAX * (inflow / peak), RW_MIN), rwOut = Math.max(RW_MAX * (outflow / peak), RW_MIN);
  const lTipX = cx - R + overlap, lBodyX = lTipX - tipLen, x0 = lTipX - lenIn, lCP1 = x0 + (lBodyX - x0) * 0.38, lCP2 = x0 + (lBodyX - x0) * 0.78, lAh = W_TIP / 2 + 10;
  const rTipX = cx + R - overlap, rEnd = rTipX + lenOut, rBodyEnd = rEnd - tipLen, rCP1 = rTipX + (rBodyEnd - rTipX) * 0.22, rCP2 = rTipX + (rBodyEnd - rTipX) * 0.62, rAh = rwOut / 2 + 8;
  const lRibbon = `M${n2(x0)},${n2(cy - rwIn / 2)}C${n2(lCP1)},${n2(cy - rwIn / 2)} ${n2(lCP2)},${cy - W_TIP / 2} ${n2(lBodyX)},${cy - W_TIP / 2}L${n2(lBodyX)},${cy + W_TIP / 2}C${n2(lCP2)},${n2(cy + rwIn / 2)} ${n2(lCP1)},${n2(cy + rwIn / 2)} ${n2(x0)},${n2(cy + rwIn / 2)}Z`;
  const rRibbon = `M${n2(rTipX)},${cy - W_TIP / 2}C${n2(rCP1)},${cy - W_TIP / 2} ${n2(rCP2)},${n2(cy - rwOut / 2)} ${n2(rBodyEnd)},${n2(cy - rwOut / 2)}L${n2(rBodyEnd)},${n2(cy + rwOut / 2)}C${n2(rCP2)},${n2(cy + rwOut / 2)} ${n2(rCP1)},${cy + W_TIP / 2} ${n2(rTipX)},${cy + W_TIP / 2}Z`;
  const ltx = cx - R - 58, rtx = cx + R + 58;
  // A faint outline of the area, about 1.4 times the ring across and off its centre, so part lies inside the ring and part outside.
  let outline = "";
  if (area) {
    const s = 250, ox = cx + 22, oy = cy - 6;
    const b = { w: Infinity, s: Infinity, e: -Infinity, n: -Infinity };
    const walk = (c: any): void => { if (typeof c[0] === "number") { b.w = Math.min(b.w, c[0]); b.e = Math.max(b.e, c[0]); b.s = Math.min(b.s, c[1]); b.n = Math.max(b.n, c[1]); } else c.forEach(walk); };
    walk((area.geometry as any).coordinates);
    // The fit uses the area's corners (a MultiPoint), as the tract maps do: it does not depend on the winding of the rings.
    const box: GeoJSON.MultiPoint = { type: "MultiPoint", coordinates: [[b.w, b.s], [b.e, b.n]] };
    outline = geoPath(geoMercator().fitExtent([[ox - s / 2, oy - s / 2], [ox + s / 2, oy + s / 2]], box))(area as any) ?? "";
  }
  const topAH = `${cx + ahL},${topY} ${cx - 2},${topY - ahW} ${cx - 2},${topY + ahW}`, botAH = `${cx - ahL},${botY} ${cx + 2},${botY - ahW} ${cx + 2},${botY + ahW}`;
  const lab = (x: number, y: number, s: string, size: number, fill: string, weight = 800) => <Txt x={x} y={y} s={s} size={size} fill={fill} weight={weight} anchor="middle" />;
  return (
    <G transform={`scale(${n2(k * 1000) / 1000})`}>
      {outline && <Path d={outline} fill={C.sel} fillOpacity={0.1} stroke={C.sel} strokeOpacity={0.35} strokeWidth={0.8} strokeLinejoin="round" />}
      <Path d={lRibbon} fill={IN_COLOUR} fillOpacity={0.16} stroke={IN_COLOUR} strokeOpacity={0.32} strokeWidth={1} />
      <Path d={rRibbon} fill={OUT_COLOUR} fillOpacity={0.16} stroke={OUT_COLOUR} strokeOpacity={0.32} strokeWidth={1} />
      <Circle cx={n2(cx)} cy={n2(cy)} r={R} fill="none" stroke="#e4e8ea" strokeWidth={sw + 2} />
      {lab(ltx, cy - rwIn / 2 - 9, fmt(inflow), 24, IN_INK)}
      {lab(ltx, cy + rwIn / 2 + 17, "WORKERS IN", 12, IN_INK, 700)}
      {lab(rtx, cy - rAh - 6, fmt(outflow), 24, OUT_INK)}
      {lab(rtx, cy + rAh + 17, "RESIDENTS OUT", 12, OUT_INK, 700)}
      <Polygon points={`${n2(lTipX)},${cy} ${n2(lBodyX)},${cy - lAh} ${n2(lBodyX)},${cy + lAh}`} fill={IN_COLOUR} fillOpacity={0.75} />
      <Polygon points={`${n2(rEnd)},${cy} ${n2(rBodyEnd)},${n2(cy - rAh)} ${n2(rBodyEnd)},${n2(cy + rAh)}`} fill={OUT_COLOUR} fillOpacity={0.75} />
      <Path d={arc(rad(-60), rad(90))} fill="none" stroke={HERE_COLOUR} strokeOpacity={0.6} strokeWidth={sw} strokeLinecap="round" />
      <Polygon points={botAH} fill={HERE_COLOUR} fillOpacity={0.8} />
      <Path d={arc(rad(120), rad(270))} fill="none" stroke={HERE_COLOUR} strokeOpacity={0.6} strokeWidth={sw} strokeLinecap="round" />
      <Polygon points={topAH} fill={HERE_COLOUR} fillOpacity={0.8} />
      {lab(cx, cy - 22, "LIVE & WORK", 13, HERE_COLOUR, 400)}
      {lab(cx, cy + 5, fmt(live), 23, C.ink)}
      {lab(cx, cy + 30, fit(liveSub.split(" ")[0] ?? "", 80, 17), 17, HERE_COLOUR, 700)}
    </G>
  );
}

export function LiveWorkDiagram(p: LiveWorkProps): ReactElement {
  const { w, h, fmt, origins, dests } = p;
  const stacked = h >= w * 0.62;
  if (stacked) {
    // Diagram across the top, the two lists as columns beneath.
    const listH = Math.min(h * 0.46, 17 + 5 * 22 + 4), top = h - listH - 8, colW = (w - 24) / 2;
    return (
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Diagram {...p} h={top} />
        <Line x1={0} x2={w} y1={n2(top + 4)} y2={n2(top + 4)} stroke={C.border} strokeWidth={0.6} />
        <Ranked x={0} y={top + 12} w={colW} h={listH} title="Top 5 destinations" sub="where residents work elsewhere" colour={OUT_COLOUR} rows={dests} fmt={fmt} />
        <Ranked x={colW + 24} y={top + 12} w={colW} h={listH} title="Top 5 origins" sub="where workers live elsewhere" colour={IN_COLOUR} rows={origins} fmt={fmt} />
      </Svg>
    );
  }
  const listW = Math.max(100, Math.min(w * 0.36, 172)), cw = w - listW - 12, rows = (h - 6) / 2;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Diagram {...p} w={cw} />
      <Line x1={n2(cw + 6)} x2={n2(cw + 6)} y1={2} y2={h - 2} stroke={C.border} strokeWidth={0.6} />
      <Ranked x={cw + 12} y={0} w={listW} h={rows} title="Top 5 destinations" sub="where residents work elsewhere" colour={OUT_COLOUR} rows={dests} fmt={fmt} />
      <Ranked x={cw + 12} y={rows + 6} w={listW} h={rows} title="Top 5 origins" sub="where workers live elsewhere" colour={IN_COLOUR} rows={origins} fmt={fmt} />
    </Svg>
  );
}
