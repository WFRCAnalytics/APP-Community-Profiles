// Charts built with Observable Plot. Each function returns a DOM element that fills `width` by `height`.
//
// Rules applied everywhere: thin marks with rounded data ends, a surface gap between stacked fills, a quiet grid, no tick
// marks on the value axis, one colour for a single series, a legend for two or more, hover tooltips that carry the value,
// and a table view next to every chart (see ChartCard).
// Colour grammar: one area draws in the theme accent; with a comparison the selected area is blue and the compared area
// orange-brown, so the two can be told apart (`areaColors`). The population
// pyramid keeps the industry convention instead: men blue on the left, women pink on the right.
import { CATEGORY_COLORS } from "./palette";
import * as Plot from "@observablehq/plot";
import type { Method } from "./format";
import type { Palette } from "./theme.svelte";
import { renderVisual, type TipVisual } from "./tipcharts";

export type Fmt = (v: number | null | undefined) => string;

export const areaColors = (pal: Palette, n = 2) => (n > 1 ? [pal.selected, pal.compare] : [pal.accent]);

const LEGEND_H = 24;

const base = (pal: Palette, opts: any): any => ({
  style: { fontFamily: "var(--f-body)", fontSize: "13px", background: "transparent", color: pal.ink2, overflow: "visible" },
  ...opts,
});

// A legend row: one entry per series, a short key that mirrors the mark.
export function legend(items: { label: string; color: string; dash?: boolean }[], shape: "rect" | "line" | "dash" = "rect"): HTMLElement {
  const el = document.createElement("div");
  el.className = "legend";
  for (const { label, color } of items) {
    const item = document.createElement("span");
    item.className = "legend-item";
    const key = document.createElement("span");
    const dashed = shape === "line" && items.find((i) => i.label === label)?.dash;
    key.className = dashed ? "key key-dline" : `key key-${shape}`;
    if (dashed) key.style.borderColor = color;
    else if (shape !== "dash") key.style.background = color;
    item.append(key, document.createTextNode(label));
    el.append(item);
  }
  return el;
}

const wrapPlain = (chart: Element) => {
  const wrap = document.createElement("div");
  wrap.append(chart);
  return wrap;
};
// A legend beside the plot instead of above it, for one too long to sit in a row or two: it uses the width a wide panel has to spare
// rather than the height a short one lacks. `w` is its width; the plot gets the rest.
const sideLegend = (items: { label: string; color: string; dash?: boolean }[], chart: Element, shape: "rect" | "line" | "dash", w: number) => {
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;align-items:center;";
  const el = legend(items, shape);
  el.classList.add("side");
  el.style.width = `${w}px`;
  wrap.append(chart, el);
  return wrap;
};
// Whether a legend goes beside the plot: it stays on top, where the plot keeps the full width, unless there it would leave the plot
// less than half the panel or less than 110px; only then does it move beside, using width instead of height.
const besideWidth = (labels: string[], width: number, height?: number) => {
  if (labels.length < 2 || !height) return 0;
  if (height - legendHeight(labels, width) >= Math.max(110, height * 0.5)) return 0;
  return Math.round(Math.min(width * 0.38, Math.max(...labels.map((l) => l.length)) * 6.4 + 34));
};
const withLegend = (items: { label: string; color: string; dash?: boolean }[], chart: Element, shape: "rect" | "line" | "dash") => {
  const wrap = document.createElement("div");
  if (items.length > 1) wrap.append(legend(items, shape));
  wrap.append(chart);
  return wrap;
};
// The height a legend takes (app.css .legend: 18px rows of 12px text, a 16px key and 6px gap per entry, 14px between entries, 4px
// between rows, 4px below):
// its entries are laid out in rows across the width, so a long legend that wraps onto a second row is counted, not just one row.
function legendHeight(labels: string[], width: number): number {
  if (labels.length < 2) return 0;
  let rows = 1, x = 0;
  for (const l of labels) {
    const w = l.length * 6.4 + 22;
    if (x && x + 14 + w > width) { rows++; x = w; } else x += (x ? 14 : 0) + w;
  }
  return rows * 18 + (rows - 1) * 4 + 4;
}
// The plot's height once the legend has its share; `legend` is the entries' labels (or only their number, taken as one row).
const innerHeight = (height: number | undefined, legend: number | string[], fallback: number, width = 0) =>
  height ? Math.max(80, height - (Array.isArray(legend) ? (width ? legendHeight(legend, width) : legend.length > 1 ? LEGEND_H : 0) : legend > 1 ? LEGEND_H : 0)) : fallback;

const longest = (xs: unknown[]) => Math.max(0, ...xs.map((x) => String(x).length));
// Room for the longest category label (about 6.4px a character at 12px), capped so bars keep their width.
export const labelMargin = (cats: unknown[], width = 600) => Math.min(Math.max(90, width * 0.5), Math.max(64, longest(cats) * 7.2 + 12)); // about 7.2px a character at 13px, digits and $ included

// Wrap long category labels onto two lines so a narrow panel keeps room for the bars.
function wrapLabel(text: string, max: number): string {
  if (text.length <= max) return text;
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) return `${line}\n${words.slice(words.indexOf(w)).join(" ")}`;
    line = (line + " " + w).trim();
  }
  return text;
}

// Legend for a chart whose colours mean categories: the areas are told apart by their dot (blue selected, orange compared, as in the
// donut and the 100% bar) and by the bar itself, solid for the selected area and lighter for the compared one.
export function areaLegend(series: string[], pal: Palette): HTMLElement {
  const el = document.createElement("div");
  el.className = "legend";
  series.forEach((label, i) => {
    const item = document.createElement("span");
    item.className = "legend-item";
    item.innerHTML = `<i class="dot ${i === 0 ? "sel" : "cmp"}"></i><i style="display:inline-block;width:16px;height:8px;border-radius:3px;background:${pal.ink2};opacity:${i === 0 ? 1 : 0.4};border:${i === 0 ? "0" : `1.2px solid ${pal.ink2}`};box-sizing:border-box"></i>`;
    item.append(document.createTextNode(label));
    el.append(item);
  });
  return el;
}

export interface BarRow { category: string; series: string; value: number; note?: string; method?: Method; moe?: number | null }

// ---- bars ------------------------------------------------------------------------------------------------

// Horizontal bars. One series draws in the theme accent; two draw grouped (selected blue, compared orange) with a legend.
// With a `height` the rows share it; the chart never gets taller than its natural size, and the panel scrolls if it must.
export function bars({ rows, order, seriesOrder, pal, colors, format, tickFormat = format, labels = true, width, height, colorBy = "series" }: {
  rows: BarRow[]; order?: string[]; seriesOrder?: string[]; pal: Palette; colors?: string[]; format: Fmt; tickFormat?: Fmt; labels?: boolean; width: number; height?: number; colorBy?: "series" | "category";
}) {
  const cats = order ?? [...new Set(rows.map((r) => r.category))];
  const series = seriesOrder ?? [...new Set(rows.map((r) => r.series))];
  const palette = colors ?? areaColors(pal, series.length);
  const color = Object.fromEntries(series.map((s, i) => [s, palette[i % palette.length]]));
  const grouped = series.length > 1;
  // colorBy "category" gives every category its own colour, the same ones the donut and 100% bar use; a compared area is then a lighter bar.
  const byCat = colorBy === "category";
  const catPalette = colors ?? CATEGORY_COLORS;
  const catColor = (c: string) => catPalette[Math.max(0, cats.indexOf(c)) % catPalette.length];
  // The areas' legend goes beside the bars when, above them, it would leave too little height for the rows at their floor.
  const floor = grouped ? 14 : 12;
  const sideW = grouped && !byCat && height && cats.length * floor + 30 + legendHeight(series, width) > height
    ? Math.round(Math.min(width * 0.3, Math.max(...series.map((x) => x.length)) * 6.4 + 34)) : 0;
  const plotW = width - sideW;
  const available = sideW ? height! : innerHeight(height, series, 9999, width);
  // Each category's row shares the height there is, down to a legible floor (12px for one bar, 14px for a pair); rows too thin for a
  // label on two lines cut it instead, and thin rows set their labels a size smaller.
  const unit = Math.max(floor, Math.min(grouped ? 112 : 92, (available - 30) / Math.max(1, cats.length)));
  const dense = cats.length > 10 || unit < 28;
  const small = unit < 18;
  const chartH = cats.length * unit + 30;
  const max = Math.max(0.0001, ...rows.map((r) => r.value ?? 0)) * 1.18;
  const marginLeft = labelMargin(cats, plotW);
  const chars = Math.floor((marginLeft - 8) / 7.2);
  // Short lists wrap long labels onto two lines; dense lists cut them (the tooltip has the full name).
  const fit = (d: string) => (dense ? (d.length > chars ? `${d.slice(0, Math.max(4, chars - 1))}…` : d) : wrapLabel(d, chars));
  const marks: any[] = [
    Plot.ruleX([0], { stroke: pal.ink2, strokeOpacity: 0.5 }),
    Plot.barX(rows, {
      x: "value", y: grouped ? "series" : "category", fy: grouped ? "category" : undefined,
      fill: (d: BarRow) => (byCat ? catColor(d.category) : color[d.series]),
      fillOpacity: (d: BarRow) => (byCat && grouped && d.series !== series[0] ? 0.4 : 1),
      stroke: (d: BarRow) => (byCat && grouped && d.series !== series[0] ? catColor(d.category) : "none"), strokeWidth: 1.2,
      // Single bars keep a gap of about a fifth of their row, so taller rows add air between bars rather than thicker blocks.
      rx: small ? 2 : 3, ariaLabel: tipLabel("b"), insetTop: grouped ? (small ? 0.5 : 1) : Math.max(2, unit * 0.2), insetBottom: grouped ? (small ? 0.5 : 1) : Math.max(2, unit * 0.2),
    }),
  ];
  if (labels) {
    marks.push(Plot.text(rows, {
      x: "value", y: grouped ? "series" : "category", fy: grouped ? "category" : undefined,
      text: (d: BarRow) => format(d.value), dx: 5, textAnchor: "start", fill: pal.ink, fontSize: small ? 10 : 11,
    }));
  }
  const chart = Plot.plot(base(pal, {
    width: plotW, height: chartH, marginLeft, marginRight: labels ? 48 : 12, marginTop: 4, marginBottom: 24, ...(small ? { style: { ...base(pal, {}).style, fontSize: "11px" } } : {}),
    // A tick about every 60px of plot (at most four), so a narrow panel's axis labels do not run together.
    x: { domain: [0, max], grid: true, tickFormat: tickFormat as any, label: null, ticks: Math.max(2, Math.min(4, Math.floor((plotW - marginLeft - (labels ? 48 : 12)) / 60))), tickSize: 0 },
    y: grouped ? { axis: null, domain: series } : { domain: cats, label: null, tickSize: 0, tickFormat: (d: string) => fit(d) },
    fy: grouped ? { domain: cats, label: null, tickSize: 0, padding: 0.18, tickFormat: (d: string) => fit(d) } : undefined,
    marks,
  }));
  // Hovering a bar shows every area's value for its category; the area names only appear when two are compared.
  const tipFor = (_: string, i: number): TipData => {
    const d = rows[i];
    const same = grouped ? series.flatMap((s) => rows.filter((r) => r.category === d.category && r.series === s)) : [d];
    return { title: d.category, rows: same.map((r) => ({ label: grouped ? r.series : undefined, value: format(r.value), sub: r.note, method: r.method, color: byCat ? catColor(r.category) : color[r.series] })) };
  };
  if (byCat) {
    const wrapC = document.createElement("div");
    if (grouped) wrapC.append(areaLegend(series, pal));
    wrapC.append(chart);
    return tipOverMarks(wrapC, chart, tipFor);
  }
  const items = series.map((s) => ({ label: s, color: color[s] }));
  return tipOverMarks(sideW ? sideLegend(items, chart, "rect", sideW) : withLegend(items, chart, "rect"), chart, tipFor);
}

// Columns: the same rows as bars(), drawn upright with the categories left to right, for categories that run in time (decades
// built). The value sits on top of each column; a compared area is a second, lighter column beside the first. Labels on the axis
// thin out when the columns get narrow.
export function columns({ rows, order, seriesOrder, pal, colors, format, tickFormat = format, labels = true, width, height }: {
  rows: BarRow[]; order?: string[]; seriesOrder?: string[]; pal: Palette; colors?: string[]; format: Fmt; tickFormat?: Fmt; labels?: boolean; width: number; height?: number;
}) {
  const cats = order ?? [...new Set(rows.map((r) => r.category))];
  const series = seriesOrder ?? [...new Set(rows.map((r) => r.series))];
  const palette = colors ?? areaColors(pal, series.length);
  const color = Object.fromEntries(series.map((s, i) => [s, palette[i % palette.length]]));
  const grouped = series.length > 1;
  const chartH = Math.max(160, innerHeight(height, series, 300, width));
  const max = Math.max(0.0001, ...rows.map((r) => r.value ?? 0)) * 1.12;
  // About 7px a character at 11px: keep every label if they fit, else every second or third.
  const slot = (width - 56) / Math.max(1, cats.length);
  const step = Math.max(1, Math.ceil((longest(cats) * 6.6 + 8) / slot));
  const shown = new Set(cats.filter((_, i) => i % step === 0));
  const marks: any[] = [
    Plot.ruleY([0], { stroke: pal.ink2, strokeOpacity: 0.5 }),
    Plot.barY(rows, {
      x: grouped ? "series" : "category", fx: grouped ? "category" : undefined, y: "value",
      fill: (d: BarRow) => color[d.series], rx: 3, ariaLabel: tipLabel("b"),
      insetLeft: grouped ? 1 : Math.max(2, slot * 0.12), insetRight: grouped ? 1 : Math.max(2, slot * 0.12),
    }),
  ];
  if (labels && slot >= 30) {
    marks.push(Plot.text(rows, {
      x: grouped ? "series" : "category", fx: grouped ? "category" : undefined, y: "value",
      text: (d: BarRow) => format(d.value), dy: -7, fill: pal.ink, fontSize: 11,
    }));
  }
  const chart = Plot.plot(base(pal, {
    width, height: chartH, marginLeft: 44, marginRight: 8, marginTop: 16, marginBottom: 26,
    x: grouped ? { axis: null, domain: series } : { domain: cats, label: null, tickSize: 0, padding: 0, tickFormat: (d: string) => (shown.has(d) ? d : "") },
    fx: grouped ? { domain: cats, label: null, tickSize: 0, padding: 0.18, tickFormat: (d: string) => (shown.has(d) ? d : "") } : undefined,
    y: { domain: [0, max], grid: true, tickFormat: tickFormat as any, label: null, ticks: Math.max(3, Math.round(chartH / 70)), tickSize: 0 },
    marks,
  }));
  const tipFor = (_: string, i: number): TipData => {
    const d = rows[i];
    const same = grouped ? series.flatMap((s) => rows.filter((r) => r.category === d.category && r.series === s)) : [d];
    return { title: d.category, rows: same.map((r) => ({ label: grouped ? r.series : undefined, value: format(r.value), sub: r.note, method: r.method, color: color[r.series] })) };
  };
  return tipOverMarks(withLegend(series.map((s) => ({ label: s, color: color[s] })), chart, "rect"), chart, tipFor);
}

// ---- diverging bars -----------------------------------------------------------------------------------------

export interface DivRow { label: string; group?: string; left: number; right: number }

// Two directions on one axis: the `left` value of each row runs left from the centre line and the `right` value runs right, on one
// scale. Rows with a `group` are set in panels under that heading (earnings, industry, age).
export function diverging({ rows, pal, format, width, height, leftLabel, rightLabel }: {
  rows: DivRow[]; pal: Palette; format: Fmt; width: number; height?: number; leftLabel: string; rightLabel: string;
}) {
  const labels = rows.map((r) => r.label);
  const groups = [...new Set(rows.map((r) => r.group).filter((g): g is string => !!g))];
  const faceted = groups.length > 0;
  const available = innerHeight(height, 2, 9999);
  const unit = Math.max(11, Math.min(34, (available - 48 - groups.length * 24) / Math.max(1, rows.length)));
  const peak = Math.max(0.0001, ...rows.flatMap((r) => [r.left, r.right])) * 1.28;
  const leftColor = CATEGORY_COLORS[4], rightColor = pal.c3;
  const facet = faceted ? { fy: "group" } : {};
  const marks: any[] = [
    Plot.ruleX([0], { stroke: pal.ink2, strokeOpacity: 0.6 }),
    Plot.barX(rows, { y: "label", ...facet, x1: (d: DivRow) => -d.left, x2: 0, fill: leftColor, rx: 3, insetTop: 3, insetBottom: 3, ariaLabel: tipLabel("l") }),
    Plot.barX(rows, { y: "label", ...facet, x1: 0, x2: (d: DivRow) => d.right, fill: rightColor, rx: 3, insetTop: 3, insetBottom: 3, ariaLabel: tipLabel("r") }),
    Plot.text(rows, { y: "label", ...facet, x: (d: DivRow) => -d.left, text: (d: DivRow) => format(d.left), dx: -5, textAnchor: "end", fill: pal.ink, fontSize: 11 }),
    Plot.text(rows, { y: "label", ...facet, x: (d: DivRow) => d.right, text: (d: DivRow) => format(d.right), dx: 5, textAnchor: "start", fill: pal.ink, fontSize: 11 }),
  ];
  const chart = Plot.plot(base(pal, {
    width, height: rows.length * unit + 34 + groups.length * 24, marginLeft: labelMargin(labels, width), marginRight: 8, marginTop: 4, marginBottom: 24,
    x: { domain: [-peak, peak], grid: true, label: null, ticks: 4, tickSize: 0, tickFormat: (d: number) => format(Math.abs(d)) },
    y: { domain: labels, label: null, tickSize: 0 },
    fy: faceted ? { domain: groups, label: null, tickSize: 0, padding: 0.12 } : undefined,
    marks,
  }));
  const tipFor = (_: string, i: number): TipData => ({
    title: rows[i].label,
    rows: [{ label: leftLabel, value: format(rows[i].left), color: leftColor }, { label: rightLabel, value: format(rows[i].right), color: rightColor }],
  });
  return tipOverMarks(withLegend([{ label: leftLabel, color: leftColor }, { label: rightLabel, color: rightColor }], chart, "rect"), chart, tipFor);
}

// ---- commute mix --------------------------------------------------------------------------------------------

export interface MixRow { label: string; series: string; value: number; count: number }

// One column of bars for each group of people (here: commute out, live and work here, commute in), the same classes down the side. Every
// bar is that class's share of its own group's jobs, so groups of very different size can be compared.
export function mixChart({ rows, series, colors, pal, format, width, height }: {
  rows: MixRow[]; series: string[]; colors: string[]; pal: Palette; format: Fmt; width: number; height?: number;
}) {
  const labels = [...new Set(rows.map((r) => r.label))];
  const color = Object.fromEntries(series.map((s, i) => [s, colors[i]]));
  const available = innerHeight(height, 2, 9999);
  const unit = Math.max(14, Math.min(44, (available - 50) / Math.max(1, labels.length)));
  const peak = Math.max(0.0001, ...rows.map((r) => r.value)) * 1.35;
  const chart = Plot.plot(base(pal, {
    width, height: labels.length * unit + 30, marginLeft: labelMargin(labels, width), marginRight: 6, marginTop: 6, marginBottom: 4,
    x: { axis: null, domain: [0, peak] },
    y: { domain: labels, label: null, tickSize: 0 },
    // No column headings: the colour key above names the three groups, and headings ran together in a narrow panel.
    fx: { domain: series, axis: null, label: null, tickSize: 0, padding: 0.1 },
    marks: [
      Plot.barX(rows, { x: "value", y: "label", fx: "series", fill: (d: MixRow) => color[d.series], rx: 3, insetTop: 4, insetBottom: 4, ariaLabel: tipLabel("m") }),
      Plot.text(rows, { x: "value", y: "label", fx: "series", text: (d: MixRow) => format(d.value), dx: 4, textAnchor: "start", fill: pal.ink, fontSize: 11 }),
    ],
  }));
  const tipFor = (_: string, i: number): TipData => ({ title: rows[i].label, rows: [{ label: rows[i].series, value: format(rows[i].value), sub: `${Math.round(rows[i].count).toLocaleString("en-US")} jobs`, color: color[rows[i].series] }] });
  return tipOverMarks(withLegend(series.map((s) => ({ label: s, color: color[s] })), chart, "rect"), chart, tipFor);
}

// Stacked horizontal bars: rows [{category, series, value}] stacked per category with a gap between fills.
export function stacked({ rows, order, seriesOrder, pal, colors, format, tickFormat = format, width, height }: {
  rows: BarRow[]; order: string[]; seriesOrder: string[]; pal: Palette; colors: string[]; format: Fmt; tickFormat?: Fmt; width: number; height?: number;
}) {
  const color = Object.fromEntries(seriesOrder.map((s, i) => [s, colors[i % colors.length]]));
  const available = innerHeight(height, seriesOrder, 9999, width);
  const unit = Math.max(12, Math.min(40, (available - 30) / Math.max(1, order.length)));
  const chart = Plot.plot(base(pal, {
    width, height: order.length * unit + 30, marginLeft: labelMargin(order, width), marginTop: 4, marginBottom: 24,
    x: { grid: true, tickFormat: tickFormat as any, label: null, ticks: 4, tickSize: 0 },
    y: { domain: order, label: null, tickSize: 0 },
    marks: [
      Plot.barX(rows, {
        x: "value", y: "category", fill: (d: BarRow) => color[d.series], stroke: pal.surface, strokeWidth: 2, rx: 3,
        order: seriesOrder, ariaLabel: tipLabel("s"),
      }),
      Plot.ruleX([0], { stroke: pal.ink2, strokeOpacity: 0.5 }),
    ],
  }));
  const tipFor = (_: string, i: number): TipData => {
    const d = rows[i];
    return { title: d.category, rows: [{ label: d.series, value: format(d.value), color: color[d.series], sub: d.note, method: d.method }] };
  };
  return tipOverMarks(withLegend(seriesOrder.map((s) => ({ label: s, color: color[s] })), chart, "rect"), chart, tipFor);
}

// ---- population pyramid ----------------------------------------------------------------------------------

// value: what the bar shows; count, moe and share: the number of people, its margin of error and the share, for the tooltip.
export interface PyramidRow { age: string; sex: "Male" | "Female"; value: number; count?: number; moe?: number | null; share?: number }

// Shares of the population by age and sex: men blue on the left, women pink on the right (the usual convention). A compared
// area is a dashed outline on each bar, so it never competes with the sex colours.
// `detail` adds a line under each value in the tooltip (the other measure: the count when bars are shares, the share when they are
// counts); `foot` says what the bars are.
export function pyramid({ rows, compare, ages, pal, format, tickFormat = format, label, compareLabel, width, height, detail, foot = "Share of the population" }: {
  rows: PyramidRow[]; compare?: PyramidRow[] | null; ages: string[]; pal: Palette; format: Fmt; tickFormat?: Fmt; label: string; compareLabel?: string; width: number; height?: number;
  detail?: (r: PyramidRow) => string | undefined; foot?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), ...(compare ?? []).map((r) => r.value), 0.001) * 1.1;
  const signed = (d: PyramidRow) => (d.sex === "Male" ? -d.value : d.value);
  const fill = (d: PyramidRow) => (d.sex === "Male" ? pal.male : pal.female);
  const marks: any[] = [
    Plot.ruleX([0], { stroke: pal.ink2, strokeOpacity: 0.5 }),
    Plot.barX(rows, {
      x: signed, y: "age", fill, rx: 2, insetTop: 1.5, insetBottom: 1.5,
      ariaLabel: tipLabel("a"),
    }),
    Plot.text(["Men"], { x: -max, text: (d: string) => d, frameAnchor: "top", dy: -16, textAnchor: "start", fill: pal.ink2, fontWeight: 600 }),
    Plot.text(["Women"], { x: max, text: (d: string) => d, frameAnchor: "top", dy: -16, textAnchor: "end", fill: pal.ink2, fontWeight: 600 }),
  ];
  if (compare) {
    marks.push(Plot.barX(compare, {
      x: signed, y: "age", fill: "none", stroke: pal.ink, strokeWidth: 1.4, strokeDasharray: "3 2", rx: 2, insetTop: 0.5, insetBottom: 0.5,
      ariaLabel: tipLabel("c"),
    }));
  }
  const h = innerHeight(height, compare ? 2 : 1, ages.length * 19 + 52);
  const chart = Plot.plot(base(pal, {
    width, height: h, marginLeft: 56, marginRight: 18, marginTop: 24, marginBottom: 24,
    x: { domain: [-max, max], grid: true, label: null, tickFormat: ((d: number) => tickFormat(Math.abs(d))) as any, ticks: 6, tickSize: 0 },
    y: { domain: [...ages].reverse(), label: null, tickSize: 0 },
    marks,
  }));
  // Hovering a bar shows men and women for that age band; the area names only appear when two areas are compared.
  const tipFor = (mark: string, i: number): TipData => {
    const age = (mark === "c" ? compare![i] : rows[i]).age;
    const pair = (set: PyramidRow[], who: string | null) => (["Male", "Female"] as const).map((sex) => {
      const r = set.find((x) => x.age === age && x.sex === sex);
      return {
        label: who ? `${who}, ${sex === "Male" ? "men" : "women"}` : sex === "Male" ? "Men" : "Women",
        value: format(r?.value), color: sex === "Male" ? pal.male : pal.female, sub: r && detail ? detail(r) : undefined,
      };
    });
    return { title: `Ages ${age}`, rows: [...pair(rows, compare ? label : null), ...(compare ? pair(compare, compareLabel ?? "Compared") : [])], foot };
  };
  if (!compare) return tipOverMarks(wrapPlain(chart), chart, tipFor);
  const wrap = legend([{ label: "Men", color: pal.male }, { label: "Women", color: pal.female }, { label: `${compareLabel} (outline)`, color: pal.ink }], "rect");
  const keys = wrap.querySelectorAll(".key");
  keys[2]?.classList.replace("key-rect", "key-dash");
  (keys[2] as HTMLElement | undefined)?.style.removeProperty("background");
  wrap.append(chart);
  return tipOverMarks(wrap, chart, tipFor);
}

// ---- lines -----------------------------------------------------------------------------------------------

// `range`: lo and hi are a low and a high scenario, not a margin of error, and the tooltip says so.
export interface Point { x: number; y: number; lo?: number | null; hi?: number | null; range?: boolean; note?: string; method?: Method }
// A dashed series (a projection) is drawn without dots and is not marked at the chosen year; its last value is labelled instead.
// `name` is the label at the line's end (defaults to `label`); `mass` fills the area under the line, for a count that grows.
export interface LineSeries { label: string; color: string; points: Point[]; id?: string; dash?: boolean; name?: string; mass?: boolean; ref?: boolean }

// Keep as many tick values as fit (at least `gap` px apart), always including the last one so the latest period is labelled.
export function thinTicks(values: number[], width: number, gap = 52): number[] {
  const uniq = [...new Set(values)].sort((a, b) => a - b);
  const room = Math.max(2, Math.floor(width / gap));
  if (uniq.length <= room) return uniq;
  const step = Math.ceil((uniq.length - 1) / (room - 1));
  const out: number[] = [];
  for (let i = uniq.length - 1; i >= 0; i -= step) out.unshift(uniq[i]);
  return out;
}

// A line per series with a dot at each point and a margin-of-error band where there is one. The chosen year is highlighted:
// a guide, a ringed point on every line and its value labelled; the other points recede.
export function lines({ series, pal, format, tickFormat = format, xFormat = String, tipX = xFormat, zero = false, width, height, highlight, xTicks }: {
  series: LineSeries[]; pal: Palette; format: Fmt; tickFormat?: Fmt; xFormat?: (d: number) => string; tipX?: (d: number) => string; zero?: boolean; width: number; height?: number; highlight?: number; xTicks?: number[];
}) {
  // Up to four lines are named at their ends instead of in a legend; more keep the legend.
  const named = series.length <= 4;
  const lastX = Math.max(...series.flatMap((s) => s.points.map((p) => p.x)));
  const flat = series.flatMap((s) => s.points.map((p) => ({ ...p, series: s.label })));
  const dashed = new Set(series.filter((s) => s.dash).map((s) => s.label));
  // Reference areas (the county, the region) are thin sage lines with no points, band or highlight: context, not the subject.
  const isRef = new Set(series.filter((s) => s.ref).map((s) => s.label));
  const refs = flat.filter((p) => isRef.has(p.series));
  const solid = flat.filter((p) => !dashed.has(p.series) && !isRef.has(p.series));
  const proj = flat.filter((p) => dashed.has(p.series));
  const ends = series.filter((s) => s.dash && s.points.length).map((s) => ({ ...s.points.at(-1)!, series: s.label }));
  const color = Object.fromEntries(series.map((s) => [s.label, s.color]));
  const bands = flat.filter((p) => p.lo != null && p.hi != null && !isRef.has(p.series));
  // The point of each series at (or the latest before) the chosen year.
  const marked = highlight == null ? [] : series.filter((s) => !s.dash && !s.ref)
    .map((s) => ({ ...([...s.points].filter((p) => p.x <= highlight).pop() ?? s.points[0]), series: s.label }))
    .filter((p) => p.x != null);
  const guideX = marked.length ? Math.max(...marked.map((p) => p.x)) : undefined;
  const faded = highlight != null;
  const marks: any[] = [
    Plot.ruleY(zero ? [0] : [], { stroke: pal.ink2, strokeOpacity: 0.5 }),
    ...series.filter((s) => s.mass && s.points.length > 1).map((s) => Plot.areaY(s.points, { x: "x", y: "y", fill: s.color, fillOpacity: 0.13, curve: "monotone-x" })),
    Plot.areaY(bands.filter((p) => !series.find((s) => s.label === p.series)?.mass), { x: "x", y1: "lo", y2: "hi", fill: (d: any) => color[d.series], fillOpacity: 0.14, z: "series" }),
    guideX != null ? Plot.ruleX([guideX], { stroke: pal.ink2, strokeDasharray: "2 3", strokeOpacity: 0.8 }) : null,
    refs.length ? Plot.lineY(refs, { x: "x", y: "y", stroke: (d: any) => color[d.series], z: "series", strokeWidth: 1.75, curve: "monotone-x" }) : null,
    Plot.lineY(solid, { x: "x", y: "y", stroke: (d: any) => color[d.series], z: "series", strokeWidth: 2, curve: "monotone-x" }),
    proj.length ? Plot.lineY(proj, { x: "x", y: "y", stroke: (d: any) => color[d.series], z: "series", strokeWidth: 2, strokeDasharray: "5 4", curve: "monotone-x" }) : null,
    proj.length ? Plot.dot(ends, { x: "x", y: "y", r: 3, fill: (d: any) => color[d.series] }) : null,
    proj.length && !named ? Plot.text(ends, { x: "x", y: "y", text: (d: any) => format(d.y), dy: -11, textAnchor: "end", fill: pal.ink, fontWeight: 600, fontSize: 11, stroke: pal.surface, strokeWidth: 3, paintOrder: "stroke" }) : null,
    Plot.dot(solid, { x: "x", y: "y", fill: (d: any) => color[d.series], fillOpacity: faded ? 0.5 : 1, stroke: pal.surface, strokeWidth: faded ? 0 : 2, r: faded ? 2.4 : 3.5 }),
    Plot.dot(marked, { x: "x", y: "y", r: 7, fill: pal.surface, stroke: (d: any) => color[d.series], strokeWidth: 2.5 }),
    Plot.dot(marked, { x: "x", y: "y", r: 3, fill: (d: any) => color[d.series] }),
    Plot.ruleX(flat, Plot.pointerX({ x: "x", py: "y", stroke: pal.ink2, strokeOpacity: 0.4 })),
  ].filter(Boolean);
  const labels = series.map((s) => s.label);
  const side = named ? 0 : besideWidth(labels, width, height);
  const plotW = width - side;
  const ticks = thinTicks(xTicks ?? flat.map((p) => p.x), plotW - 90);
  const plotH = side ? Math.max(80, height!) : innerHeight(height, named ? 1 : labels, 230, width);
  const chart = Plot.plot(base(pal, {
    // Unnamed lines carry their marked values just right of the guide (valueEnds), so the margin fits the longest of them.
    width: plotW, height: plotH, marginRight: named ? (width < 460 ? 92 : 128) : Math.max(side ? 18 : 46, Math.max(0, ...marked.map((p) => format(p.y).length)) * 7.4 + 16), marginLeft: 52, marginTop: 22, marginBottom: 26,
    x: { label: null, tickFormat: xFormat as any, ticks, type: "linear", nice: false, tickSize: 3 },
    // About one gridline every 70px: a tall panel otherwise gets a label every 2,000.
    y: { grid: true, label: null, tickFormat: tickFormat as any, zero, nice: true, tickSize: 0, insetBottom: 24, ticks: Math.max(3, Math.round(plotH / 70)) },
    marks,
  }));
  // Hovering shows the year with every line's value there; the area names only appear when two are compared.
  const xs = [...new Set(flat.map((p) => p.x))].sort((a, b) => a - b);
  if (named) nameEnds(chart, series, lastX, format, pal);
  else valueEnds(chart, marked.map((p) => ({ x: p.x, y: p.y, color: color[p.series] })), format, pal);
  const items = series.map((s) => ({ label: s.label, color: s.color, dash: s.dash }));
  const out = named ? wrapPlain(chart) : side ? sideLegend(items, chart, "line", side) : withLegend(items, chart, "line");
  const { tip, showTip, hideTip } = makeTooltip(out);
  out.style.position = "relative";
  out.append(tip);
  const scale = (chart as any).scale("x");
  chart.addEventListener("pointermove", (e: Event) => {
    const box = chart.getBoundingClientRect();
    const [d0, d1] = scale.domain, [r0, r1] = scale.range;
    const at = d0 + (((e as MouseEvent).clientX - box.left - r0) / (r1 - r0)) * (d1 - d0);
    const x = xs.reduce((best, v) => (Math.abs(v - at) < Math.abs(best - at) ? v : best), xs[0]);
    const here = series.flatMap((s) => { const p = s.points.find((q) => q.x === x); return p ? [{ s, p }] : []; });
    if (!here.length) { hideTip(); return; }
    const multi = series.length > 1;
    showTip(e as PointerEvent, {
      title: tipX(x),
      rows: here.map(({ s, p }) => ({
        label: multi ? s.label : undefined, value: format(p.y), color: s.color,
        sub: p.lo != null && p.hi != null ? (p.range ? `low ${format(p.lo)}, high ${format(p.hi)}` : `±${format((p.hi - p.lo) / 2)}`) : undefined, method: p.method,
      })),
      foot: here.find(({ p }) => p.note)?.p.note,
    });
  });
  chart.addEventListener("pointerleave", hideTip);
  return out;
}

// Each line that reaches the right edge is named there: its name in its colour and its last value under it, nudged apart so two
// lines that end close together keep readable labels.
function nameEnds(chart: Element, series: LineSeries[], lastX: number, format: Fmt, pal: Palette) {
  const sx = (chart as any).scale("x"), sy = (chart as any).scale("y");
  const svg = chart.tagName.toLowerCase() === "svg" ? chart : chart.querySelector("svg");
  if (!svg || !sx || !sy) return;
  const [top, bottom] = [Math.min(...sy.range), Math.max(...sy.range)];
  const labs = series.filter((s) => s.points.length && s.points.at(-1)!.x === lastX)
    .map((s) => { const p = s.points.at(-1)!; return { s, x: sx.apply(p.x), y0: sy.apply(p.y), y: sy.apply(p.y), v: p.y }; })
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 34) labs[i].y = labs[i - 1].y + 34;
  const over = labs.length ? labs.at(-1)!.y + 16 - bottom : 0;
  if (over > 0) labs.forEach((l) => (l.y -= over));
  if (labs.length && labs[0].y - 14 < top - 10) { const d = top - 10 - (labs[0].y - 14); labs.forEach((l) => (l.y += d)); }
  const NS = "http://www.w3.org/2000/svg";
  for (const l of labs) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("font-family", "var(--f-body)");
    g.setAttribute("text-anchor", "start");
    const name = document.createElementNS(NS, "text"), val = document.createElementNS(NS, "text");
    name.setAttribute("x", String(l.x + 10)); name.setAttribute("y", String(l.y - 3));
    name.setAttribute("fill", l.s.ref ? pal.ink2 : l.s.color); name.setAttribute("font-weight", l.s.ref ? "600" : "700"); name.setAttribute("font-size", "13");
    name.textContent = l.s.name ?? l.s.label;
    val.setAttribute("x", String(l.x + 10)); val.setAttribute("y", String(l.y + 14));
    val.setAttribute("fill", l.s.ref ? pal.ink2 : pal.ink); val.setAttribute("font-weight", l.s.ref ? "600" : "800"); val.setAttribute("font-size", l.s.ref ? "13" : "15");
    val.textContent = format(l.v);
    g.append(name, val);
    svg.append(g);
  }
}

// The marked value of each unnamed line, just right of the guide at its line's height. Values that would sit closer than 14px are
// pushed apart (and kept inside the plot), so lines that end close together never print over each other. Each is in its line's
// colour, darkened toward the ink so it stays readable, with a halo of the surface colour.
function valueEnds(chart: Element, pts: { x: number; y: number; color: string }[], format: Fmt, pal: Palette) {
  const sx = (chart as any).scale("x"), sy = (chart as any).scale("y");
  const svg = chart.tagName.toLowerCase() === "svg" ? chart : chart.querySelector("svg");
  if (!svg || !sx || !sy || !pts.length) return;
  const [top, bottom] = [Math.min(...sy.range), Math.max(...sy.range)];
  const GAP = 14;
  const labs = pts.map((p) => ({ ...p, px: sx.apply(p.x), py: sy.apply(p.y) })).sort((a, b) => a.py - b.py);
  for (let i = 1; i < labs.length; i++) if (labs[i].py - labs[i - 1].py < GAP) labs[i].py = labs[i - 1].py + GAP;
  const over = labs.at(-1)!.py + 4 - bottom;
  if (over > 0) labs.forEach((l) => (l.py -= over));
  const under = top + 4 - labs[0].py;
  if (under > 0) labs.forEach((l) => (l.py += under));
  const NS = "http://www.w3.org/2000/svg";
  for (const l of labs) {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", String(l.px + 8)); t.setAttribute("y", String(l.py)); t.setAttribute("dy", "0.32em");
    t.setAttribute("font-family", "var(--f-body)"); t.setAttribute("font-size", "12"); t.setAttribute("font-weight", "700");
    t.setAttribute("fill", `color-mix(in srgb, ${l.color} 70%, ${pal.ink})`);
    t.setAttribute("stroke", pal.surface); t.setAttribute("stroke-width", "3"); t.setAttribute("paint-order", "stroke");
    t.textContent = format(l.y);
    svg.append(t);
  }
}

// One tooltip for every chart and map: a title, then one row per value. A row has an optional label and swatch (only needed when
// two areas or categories share the tooltip) and a value drawn in the series colour. The area name is not repeated for a single
// area, because it is already at the top of the page.
export interface TipRow { label?: string; value: string; color?: string; sub?: string; moe?: string; method?: Method }
export interface TipData { title?: string; rows: TipRow[]; foot?: string; visuals?: TipVisual[]; hero?: boolean }

const el = (tag: string, cls: string, text?: string) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function renderTip(tip: HTMLElement, d: string | TipData) {
  tip.replaceChildren();
  tip.classList.toggle("rich", typeof d !== "string" && !!(d.hero || d.visuals?.length));
  if (typeof d === "string") {
    const [first, ...rest] = d.split("\n");
    tip.append(el("div", "tt", first), ...rest.map((r) => el("div", "tf", r)));
    return;
  }
  const title = d.title ? el("div", "tt", d.title) : null;
  const solo = d.rows.length === 1 && !d.rows[0].label;
  if (title) tip.append(title);
  for (const r of d.rows) {
    const row = el("div", solo ? "tr solo" : "tr");
    if (r.color) row.style.setProperty("--c", r.color);
    if (r.color && !solo) row.append(el("i", "tk"));
    if (r.label) row.append(el("span", "tlab", r.label));
    row.append(el("span", "tv", r.value));
    if (r.moe) row.append(el("span", "ts", r.moe));
    const below = !!(r.sub && solo && d.hero);
    if (r.sub && !below) row.append(el("span", "ts", r.sub));
    tip.append(row);
    if (below) tip.append(el("div", "ts", r.sub));
  }
  for (const v of d.visuals ?? []) tip.append(renderVisual(v));
  if (d.foot) tip.append(el("div", "tf", d.foot));
}

// A hover tooltip drawn like Observable Plot's: a surface box, a thin slate border, a notch toward the mark.
export function makeTooltip(host: HTMLElement) {
  const tip = document.createElement("div");
  tip.className = "dtip";
  tip.setAttribute("role", "presentation");
  tip.hidden = true;
  const showTip = (e: PointerEvent | MouseEvent, data: string | TipData) => {
    renderTip(tip, data);
    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX - box.left - 19, y = e.clientY - box.top + 16;
    if (x + w > box.width - 4) x = Math.max(4, e.clientX - box.left - w + 19);
    // Above the pointer when there is no room below; the notch then points down.
    const above = y + h > box.height;
    if (above) y = Math.max(0, e.clientY - box.top - h - 14);
    x = Math.max(0, x);
    tip.classList.toggle("above", above);
    // The notch stays under the pointer however the box was moved to fit.
    tip.style.setProperty("--nx", `${Math.min(w - 14, Math.max(14, e.clientX - box.left - x))}px`);
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  };
  const hideTip = () => { tip.hidden = true; };
  return { tip, showTip, hideTip };
}

// Hover tooltips for Observable Plot marks. A mark tags each of its elements with `tipLabel(mark, row)`; a pointer over one
// shows `tipFor(mark, row)`. The tag is moved off aria-label, which screen readers would read out.
const tipLabel = (mark: string) => (_: unknown, i: number) => `tip:${mark}:${i}`;
function tipOverMarks(host: HTMLElement, chart: Element, tipFor: (mark: string, row: number) => TipData | null) {
  const { tip, showTip, hideTip } = makeTooltip(host);
  host.style.position = "relative";
  host.append(tip);
  chart.querySelectorAll("[aria-label^='tip:']").forEach((n) => {
    n.setAttribute("data-tip", n.getAttribute("aria-label")!.slice(4));
    n.removeAttribute("aria-label");
  });
  chart.addEventListener("pointermove", (e) => {
    const hit = (e.target as Element).closest("[data-tip]")?.getAttribute("data-tip");
    const [mark, row] = hit?.split(":") ?? [];
    const data = hit ? tipFor(mark, +row) : null;
    if (data) showTip(e as PointerEvent, data); else hideTip();
  });
  chart.addEventListener("pointerleave", hideTip);
  return host;
}

// ---- 100% bar --------------------------------------------------------------------------------------------

// One bar per area, split into the categories and always spanning 100 percent, with the shares inside and a legend below.
// `colors` pins category colours (men and women keep the pyramid's).
export function stacked100({ rows, order, seriesOrder, pal, format, width, height, colors }: {
  rows: BarRow[]; order?: string[]; seriesOrder?: string[]; pal: Palette; format: Fmt; width: number; height?: number; colors?: string[];
}) {
  const cats = order ?? [...new Set(rows.map((r) => r.category))];
  const series = seriesOrder ?? [...new Set(rows.map((r) => r.series))];
  const value = (c: string, s: string) => rows.find((r) => r.category === c && r.series === s)?.value ?? 0;
  const areaColor = areaColors(pal, series.length);
  // Without pinned colours a bar's parts are tones of its area's colour: the first part full strength, the next lighter.
  const TONES = [100, 42, 22, 12];
  const tone = (si: number, i: number) => `color-mix(in srgb, ${areaColor[si]} ${TONES[Math.min(i, TONES.length - 1)]}%, ${pal.surface})`;
  const colour = (i: number, si = 0) => colors?.[i] ?? (cats.length <= TONES.length ? tone(si, i) : CATEGORY_COLORS[i % CATEGORY_COLORS.length]);
  const onDark = (i: number) => (colors ? i === 0 || colors[i] === pal.male : i === 0);
  const wrap = document.createElement("div");
  wrap.style.cssText = `position:relative;display:flex;flex-direction:column;justify-content:center;gap:14px;`;
  const { tip, showTip, hideTip } = makeTooltip(wrap);
  // Bars grow with the space the panel has, between 24 and 72 pixels thick. In a tight panel the key goes (each part is named in
  // its bar or its tooltip), so the bars keep their room.
  // Each area takes its name line (about 28px) and a 14px gap; the key about 26px.
  const n = series.length, fixed = n * 28 + (n - 1) * 14;
  const fit = (key: boolean) => (height! - 8 - fixed - (key ? 40 : 0)) / n;
  const keyFits = !height || fit(true) >= 24;
  const barH = height ? Math.round(Math.max(18, Math.min(72, fit(keyFits)))) : 34;
  const showKey = keyFits;
  series.forEach((s, si) => {
    const row = document.createElement("div");
    const head = document.createElement("div");
    head.style.cssText = "display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;color:var(--text);margin-bottom:6px;";
    head.innerHTML = `<i style="width:9px;height:9px;border-radius:50%;background:${areaColor[si]};display:inline-block"></i>`;
    head.append(document.createTextNode(s));
    const bar = document.createElement("div");
    bar.style.cssText = `display:flex;height:${barH}px;gap:3px;`;
    cats.forEach((c, i) => {
      const v = value(c, s);
      if (!(v > 0)) return;
      const seg = document.createElement("div");
      seg.style.cssText = `width:${v * 100}%;background:${colour(i, si)};display:flex;align-items:center;justify-content:flex-start;padding:0 10px;font-size:14px;font-weight:700;color:${onDark(i) ? pal.surface : pal.ink};white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums;border-radius:4px;`;
      if (v * width > 150) seg.innerHTML = `${c.replace(/[&<>]/g, "")}<span style="font-weight:400;margin-left:6px">${format(v)}</span>`;
      else if (v * width > 46) seg.textContent = format(v);
      const src = rows.find((r) => r.category === c && r.series === s), note = src?.note;
      seg.addEventListener("pointermove", (e) => showTip(e, { title: c, rows: [{ label: series.length > 1 ? s : undefined, value: format(v), color: series.length > 1 ? areaColor[Math.min(series.indexOf(s), areaColor.length - 1)] : colour(i), sub: note, method: src?.method }] }));
      seg.addEventListener("pointerleave", hideTip);
      bar.append(seg);
    });
    row.append(head, bar);
    wrap.append(row);
  });
  const legendEl = document.createElement("div");
  legendEl.style.cssText = "display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;color:var(--muted);";
  cats.forEach((c, i) => {
    const item = document.createElement("span");
    item.style.cssText = "display:inline-flex;align-items:center;gap:6px;";
    item.innerHTML = (colors ? [0] : series.map((_, si) => si)).map((si) => `<i style="width:12px;height:12px;border-radius:3px;background:${colour(i, si)};display:inline-block"></i>`).join("");
    item.append(document.createTextNode(c));
    legendEl.append(item);
  });
  if (showKey) wrap.append(legendEl);
  wrap.append(tip);
  return wrap;
}

// ---- donut -----------------------------------------------------------------------------------------------

// Categories take their own colours (Okabe-Ito, minus the blue and orange that mean selected and compared area), so a ring is
// told apart from the other ring by position, not by hue. Two areas are drawn as two rings: the outer is the selected area.
export { CATEGORY_COLORS } from "./palette";

// An annular sector between radii r0 and r1, from angle a0 to a1 (radians, clockwise from 12 o'clock).
export function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const full = a1 - a0 >= Math.PI * 2 - 1e-6;
  const end = full ? a0 + Math.PI * 2 - 1e-4 : a1;
  const pt = (a: number, r: number) => `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;
  const large = end - a0 > Math.PI ? 1 : 0;
  return `M${pt(a0, r1)}A${r1},${r1} 0 ${large} 1 ${pt(end, r1)}L${pt(end, r0)}A${r0},${r0} 0 ${large} 0 ${pt(a0, r0)}Z`;
}

export function donut({ rows, order, seriesOrder, pal, format, width, height, colors }: {
  rows: BarRow[]; order?: string[]; seriesOrder?: string[]; pal: Palette; format: Fmt; width: number; height?: number; colors?: string[];
}) {
  const cats = order ?? [...new Set(rows.map((r) => r.category))];
  const series = seriesOrder ?? [...new Set(rows.map((r) => r.series))];
  const value = (c: string, s: string) => rows.find((r) => r.category === c && r.series === s)?.value ?? 0;
  const areaColor = areaColors(pal, series.length);
  // Without pinned colours a bar's parts are tones of its area's colour: the first part full strength, the next lighter.
  const TONES = [100, 42, 22, 12];
  const tone = (si: number, i: number) => `color-mix(in srgb, ${areaColor[si]} ${TONES[Math.min(i, TONES.length - 1)]}%, ${pal.surface})`;
  const colour = (i: number, si = 0) => colors?.[i] ?? (cats.length <= TONES.length ? tone(si, i) : CATEGORY_COLORS[i % CATEGORY_COLORS.length]);
  const onDark = (i: number) => (colors ? i === 0 || colors[i] === pal.male : i === 0);
  const h = Math.max(120, height ?? 200);
  const size = Math.max(100, Math.min(h - 4, width * 0.46));
  const cx = size / 2, cy = size / 2;
  const rings = series.slice(0, 2);
  const outer = size / 2 - 2;
  const thickness = rings.length > 1 ? outer * 0.26 : outer * 0.34;
  const gap = 3;

  const NS = "http://www.w3.org/2000/svg";
  // The tooltip looks like Observable Plot's: a surface-coloured box with a thin slate border and a notch pointing at the mark.
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;display:flex;align-items:center;gap:14px;height:100%;min-height:0;";
  const { tip, showTip, hideTip } = makeTooltip(wrap);
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.style.flex = "none";
  rings.forEach((s, ri) => {
    const r1 = outer - ri * (thickness + gap), r0 = r1 - thickness;
    const track = document.createElementNS(NS, "path");
    track.setAttribute("d", arcPath(cx, cy, r0, r1, 0, Math.PI * 2));
    track.setAttribute("fill", pal.grid);
    track.setAttribute("opacity", "0.5");
    svg.append(track);
    let a = 0;
    cats.forEach((c, i) => {
      const v = value(c, s);
      if (!(v > 0)) return;
      const a1 = a + v * Math.PI * 2;
      const slice = document.createElementNS(NS, "path");
      slice.setAttribute("d", arcPath(cx, cy, r0, r1, a, Math.min(a1, Math.PI * 2)));
      slice.setAttribute("fill", colour(i));
      slice.setAttribute("stroke", pal.surface);
      slice.setAttribute("stroke-width", "1.5");
      const src = rows.find((r) => r.category === c && r.series === s), note = src?.note;
      slice.style.cursor = "default";
      slice.addEventListener("pointermove", (e) => showTip(e, { title: c, rows: [{ label: series.length > 1 ? s : undefined, value: format(v), color: series.length > 1 ? areaColor[Math.min(series.indexOf(s), areaColor.length - 1)] : colour(i), sub: note, method: src?.method }] }));
      slice.addEventListener("pointerleave", hideTip);
      svg.append(slice);
      a = a1;
    });
  });
  // The leading category of the selected area in the middle.
  const first = series[0];
  let top = 0;
  cats.forEach((c, i) => { if (value(c, first) > value(cats[top], first)) top = i; });
  const inner = outer - (rings.length - 1) * (thickness + gap) - thickness;
  const centre = document.createElementNS(NS, "text");
  centre.setAttribute("x", String(cx));
  centre.setAttribute("y", String(cy + 1));
  centre.setAttribute("text-anchor", "middle");
  centre.setAttribute("fill", pal.ink);
  centre.setAttribute("font-weight", "700");
  centre.setAttribute("font-size", String(Math.max(12, Math.min(22, inner * 0.42))));
  centre.setAttribute("font-family", "var(--f-display)");
  centre.textContent = format(value(cats[top], first));
  const sub = document.createElementNS(NS, "text");
  sub.setAttribute("x", String(cx));
  sub.setAttribute("y", String(cy + Math.max(14, inner * 0.38)));
  sub.setAttribute("text-anchor", "middle");
  sub.setAttribute("fill", pal.ink2);
  sub.setAttribute("font-size", "10.5");
  // The category's name, on up to two lines that fit inside the ring (about 5.6px a character at 10.5px), shortened only if two
  // lines are not enough.
  const fit = Math.max(8, Math.floor((inner * 1.55) / 5.6));
  const lines: string[] = [];
  for (const w of cats[top].split(" ")) {
    const last = lines.at(-1);
    if (last != null && `${last} ${w}`.length <= fit) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  if (lines.length > 2) lines.splice(1, lines.length - 1, lines.slice(1).join(" "));
  lines.forEach((l, i) => {
    const t = document.createElementNS(NS, "tspan");
    t.setAttribute("x", String(cx));
    if (i) t.setAttribute("dy", "12.5");
    t.textContent = l.length > fit ? `${l.slice(0, fit - 1)}…` : l;
    sub.append(t);
  });
  svg.append(centre, sub);

  wrap.append(svg, tip);
  const legendEl = document.createElement("div");
  legendEl.style.cssText = "flex:1;min-width:0;display:grid;gap:3px;font-size:12px;overflow:auto;max-height:100%;";
  if (rings.length > 1) {
    const head = document.createElement("div");
    head.style.cssText = "display:grid;grid-template-columns:12px 1fr auto auto;gap:6px;color:var(--muted);font-size:11px;";
    head.innerHTML = `<span></span><span></span>${rings.map((s, i) => `<span style="display:flex;align-items:center;gap:4px;justify-content:flex-end;"><i style="width:8px;height:8px;border-radius:50%;background:${areaColor[i]};display:inline-block"></i>${s}</span>`).join("")}`;
    legendEl.append(head);
  }
  cats.forEach((c, i) => {
    const row = document.createElement("div");
    row.style.cssText = `display:grid;grid-template-columns:12px 1fr ${rings.map(() => "auto").join(" ")};gap:6px;align-items:center;`;
    const sw = document.createElement("i");
    sw.style.cssText = `width:10px;height:10px;border-radius:3px;background:${colour(i)};display:inline-block;`;
    const name = document.createElement("span");
    name.textContent = c;
    name.dataset.hint = c; // the full name, when it is cut short (lib/hints.ts)
    name.style.cssText = "min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);";
    row.append(sw, name);
    for (const s of rings) {
      const v = document.createElement("b");
      v.textContent = format(value(c, s));
      v.style.cssText = "font-variant-numeric:tabular-nums;font-weight:600;text-align:right;color:var(--text);";
      row.append(v);
    }
    legendEl.append(row);
  });
  wrap.append(legendEl);
  return wrap;
}
