// The report's charts, drawn straight with react-pdf's vector primitives (so they are crisp at any zoom and their text is real
// text). Each takes the size of the cell it fills in points and draws inside it. Colour grammar as in the app: lake blue is the
// selected area, brine red the compared one, and the parts of a whole (donut slices) a hue each, from the app's category palette.
import { CATEGORY_COLORS } from "../lib/palette";
import { Circle, G, Line, Path, Rect, Svg, Text } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { C, F, tones } from "./theme";

export interface Row { category: string; series: string; value: number }
export type Fmt = (v: number) => string;
export interface LinePoint { x: number; y: number; lo?: number | null; hi?: number | null }
export interface LineSeries { label: string; color: string; points: LinePoint[]; ref?: boolean; dash?: boolean }

const n2 = (n: number) => Math.round(n * 100) / 100;
/** Rough text width in points for Overpass (about half the font size per character). */
const textW = (s: string, size: number) => s.length * size * 0.5;
const labelW = (s: string, size: number) => s.length * size * 0.52;
export function fit(s: string, width: number, size: number): string {
  const max = Math.max(3, Math.floor(width / (size * 0.53)));
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

interface TxtProps { x: number; y: number; s: string; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number; halo?: boolean }
export function Txt({ x, y, s, size = 6.8, fill = C.ink, anchor = "start", weight = 400, halo = false }: TxtProps): ReactElement {
  const style = { fontFamily: F.body, fontSize: size, fontWeight: weight };
  // A halo is the same text drawn first in a thick white outline, so a label stays readable over lines and fills.
  return halo ? (
    <G>
      <Text x={n2(x)} y={n2(y)} textAnchor={anchor} fill={C.white} stroke={C.white} strokeWidth={2.4} strokeLinejoin="round" style={style}>{s}</Text>
      <Text x={n2(x)} y={n2(y)} textAnchor={anchor} fill={fill} style={style}>{s}</Text>
    </G>
  ) : <Text x={n2(x)} y={n2(y)} textAnchor={anchor} fill={fill} style={style}>{s}</Text>;
}

export const seriesColors = (n: number) => (n > 1 ? [C.sel, C.cmp] : [C.sel]);

/** A row of colour keys; returns the elements and the width used. */
/** Where each key of a legend goes when the row is wrapped to `width`: the row it falls on and its x. */
function legendLayout(items: { label: string }[], width: number): { x: number; row: number }[] {
  let cx = 0, row = 0;
  return items.map((it) => {
    const need = 14 + textW(it.label, 6.6) + 8;
    if (cx > 0 && cx + need > width) { row++; cx = 0; }
    const at = { x: cx, row };
    cx += need;
    return at;
  });
}
export const legendRows = (items: { label: string }[], width: number) => 1 + Math.max(0, ...legendLayout(items, width).map((p) => p.row));

/** A row of colour keys, wrapped onto more rows when `width` is given and they do not fit. */
/** A row of keys: a swatch for each area or part, a second swatch for the compared area's tone, or a short line for a reference line. */
export function Legend({ items, x = 0, y, width = Infinity }: { items: { label: string; color: string; second?: string; line?: "solid" | "dash" }[]; x?: number; y: number; width?: number }): ReactElement {
  const where = legendLayout(items.map((it) => ({ label: it.second ? `${it.label}  ` : it.label })), width);
  return (
    <G>
      {items.map((it, i) => (
        <G key={it.label}>
          {it.line
            ? <Line x1={n2(x + where[i].x)} x2={n2(x + where[i].x + 7)} y1={n2(y + where[i].row * 9 - 2.5)} y2={n2(y + where[i].row * 9 - 2.5)} stroke={it.color} strokeWidth={1.4} strokeDasharray={it.line === "dash" ? "2.5 1.5" : undefined} />
            : <Rect x={n2(x + where[i].x)} y={n2(y + where[i].row * 9 - 6)} width={6.5} height={6.5} rx={1.2} fill={it.color} />}
          {it.second && <Rect x={n2(x + where[i].x + 7.5)} y={n2(y + where[i].row * 9 - 6)} width={6.5} height={6.5} rx={1.2} fill={it.second} />}
          <Txt x={x + where[i].x + (it.second ? 17 : 9.5)} y={y + where[i].row * 9} s={it.label} size={6.6} fill={C.muted} />
        </G>
      ))}
    </G>
  );
}

const LEGEND_H = 13;

// ---- bars ---------------------------------------------------------------------------------------------------------

export function BarChart({ rows, order, series, w, h, fmt, max }: { rows: Row[]; order: string[]; series: string[]; w: number; h: number; fmt: Fmt; max?: number }): ReactElement {
  const cols = seriesColors(series.length);
  const top = series.length > 1 ? LEGEND_H : 0;
  const cats = order.filter((c) => rows.some((r) => r.category === c));
  const n = Math.max(1, cats.length), ns = series.length;
  const avail = h - top;
  // Rows keep a natural pitch instead of stretching over the cell: a few bars stay slim and sit together (a little above centre),
  // many bars share the height and shrink to fit.
  const pitch = Math.min(ns > 1 ? 32 : 26, avail / n);
  const block = pitch * n;
  const start = top + (avail - block) * 0.3;
  const th = ns > 1 ? Math.max(2.5, Math.min(9, (pitch - 4) / 2)) : Math.max(2.5, Math.min(13, pitch * 0.5));
  const fs = Math.max(5.4, Math.min(6.8, pitch * 0.42 + 1.2));
  const lw = Math.min(w * 0.5, Math.max(40, Math.max(0, ...cats.map((c) => labelW(c, fs))) + 12));
  const barW = Math.max(10, w - lw - 30);
  const peak = max ?? Math.max(1e-9, ...rows.map((r) => r.value));
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {ns > 1 && <Legend y={8} items={series.map((s, i) => ({ label: s, color: cols[i] }))} />}
      {cats.map((cat, i) => {
        const y0 = start + i * pitch + (pitch - (th * ns + (ns - 1))) / 2;
        return (
          <G key={cat}>
            <Txt x={0} y={start + i * pitch + pitch / 2 + fs * 0.35} s={fit(cat, lw - 4, fs)} size={fs} fill={C.ink} />
            {series.map((s, j) => {
              const r = rows.find((x) => x.category === cat && x.series === s);
              if (!r) return null;
              const len = Math.max(0.8, (Math.max(0, r.value) / peak) * barW);
              const y = y0 + j * (th + 1);
              return (
                <G key={s}>
                  <Rect x={lw} y={n2(y)} width={n2(len)} height={n2(th)} rx={Math.min(1.8, th / 2)} fill={cols[j]} />
                  <Txt x={lw + len + 2.5} y={y + th / 2 + 2.1} s={fmt(r.value)} size={Math.min(6.4, th + 1.6)} fill={ns > 1 ? cols[j] : C.muted} weight={600} />
                </G>
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}

function wrapWords(text: string, chars: number, max = 3): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && (line + " " + word).length > chars) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  const out = lines.slice(0, max);
  if (lines.length > max) out[max - 1] = `${out[max - 1].slice(0, Math.max(1, chars - 1))}\u2026`;
  return out.map((l) => (l.length > chars + 2 ? `${l.slice(0, chars)}\u2026` : l));
}

/** Vertical bars, for a few ordered categories (travel time, vehicles): they fill a squarish cell where horizontal bars would leave it empty. */
export function ColumnChart({ rows, order, series, w, h, fmt, max }: { rows: Row[]; order: string[]; series: string[]; w: number; h: number; fmt: Fmt; max?: number }): ReactElement {
  const cols = seriesColors(series.length);
  const top = series.length > 1 ? LEGEND_H : 0;
  const cats = order.filter((c) => rows.some((r) => r.category === c));
  const n = Math.max(1, cats.length), ns = series.length;
  const slot = w / n;
  const fs = 5.8;
  const chars = Math.max(5, Math.floor((slot - 2) / (fs * 0.5)));
  const labels = cats.map((c) => wrapWords(c, chars));
  const lines = Math.max(1, ...labels.map((l) => l.length));
  const labelH = lines * 7 + 4;
  const base = h - labelH, plotTop = top + 10;
  const peak = max ?? Math.max(1e-9, ...rows.map((r) => r.value));
  const bw = Math.max(3, Math.min(30, (slot * 0.72 - (ns - 1) * 1.5) / ns));
  const group = bw * ns + (ns - 1) * 1.5;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {ns > 1 && <Legend y={8} items={series.map((s, i) => ({ label: s, color: cols[i] }))} />}
      <Line x1={0} x2={w} y1={n2(base)} y2={n2(base)} stroke={C.grid} strokeWidth={0.7} />
      {cats.map((cat, i) => {
        const x0 = i * slot + (slot - group) / 2;
        return (
          <G key={cat}>
            {series.map((s, j) => {
              const r = rows.find((x) => x.category === cat && x.series === s);
              if (!r) return null;
              const bh = Math.max(0.8, (Math.max(0, r.value) / peak) * (base - plotTop));
              const x = x0 + j * (bw + 1.5);
              return (
                <G key={s}>
                  <Rect x={n2(x)} y={n2(base - bh)} width={n2(bw)} height={n2(bh)} rx={Math.min(1.6, bw / 2)} fill={cols[j]} />
                  <Txt x={x + bw / 2} y={base - bh - 2.2} s={fmt(r.value)} size={Math.min(6.2, Math.max(5, slot / (ns * 4.4)))} fill={ns > 1 ? cols[j] : C.muted} weight={600} anchor="middle" />
                </G>
              );
            })}
            {labels[i].map((l, k) => <Txt key={k} x={i * slot + slot / 2} y={base + 7.5 + k * 7} s={l} size={fs} fill={C.ink} anchor="middle" />)}
          </G>
        );
      })}
    </Svg>
  );
}

// ---- diverging bars ------------------------------------------------------------------------------------------------

// Commute out is violet, in is teal, and live and work here is grey: three hues that stay apart, and none is the blue or brick of the selected and compared areas.
export const OUT_COLOUR = "#8e6bb8", IN_COLOUR = "#3f97a6";

/** Two directions on one axis: `left` bars run left from a centre line and `right` bars run right, on one scale. Rows may carry a `group`
 * heading (earnings, industry, age). */
export function DivergingChart({ rows, w, h, leftLabel, rightLabel, fmt }: { rows: { label: string; group?: string; left: number; right: number }[]; w: number; h: number; leftLabel: string; rightLabel: string; fmt: Fmt }): ReactElement {
  const fs = 6.4;
  const lw = Math.min(w * 0.4, Math.max(40, Math.max(...rows.map((r) => labelW(r.label, fs))) + 10));
  const half = (w - lw) / 2;
  const x0 = lw + half;
  const peak = Math.max(1e-9, ...rows.flatMap((r) => [r.left, r.right]));
  const room = half - 26;
  const heads = new Set(rows.map((r) => r.group).filter(Boolean)).size;
  const top = 15;
  const pitch = Math.min(20, (h - top) / (rows.length + heads * 0.9));
  const th = Math.max(3, Math.min(10, pitch * 0.58));
  let y = top;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Rect x={0} y={1.5} width={6.5} height={6.5} rx={1.5} fill={OUT_COLOUR} />
      <Txt x={10} y={7.4} s={`${leftLabel}`} size={6.6} fill={C.muted} />
      <Txt x={w - 2} y={7.4} s={`${rightLabel}`} size={6.6} fill={C.muted} anchor="end" />
      <Rect x={w - 4 - textW(rightLabel, 6.6) - 10} y={1.5} width={6.5} height={6.5} rx={1.5} fill={IN_COLOUR} />
      <Line x1={n2(x0)} x2={n2(x0)} y1={top - 3} y2={n2(h)} stroke={C.grid} strokeWidth={0.8} />
      {rows.map((r, i) => {
        const head = r.group && r.group !== rows[i - 1]?.group;
        if (head) y += pitch * 0.9;
        const cy = y + pitch / 2;
        const lenL = (r.left / peak) * room, lenR = (r.right / peak) * room;
        y += pitch;
        return (
          <G key={`${r.group}|${r.label}`}>
            {head && <Txt x={0} y={cy - pitch * 0.62} s={r.group!.toUpperCase()} size={5.4} fill={C.navy} weight={700} />}
            <Txt x={0} y={cy + fs * 0.35} s={fit(r.label, lw - 6, fs)} size={fs} />
            <Rect x={n2(x0 - lenL)} y={n2(cy - th / 2)} width={n2(Math.max(0.6, lenL))} height={th} rx={Math.min(1.6, th / 2)} fill={OUT_COLOUR} />
            <Rect x={n2(x0)} y={n2(cy - th / 2)} width={n2(Math.max(0.6, lenR))} height={th} rx={Math.min(1.6, th / 2)} fill={IN_COLOUR} />
            <Txt x={x0 - lenL - 2.5} y={cy + 2.1} s={fmt(r.left)} size={5.8} fill={C.muted} weight={600} anchor="end" />
            <Txt x={x0 + lenR + 2.5} y={cy + 2.1} s={fmt(r.right)} size={5.8} fill={C.muted} weight={600} />
          </G>
        );
      })}
    </Svg>
  );
}

export const HERE_COLOUR = "#8a93a5";

/** Three aligned columns of bars (commute out, live and work here, commute in) for the same classes, each bar a share of its own group, so
 * groups of very different size compare. Rows may carry a `group` heading (earnings, industry, age). */
export function TripleChart({ rows, w, h, fmt }: { rows: { group: string; label: string; out: number; here: number; inn: number }[]; w: number; h: number; fmt: Fmt }): ReactElement {
  const fs = 6.4;
  const lw = Math.min(w * 0.36, Math.max(40, Math.max(...rows.map((r) => labelW(r.label, fs))) + 8));
  const gap = 6;
  const colW = (w - lw - gap * 2) / 3;
  const room = colW - 22;
  const peak = Math.max(1e-9, ...rows.flatMap((r) => [r.out, r.here, r.inn]));
  const heads = new Set(rows.map((r) => r.group)).size;
  const top = 14;
  const pitch = Math.min(18, (h - top) / (rows.length + heads * 0.9));
  const th = Math.max(3, Math.min(9, pitch * 0.56));
  const cols: { key: "out" | "here" | "inn"; label: string; colour: string }[] = [
    { key: "out", label: "Commute out", colour: OUT_COLOUR }, { key: "here", label: "Live & work", colour: HERE_COLOUR }, { key: "inn", label: "Commute in", colour: IN_COLOUR },
  ];
  let y = top;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {cols.map((c, i) => <Txt key={c.key} x={lw + i * (colW + gap)} y={7.4} s={fit(c.label, colW, 6.4)} size={6.4} fill={c.colour} weight={700} />)}
      {rows.map((r, i) => {
        const head = r.group !== rows[i - 1]?.group;
        if (head) y += pitch * 0.9;
        const cy = y + pitch / 2;
        y += pitch;
        return (
          <G key={`${r.group}|${r.label}`}>
            {head && <Txt x={0} y={cy - pitch * 0.62} s={r.group.toUpperCase()} size={5.4} fill={C.navy} weight={700} />}
            <Txt x={0} y={cy + fs * 0.35} s={fit(r.label, lw - 6, fs)} size={fs} />
            {cols.map((c, k) => {
              const v = r[c.key], x0 = lw + k * (colW + gap), len = (v / peak) * room;
              return (
                <G key={c.key}>
                  <Rect x={n2(x0)} y={n2(cy - th / 2)} width={n2(Math.max(0.6, len))} height={th} rx={Math.min(1.6, th / 2)} fill={c.colour} />
                  <Txt x={x0 + len + 2.5} y={cy + 2.1} s={fmt(v)} size={5.8} fill={C.muted} weight={600} />
                </G>
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}

// ---- donut --------------------------------------------------------------------------------------------------------

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const p = (r: number, a: number) => `${n2(cx + r * Math.sin(a))},${n2(cy - r * Math.cos(a))}`;
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)}A${r1},${r1} 0 ${big} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0},${r0} 0 ${big} 0 ${p(r0, a0)}Z`;
}

function Ring({ cx, cy, r0, r1, values, colors }: { cx: number; cy: number; r0: number; r1: number; values: number[]; colors: string[] }): ReactElement {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  let a = 0;
  return (
    <G>
      {values.map((v, i) => {
        const span = (Math.max(0, v) / total) * Math.PI * 2;
        const d = span > 0.0005 ? arc(cx, cy, r0, r1, a + (span > 0.04 ? 0.01 : 0), a + span - (span > 0.04 ? 0.01 : 0)) : "";
        a += span;
        return d ? <Path key={i} d={d} fill={colors[i % colors.length]} /> : null;
      })}
    </G>
  );
}

/** A donut: a hue for each part (a compared area as the inner ring), the largest part's share in the hole, and beside it a row for
 *  each part with its value and, for one area, a thin bar at its share: the same numbers read exactly. */
export function DonutChart({ rows, order, series, w, h, fmt }: { rows: Row[]; order: string[]; series: string[]; w: number; h: number; fmt: Fmt }): ReactElement {
  const cats = order.filter((c) => rows.some((r) => r.category === c));
  const two = series.length > 1;
  const top = two ? LEGEND_H : 0;
  const r = Math.max(10, Math.min((h - top) / 2 - 1, w * 0.26, 74));
  const cx = r + 1, cy = top + (h - top) / 2;
  const val = (cat: string, s: string) => rows.find((x) => x.category === cat && x.series === s)?.value ?? 0;
  // A hue for each part, as in the app; men and women keep the pyramid's colours, as the app's sex donut does.
  const sexes = cats.length === 2 && cats[0] === "Men" && cats[1] === "Women";
  const colors = sexes ? [C.male, C.female] : cats.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]);
  const lx = 2 * r + 14;
  const colA = w, colB = w - 30;
  // A long label wraps onto a second line (the legend is taller, not cut short); with many labels it falls back to one line each.
  const room = (two ? colB - 4 : colA - 6) - lx - 10 - (two ? 30 : 24);
  const chars = Math.max(6, Math.floor(room / (6.6 * 0.47)));
  const wrapped = cats.map((c) => wrapWords(c, chars, 2));
  const barRow = two ? 0 : 6; // room under each label for its share bar
  const natural = wrapped.reduce((t, l) => t + l.length * 7.6 + 5 + barRow, 0);
  const tall = natural <= h - top - 2;
  const lines = cats.map((c, i) => (tall ? wrapped[i] : [fit(c, room, 6.6)]));
  const heights = lines.map((l) => (tall ? l.length * 7.6 + 5 + barRow : Math.min(14, (h - top - 2) / Math.max(1, cats.length))));
  const lead = two ? -1 : cats.reduce((best, c, i) => (val(c, series[0]) > val(cats[best], series[0]) ? i : best), 0);
  const barW = colA - lx - 10;
  const used = heights.reduce((t, x) => t + x, 0);
  const rowTop = (i: number) => top + (h - top - used) / 2 + heights.slice(0, i).reduce((t, x) => t + x, 0);
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {two && <Legend y={8} items={series.map((s, i) => ({ label: s, color: seriesColors(2)[i] }))} />}
      {two ? (
        <G>
          <Ring cx={cx} cy={cy} r0={r * 0.72} r1={r} values={cats.map((c) => val(c, series[0]))} colors={colors} />
          <Ring cx={cx} cy={cy} r0={r * 0.4} r1={r * 0.66} values={cats.map((c) => val(c, series[1]))} colors={colors} />
        </G>
      ) : (
        <G>
          <Ring cx={cx} cy={cy} r0={r * 0.6} r1={r} values={cats.map((c) => val(c, series[0]))} colors={colors} />
          {r >= 26 && lead >= 0 && <Txt x={cx} y={cy + 2.5} s={fmt(val(cats[lead], series[0]))} size={Math.min(14, r * 0.3)} fill={C.ink} weight={800} anchor="middle" />}
          {r >= 34 && lead >= 0 && <Txt x={cx} y={cy + 2.5 + Math.min(14, r * 0.3) * 0.75} s={fit(cats[lead], r * 1.05, 5.2)} size={5.2} fill={C.muted} anchor="middle" />}
        </G>
      )}
      {two && <Txt x={cx} y={cy + 2} s="outer / inner" size={4.8} fill={C.faint} anchor="middle" />}
      {cats.map((cat, i) => {
        const y = rowTop(i) + (tall && lines[i].length > 1 ? 7 : heights[i] / 2 + 2.2);
        return (
          <G key={cat}>
            <Rect x={lx} y={n2(y - 6)} width={6.5} height={6.5} rx={1.5} fill={colors[i]} />
            {lines[i].map((l, k) => <Txt key={k} x={lx + 10} y={y + k * 7.6} s={l} size={6.6} />)}
            {two ? (
              <G>
                <Txt x={colB} y={y} s={fmt(val(cat, series[0]))} size={6.4} fill={C.sel} weight={600} anchor="end" />
                <Txt x={colA} y={y} s={fmt(val(cat, series[1]))} size={6.4} fill={C.cmp} weight={600} anchor="end" />
              </G>
            ) : (
              <G>
                <Txt x={colA} y={y} s={fmt(val(cat, series[0]))} size={6.6} weight={600} anchor="end" />
                {tall && <Rect x={lx + 10} y={n2(y + (lines[i].length - 1) * 7.6 + 3)} width={n2(Math.max(0.8, Math.min(1, val(cat, series[0])) * barW))} height={2.4} rx={1.2} fill={colors[i]} />}
              </G>
            )}
          </G>
        );
      })}
    </Svg>
  );
}

// ---- one 100% bar per area ----------------------------------------------------------------------------------------

/** One 100% bar per row of `series`, split into the categories. `plain` keeps the row labels neutral (they name groups, not areas). */
export function StackedChart({ rows, order, series, w, h, fmt, plain = false }: { rows: Row[]; order: string[]; series: string[]; w: number; h: number; fmt: Fmt; plain?: boolean }): ReactElement {
  const cats = order.filter((c) => rows.some((r) => r.category === c));
  const lw = series.length > 1 ? Math.min(w * 0.34, Math.max(...series.map((s) => textW(s, 6.6))) + 8) : 0;
  const bw = w - lw;
  const two = series.length > 1 && !plain;
  const barTones = series.map((_, j) => tones(two && j ? C.cmp : C.sel, cats.length));
  const items = cats.map((c, i) => ({ label: c, color: barTones[0][i], second: two ? barTones[1][i] : undefined }));
  const top = legendRows(items, w - (two ? 8 : 0)) * 9 + 8;
  const bh = Math.min(30, Math.max(10, (h - top) / series.length - 12));
  const pitch = Math.min(bh + 18, (h - top) / series.length);
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Legend y={8} items={items} width={w - (two ? 8 : 0)} />
      {series.map((s, j) => {
        const y = top + j * pitch + (pitch - bh) / 2;
        const total = cats.reduce((a, c) => a + (rows.find((r) => r.category === c && r.series === s)?.value ?? 0), 0) || 1;
        let x = lw;
        return (
          <G key={s}>
            {lw > 0 && <Txt x={0} y={y + bh / 2 + 2.3} s={fit(s, lw - 4, 6.6)} fill={plain ? C.ink : seriesColors(2)[j]} weight={700} />}
            {cats.map((c, i) => {
              const v = rows.find((r) => r.category === c && r.series === s)?.value ?? 0;
              const sw = (v / total) * bw;
              const at = x;
              x += sw;
              const dark = i === 0 || (cats.length > 4 && i < cats.length / 2);
              return (
                <G key={c}>
                  <Rect x={n2(at + 0.5)} y={n2(y)} width={n2(Math.max(0, sw - 1))} height={n2(bh)} rx={1.2} fill={barTones[j][i]} />
                  {sw > 24 && <Txt x={at + 5} y={y + bh / 2 + 2.2} s={fmt(v)} size={6.4} fill={dark ? C.white : C.ink} weight={700} />}
                </G>
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}

// ---- lines --------------------------------------------------------------------------------------------------------

/** Lines over the years. Up to four lines are named at their ends (name, then the value) instead of in a legend, the labels kept
 *  apart; more lines keep a legend. Each line is marked at the year to mark. */
export function LineChart({ series, w, h, fmt, tick, highlight, zero }: { series: LineSeries[]; w: number; h: number; fmt: Fmt; tick?: Fmt; highlight?: number; zero?: boolean }): ReactElement {
  const named = series.length > 1 && series.length <= 4;
  const two = series.length > 4;
  const tf = tick ?? fmt;
  const all = series.flatMap((s) => s.points);
  const xs = all.map((p) => p.x);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let lo = Math.min(...all.map((p) => p.lo ?? p.y)), hi = Math.max(...all.map((p) => p.hi ?? p.y));
  if (zero) lo = Math.min(0, lo);
  const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.1 || 1;
  if (!zero) lo -= pad;
  hi += pad;
  const ticks = [0, 1, 2, 3].map((i) => lo + ((hi - lo) * i) / 3);
  const endW = named ? Math.max(...series.map((s) => Math.max(s.label.length * 6.2 * 0.5, fmt(s.points[s.points.length - 1]?.y ?? 0).length * 6.8 * 0.55))) + 10 : 8;
  const L = Math.max(...ticks.map((t) => tf(t).length * 6 * 0.58)) + 6, R = Math.min(w * 0.36, endW), T = two ? LEGEND_H + 2 : 6, B = 13;
  const X = (x: number) => L + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (w - L - R);
  const Y = (y: number) => T + (h - T - B) - ((y - lo) / (hi - lo || 1)) * (h - T - B);
  const years = [...new Set(xs)].sort((a, b) => a - b);
  const want = Math.max(2, Math.min(6, Math.floor((w - L) / 38)));
  // Each line is marked at its point at (or the latest before) the year to mark, as in the app; with no limit (the latest year shown,
  // model.ts mark) every line marks its own latest point and the guide stands at the latest of them.
  const markOf = (pts: LineSeries["points"]) => (highlight == null ? pts[pts.length - 1] : pts.filter((p) => p.x <= highlight).pop() ?? pts[0]);
  // A projection (dash, not a reference) is not marked: it is the future. The guide stands at the marked year of the other lines.
  const marked = series.filter((s) => !s.ref && !s.dash && s.points.length);
  const guide = highlight == null ? null : Number.isFinite(highlight) ? highlight
    : marked.length ? Math.max(...marked.map((s) => markOf([...s.points].sort((a, b) => a.x - b.x)).x)) : null;
  // A line that stops well short of the right edge (the history before a projection) carries its value at its mark, not at the edge.
  const early = (s: LineSeries) => Math.max(...s.points.map((p) => p.x)) < x1 - (x1 - x0) * 0.04;
  // The x axis carries multiples of 5 only (thinned to multiples of 10, then 20, when the width cannot hold them); a range with none keeps the old spread.
  const fives: number[] = [];
  for (let y = Math.ceil(x0 / 5) * 5; y <= x1; y += 5) fives.push(y);
  let step = 1;
  while (fives.length / step > 1 && (w - L - R) / Math.ceil(fives.length / step) < 26) step *= 2;
  const shown = fives.length ? fives.filter((_, i) => i % step === 0) : years.filter((_, i) => i === years.length - 1 || i % Math.max(1, Math.ceil(years.length / want)) === 0).filter((x, _i, a) => x === a[a.length - 1] || a[a.length - 1] - x >= (x1 - x0) / (want * 1.6));
  // Data labels: the census years, the latest observed year, the projection's multiples of 5 and its final year (and the marked year). Where two
  // would touch, the more important one stays: the mark, the end of a line and the latest year first, then census years, then the 5s.
  const CENSUS = new Set([1990, 2000, 2010, 2020]);
  const lastHistX = Math.max(...series.filter((s) => !s.dash && !s.ref).flatMap((s) => s.points.map((p) => p.x)), -Infinity);
  // End labels: each named line's name and last value beside its end, pushed apart (17pt per label) and kept inside the plot. When the
  // marked year is each line's last, the value sits in the end label; otherwise the value stays at the mark and the end shows the name.
  const atEnd = guide == null || !Number.isFinite(highlight ?? NaN) || marked.every((s) => markOf([...s.points].sort((a, b) => a.x - b.x)).x === Math.max(...s.points.map((p) => p.x)));
  const ends = named ? series.filter((s) => s.points.length && !early(s)).map((s) => { const last = [...s.points].sort((a, b) => a.x - b.x).pop()!; return { s, last, y: Y(last.y) }; }).sort((a, b) => a.y - b.y) : [];
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 17) ends[i].y = ends[i - 1].y + 17;
  const over = ends.length ? ends[ends.length - 1].y + 8 - (h - B) : 0;
  if (over > 0) ends.forEach((e) => (e.y -= over));
  // Each label sits on its own point, directly above it, and never slides sideways (at the left or right edge it starts or ends at the point
  // and runs inward). Where two would touch the less important one is left out, not moved. A faint line from each labelled point down to the
  // axis, and that year's bold tick and name, tie the figure to its year. A history point is a solid dot, a projected point a hollow one.
  const taken = new Map<string, { a: number; b: number }[]>();
  const axisAt: number[] = []; // where the bold year names stand on the axis: two never closer than 19pt
  const pointLabels = (s: LineSeries, pts: LineSeries["points"], mark: LineSeries["points"][number] | null, dash: boolean) => {
    const lastX = pts[pts.length - 1].x;
    const endShown = named && !early(s) && (atEnd || dash); // the end label already carries the last value
    const cand = pts.flatMap((p) => {
      if (dash && p.x <= lastHistX) return []; // the history already labels the join
      const pri = p === mark || p.x === lastX || (!dash && p.x === lastHistX) ? 0 : CENSUS.has(p.x) ? 1 : dash && p.x % 5 === 0 ? 2 : -1;
      if (pri < 0 || (endShown && p.x === lastX)) return [];
      return [{ p, pri }];
    }).sort((a, b) => a.pri - b.pri || b.p.x - a.p.x);
    const placed = taken.get(s.color) ?? [];
    taken.set(s.color, placed); // a history and its projection share one colour and one set of labels
    const out: { p: LineSeries["points"][number]; x: number; y: number; anchor: "start" | "middle" | "end" }[] = [];
    if (endShown) axisAt.push(X(lastX));
    if (mark) axisAt.push(X(mark.x));
    for (const c of cand) {
      const wd = fmt(c.p.y).length * 3.6 + 2, cx = X(c.p.x);
      if (c.p !== mark && axisAt.some((q) => Math.abs(q - cx) < 19)) continue;
      let anchor: "start" | "middle" | "end" = "middle", tx = cx, a = cx - wd / 2, b = cx + wd / 2;
      if (a < L - 1) { anchor = "start"; tx = cx - 3; a = tx; b = tx + wd; }
      else if (b > w - 2) { anchor = "end"; tx = cx + 3; b = tx; a = tx - wd; }
      if (placed.every((q) => b + 3 <= q.a || a - 3 >= q.b)) { placed.push({ a, b }); axisAt.push(cx); out.push({ p: c.p, x: tx, y: Math.max(T + 6, Y(c.p.y) - 6), anchor }); }
    }
    return out;
  };
  const plan = series.map((s) => {
    if (s.ref || !s.points.length) return null;
    const pts = [...s.points].sort((a, b) => a.x - b.x), dash = !!s.dash, mark = dash ? null : markOf(pts);
    const labels = pointLabels(s, pts, mark, dash);
    const last = pts[pts.length - 1];
    // Points that carry a dot and a drop line: the labelled ones, the mark, and the end of a line whose value sits in its end label.
    const dots = new Map<number, LineSeries["points"][number]>();
    labels.forEach((l) => dots.set(l.p.x, l.p));
    if (mark) dots.set(mark.x, mark);
    if (named && !early(s) && (atEnd || dash)) dots.set(last.x, last);
    return { s, pts, dash, mark, labels, dots };
  });
  const hl = series.filter((s) => !s.ref).length === 1 ? series.find((s) => !s.ref)!.color : C.ink;
  const stemYears = new Set(plan.flatMap((p) => (p ? [...p.dots.keys()] : [])));
  const ticksAt = new Set([...fives, ...stemYears]);
  const names = [...new Set([...shown.filter((x) => ![...stemYears].some((y) => Math.abs(X(y) - X(x)) < 22)), ...stemYears])];
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {two && <Legend y={8} items={series.map((s) => ({ label: s.label, color: s.color, line: s.ref ? (s.dash ? ("dash" as const) : ("solid" as const)) : undefined }))} />}
      {ticks.map((t, i) => (
        <G key={i}>
          <Line x1={L} x2={w - R} y1={n2(Y(t))} y2={n2(Y(t))} stroke={C.grid} strokeWidth={0.6} />
          <Txt x={L - 3} y={Y(t) + 2.2} s={tf(t)} size={6} fill={C.faint} anchor="end" />
        </G>
      ))}
      {[...ticksAt].map((x) => <Line key={`t${x}`} x1={n2(X(x))} x2={n2(X(x))} y1={h - B} y2={h - B + (stemYears.has(x) ? 3.4 : 2)} stroke={stemYears.has(x) ? hl : C.faint} strokeWidth={stemYears.has(x) ? 1.1 : 0.6} />)}
      {names.map((x) => <Txt key={x} x={X(x)} y={h - 2} s={String(x)} size={6} fill={stemYears.has(x) ? hl : C.faint} weight={stemYears.has(x) ? 800 : 400} anchor="middle" />)}
      {guide != null && guide >= x0 && guide <= x1 && <Line x1={n2(X(guide))} x2={n2(X(guide))} y1={T} y2={h - B} stroke={C.faint} strokeWidth={0.6} strokeDasharray="2 2" />}
      {plan.flatMap((pl) => (pl ? [...pl.dots.values()].filter((p) => p.x !== guide).map((p) => <Line key={`s${pl.s.label}${p.x}`} x1={n2(X(p.x))} x2={n2(X(p.x))} y1={n2(Y(p.y) + 3)} y2={h - B} stroke={pl.s.color} strokeOpacity={0.4} strokeWidth={0.6} strokeDasharray="1.5 1.5" />) : []))}
      {series.map((s, si) => {
        const pl = plan[si];
        const pts = [...s.points].sort((a, b) => a.x - b.x);
        if (!pts.length) return null;
        const d = pts.map((p, i) => `${i ? "L" : "M"}${n2(X(p.x))},${n2(Y(p.y))}`).join("");
        if (s.ref) return pts.length > 1 ? <Path key={s.label} d={d} stroke={s.color} strokeWidth={1.1} strokeDasharray={s.dash ? "3 2" : undefined} fill="none" strokeLinejoin="round" /> : null;
        // The band runs over the points that have one (a projection's scenarios start a few years in).
        const bp = pts.filter((p) => p.lo != null && p.hi != null);
        const banded = bp.length > 1;
        const band = banded ? `${bp.map((p, i) => `${i ? "L" : "M"}${n2(X(p.x))},${n2(Y(p.hi!))}`).join("")}${[...bp].reverse().map((p) => `L${n2(X(p.x))},${n2(Y(p.lo!))}`).join("")}Z` : "";
        if (s.dash) {
          return (
            <G key={s.label}>
              {banded && <Path d={band} fill={s.color} fillOpacity={0.1} />}
              {pts.length > 1 ? <Path d={d} stroke={s.color} strokeWidth={1.5} strokeDasharray="4 3" fill="none" strokeLinejoin="round" /> : null}
              {[...pl!.dots.values()].map((p) => <Circle key={`d${p.x}`} cx={n2(X(p.x))} cy={n2(Y(p.y))} r={2.3} fill={C.white} stroke={s.color} strokeWidth={1.3} />)}
              {pl!.labels.map((l) => <Txt key={`v${l.p.x}`} x={l.x} y={l.y} s={fmt(l.p.y)} size={6.4} fill={s.color} weight={700} anchor={l.anchor} halo />)}
            </G>
          );
        }
        const mark = pl!.mark!;
        return (
          <G key={s.label}>
            {banded && <Path d={band} fill={s.color} fillOpacity={0.13} />}
            {pts.length > 1 ? <Path d={d} stroke={s.color} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            {[...pl!.dots.values()].map((p) => <Circle key={`d${p.x}`} cx={n2(X(p.x))} cy={n2(Y(p.y))} r={p === mark ? 2.7 : 2.2} fill={s.color} stroke={C.white} strokeWidth={p === mark ? 1.1 : 0.8} />)}
            {pl!.labels.map((l) => <Txt key={`v${l.p.x}`} x={l.x} y={l.y} s={fmt(l.p.y)} size={6.4} fill={s.color} weight={700} anchor={l.anchor} halo />)}
          </G>
        );
      })}
      {ends.map(({ s, last, y }) => (
        <G key={`end-${s.label}`}>
          <Txt x={w - R + 5} y={y - 1} s={s.label} size={6.2} fill={s.ref ? C.muted : s.color} weight={700} />
          {(atEnd || s.dash) && <Txt x={w - R + 5} y={y + 7} s={fmt(last.y)} size={s.ref ? 6.4 : 6.8} fill={s.ref ? C.muted : C.ink} weight={s.ref ? 600 : 800} />}
        </G>
      ))}
    </Svg>
  );
}

export function Sparkline({ points, w, h }: { points: { x: number; y: number }[]; w: number; h: number }): ReactElement | null {
  if (points.length < 2) return null;
  const lo = Math.min(...points.map((p) => p.y)), hi = Math.max(...points.map((p) => p.y));
  const x0 = points[0].x, x1 = points[points.length - 1].x;
  const X = (x: number) => 1.5 + ((x - x0) / (x1 - x0 || 1)) * (w - 3);
  const Y = (y: number) => 2 + (h - 4) - ((y - lo) / (hi - lo || 1)) * (h - 4);
  const d = points.map((p, i) => `${i ? "L" : "M"}${n2(X(p.x))},${n2(Y(p.y))}`).join("");
  const last = points[points.length - 1];
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Path d={d} stroke={C.sel} strokeWidth={1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={n2(X(last.x))} cy={n2(Y(last.y))} r={1.6} fill={C.sel} />
    </Svg>
  );
}

// ---- population pyramid ------------------------------------------------------------------------------------------

export interface PyramidRow { age: string; sex: "Male" | "Female"; value: number }

export function Pyramid({ rows, other, ages: youngFirst, w, h, otherLabel }: { rows: PyramidRow[]; other: PyramidRow[] | null; ages: string[]; w: number; h: number; otherLabel?: string }): ReactElement {
  // The ages arrive youngest first; a pyramid has the youngest at the bottom and the oldest on top, as in the app.
  const ages = [...youngFirst].reverse();
  const val = (rs: PyramidRow[], age: string, sex: string) => rs.find((r) => r.age === age && r.sex === sex)?.value ?? 0;
  const peak = Math.max(0.001, ...ages.flatMap((a) => [val(rows, a, "Male"), val(rows, a, "Female"), other ? val(other, a, "Male") : 0, other ? val(other, a, "Female") : 0]));
  const step = peak > 0.06 ? 0.02 : peak > 0.03 ? 0.01 : 0.005;
  const top = Math.ceil(peak / step) * step;
  const lab = 24, half = (w - lab) / 2, k = half / top;
  const T = LEGEND_H, B = 11, rh = (h - T - B) / ages.length;
  const ys = (i: number) => T + i * rh + rh / 2;
  const lineL = other ? ages.map((a, i) => `${n2(half - val(other, a, "Male") * k)},${n2(ys(i))}`).join(" ") : "";
  const lineR = other ? ages.map((a, i) => `${n2(half + lab + val(other, a, "Female") * k)},${n2(ys(i))}`).join(" ") : "";
  const path = (pts: string) => `M${pts.split(" ").join("L")}`;
  const marks = [0, top / 2, top];
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Legend y={8} items={[{ label: "Men", color: C.male }, { label: "Women", color: C.female }]} />
      {other && <G><Line x1={w - 8 - textW(otherLabel ?? "", 6.6) - 10} x2={w - 8 - textW(otherLabel ?? "", 6.6) - 2} y1={5} y2={5} stroke={C.cmp} strokeWidth={1.4} /><Txt x={w} y={8} s={otherLabel ?? ""} size={6.6} fill={C.cmp} anchor="end" /></G>}
      {ages.map((a, i) => {
        const m = val(rows, a, "Male") * k, f = val(rows, a, "Female") * k;
        const y = T + i * rh + 0.9, bh = Math.max(1, rh - 1.8);
        return (
          <G key={a}>
            <Rect x={n2(half - m)} y={n2(y)} width={n2(m)} height={n2(bh)} rx={1.2} fill={C.male} />
            <Rect x={n2(half + lab)} y={n2(y)} width={n2(f)} height={n2(bh)} rx={1.2} fill={C.female} />
            <Txt x={half + lab / 2} y={ys(i) + 2} s={a} size={5.4} fill={C.muted} anchor="middle" />
          </G>
        );
      })}
      {other && <G><Path d={path(lineL)} stroke={C.cmp} strokeWidth={1.2} fill="none" /><Path d={path(lineR)} stroke={C.cmp} strokeWidth={1.2} fill="none" /></G>}
      {marks.map((t, i) => (
        <G key={i}>
          <Txt x={half - t * k} y={h - 2} s={`${Math.round(t * 1000) / 10}%`} size={5.6} fill={C.faint} anchor={i === marks.length - 1 ? "start" : "middle"} />
          {t > 0 && <Txt x={half + lab + t * k} y={h - 2} s={`${Math.round(t * 1000) / 10}%`} size={5.6} fill={C.faint} anchor={i === marks.length - 1 ? "end" : "middle"} />}
        </G>
      ))}
    </Svg>
  );
}
