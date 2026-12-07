// Lays the report out as a PDF with react-pdf, set as a printed reference handbook:
// - The cover is the area itself: its name set large on the basin navy beside a fine-line atlas of the state's counties with the
//   area lit in amber, and six key figures beneath.
// - A thumb index runs down the right edge of every page: each section owns a colour (theme SECTION_COLOR) and a tab at its own
//   height, so a reader finds a section by thumb. The cover and contents show every tab; an inside page lights its own.
// - Inside pages open with a large section number and the page's title, then one ruled row of key figures, then numbered figures,
//   each with its note and source beneath. A running head and the page number frame every page.
// - A contents page with the sources follows the cover when the report has more than one section.
// Every page is positioned in points from the geometry below, so the same data can be set in portrait or landscape; the grid is
// 2 columns by 3 rows in portrait and 3 by 2 in landscape (the dashboard's own three-column layout).
import { Circle, Document, Link, Page, Path, Rect, Svg, Text, View, type DocumentProps } from "@react-pdf/renderer";
import { geoMercator, geoPath } from "d3-geo";
import qrcode from "qrcode-generator";
import type { ReactElement } from "react";
import { TYPE_LABEL } from "../lib/indicators";
import { site } from "../lib/site";
import type { GridPage, ReportModel, TablePage } from "./build";
import { BarChart, ColumnChart, DivergingChart, DonutChart, TripleChart, LineChart, Pyramid, StackedChart } from "./charts";
import { ChoroplethMap, FlowDiagram, FlowRouteMap, mapFrame } from "./maps";
import { placePanels } from "./layout";
import type { Orientation, Panel, PanelData, Tile } from "./model";
import { SECTIONS } from "./sections";
import { AMBER, C, F, METHOD_STYLE, sectionColor } from "./theme";

type Feature = GeoJSON.Feature<GeoJSON.Geometry, any>;

/** Page geometry in points: margins (the right one leaves room for the thumb index), where the heading, key figures and figures
 *  start, the figure grid, and the run of the thumb index. */
const GEO = {
  portrait: { W: 612, H: 792, L: 48, R: 64, head: 20, sec: 50, kf: 116, body: 178, bottom: 56, cols: 2, rows: 3, gap: 22, rowGap: 14, tabTop: 76, tabRun: 610 },
  landscape: { W: 792, H: 612, L: 44, R: 60, head: 18, sec: 46, kf: 110, body: 168, bottom: 46, cols: 3, rows: 2, gap: 20, rowGap: 14, tabTop: 60, tabRun: 470 },
} as const;
const TAB_W = 21;

const body = (size: number, extra: object = {}) => ({ fontFamily: F.body, fontSize: size, color: C.ink, ...extra });
const display = (size: number, extra: object = {}) => ({ fontFamily: F.display, fontSize: size, color: C.frame, fontWeight: 800 as const, ...extra });
/** The kind of area in plain words ("City or town"), without the region's name repeated. */
export const kindOf = (type: string) => (TYPE_LABEL[type] ?? type).replace(/^WFRC region \((.*)\)$/, "$1");

// ---- sections, the thumb index and the running furniture ------------------------------------------------------------

/** Whether the report has a contents page after the cover: when it has more than one section. */
export const hasContents = (m: ReportModel) => m.sections.length > 1;

/** The report's sections in the order they first appear, numbered 1, 2, 3... */
function sectionList(m: ReportModel): string[] {
  const seen: string[] = [];
  for (const p of m.pages) if (!seen.includes(p.section)) seen.push(p.section);
  return seen;
}

/** The thumb index: one tab per section down the right edge, each at its own height. `active` lights one tab and fades the rest;
 *  without it every tab is lit (the cover and the contents). */
function ThumbIndex({ m, active }: { m: ReportModel; active?: string }): ReactElement {
  const g = GEO[m.orientation];
  const list = sectionList(m);
  const step = Math.min(46, g.tabRun / Math.max(1, list.length));
  return (
    <>
      {list.map((s, i) => (
        <View key={s} style={{ position: "absolute", right: 0, top: g.tabTop + i * step, width: TAB_W, height: step - 3.5, backgroundColor: sectionColor(s), opacity: active && active !== s ? 0.16 : 1, borderLeftWidth: 1.5, borderLeftColor: C.white, alignItems: "center", justifyContent: "center" }}>
          <Text style={body(9, { color: C.white, fontWeight: 800 })}>{i + 1}</Text>
        </View>
      ))}
    </>
  );
}

/** The running head and foot of an inside page: the profile's name and the section above; the publisher and the page number below. */
function Furniture({ m, section }: { m: ReportModel; section: string }): ReactElement {
  const g = GEO[m.orientation];
  const { cmp, sel } = m.ctx;
  return (
    <>
      <View style={{ position: "absolute", left: g.L, right: g.R, top: g.head, flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={body(7.6, { color: C.faint })}><Text style={{ color: C.frame, fontWeight: 700 }}>{sel.label}{cmp ? ` and ${cmp.label}` : ""}</Text>   Community profile, {m.ctx.v - 4}–{m.ctx.v}</Text>
        <Text style={body(7.6, { color: C.faint })}>{section}</Text>
      </View>
      <Text style={body(7.2, { color: C.faint, position: "absolute", left: g.L, bottom: 22 })}>Wasatch Front Regional Council, {m.generated}</Text>
      <Text style={body(10, { color: C.frame, fontWeight: 800, position: "absolute", right: g.R, bottom: 21 })} render={({ pageNumber }) => String(pageNumber)} />
    </>
  );
}

/** Which colour stands for which area: a filled dot for the selected area and a ring for the compared one, as in the app. */
function AreaKey({ m }: { m: ReportModel }): ReactElement | null {
  const { sel, cmp } = m.ctx;
  if (!cmp) return null;
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: C.sel }} /><Text style={body(8, { color: C.sel, fontWeight: 700 })}>{sel.label}</Text></View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5, borderColor: C.cmp }} /><Text style={body(8, { color: C.cmp, fontWeight: 700 })}>{cmp.label}</Text></View>
    </View>
  );
}

/** A page's opening: the section's number, large and light in the section's colour, beside the section's name and the page's title;
 *  the key to the two areas' colours at the right when two are compared. */
function SectionHeading({ m, section, num, title }: { m: ReportModel; section: string; num: number; title: string }): ReactElement {
  const g = GEO[m.orientation];
  const color = sectionColor(section);
  const size = title.length > 34 ? 19 : 23;
  return (
    <View style={{ position: "absolute", left: g.L, right: g.R, top: g.sec, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12, flexShrink: 1 }}>
        <Text style={body(58, { color, fontWeight: 300, lineHeight: 0.8, letterSpacing: -2 })}>{num}</Text>
        <View style={{ flexShrink: 1, paddingBottom: 1 }}>
          <Text style={body(9.5, { color, fontWeight: 700, marginBottom: 3 })}>{section}</Text>
          <Text style={display(size, { lineHeight: 1.02, letterSpacing: -0.4 })}>{title}</Text>
        </View>
      </View>
      <View style={{ paddingBottom: 3 }}><AreaKey m={m} /></View>
    </View>
  );
}

// ---- key figures --------------------------------------------------------------------------------------------------

function MethodChip({ method }: { method: Tile["method"] }): ReactElement | null {
  if (!method) return null;
  const s = METHOD_STYLE[method];
  return <View style={{ backgroundColor: s.bg, borderRadius: 2, paddingHorizontal: 2.4, height: 8, justifyContent: "center" }}><Text style={body(5.2, { fontWeight: 700, color: s.ink, lineHeight: 1 })}>{s.letter}</Text></View>;
}

/** One key figure: its label (how it was made in the corner), the value with its margin, the change since the last non-overlapping
 *  5-year estimate (or what the figure is), and the compared area's value in brine. `big` sets it at the cover's size. */
export function TileView({ t, w, h, big = false, rule = true }: { t: Tile; w: number; h: number; big?: boolean; rule?: boolean }): ReactElement {
  const moe = t.meta.startsWith("±") ? t.meta : "";
  const meta = moe ? "" : t.meta;
  const max = big ? 30 : 18;
  // The label gets two lines, broken here and drawn one Text each: react-pdf adds an ellipsis after the first line whenever maxLines
  // is set, and drops the second line of a Text broken with a newline. Greedy word wrap at 0.56 em a character (as Overpass semibold measures) in the width beside
  // the method chip. A label that needs a third line at the usual size is set smaller, down to 6.2 pt, and only then cut at a word.
  const wrap = (pt: number, text: string) => {
    const per = Math.max(1, Math.floor((w - 12) / (pt * 0.56)));
    const out: string[] = [];
    for (const word of text.split(" ")) {
      const last = out.length ? out[out.length - 1] : "";
      if (out.length && last.length + 1 + word.length <= per) out[out.length - 1] = `${last} ${word}`;
      else out.push(word);
    }
    return out;
  };
  // The short label, where there is one, stands in when the full one would need a third line even at the smallest size.
  const text = t.short && wrap(6.2, t.label).length > 2 ? t.short : t.label;
  let labelPt = big ? 8.4 : 7.4;
  while (labelPt > 6.2 && wrap(labelPt, text).length > 2) labelPt -= 0.2;
  let labelLines = wrap(labelPt, text);
  if (labelLines.length > 2) {
    const words = text.split(" ");
    while (words.length > 1 && wrap(labelPt, words.join(" ") + "…").length > 2) words.pop();
    labelLines = wrap(labelPt, words.join(" ") + "…");
  }
  const size = Math.max(10, Math.min(max, (w - 4) / (t.value.length * 0.6 + (moe ? moe.length * 0.24 : 0) + 0.4)));
  return (
    <View style={{ width: w, height: h, ...(rule ? { borderTopWidth: big ? 1.2 : 0, borderTopColor: C.frame, paddingTop: big ? 6 : 0 } : {}) }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4, height: big ? 13 : 19 }}>
        <View style={{ flex: 1 }}>{labelLines.map((l, i) => <Text key={i} style={body(labelPt, { color: C.muted, fontWeight: 600, lineHeight: 1.2 })}>{l}</Text>)}</View>
        <MethodChip method={t.method} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, marginTop: big ? 3 : 1 }}>
        <Text style={display(size, { color: C.ink, lineHeight: 1.05, letterSpacing: big ? -0.8 : -0.4 })}>{t.value}</Text>
        {moe ? <Text style={body(big ? 7.4 : 6.6, { color: C.faint, paddingBottom: big ? 4 : 2 })}>{moe.replace(", use with caution", "")}</Text> : null}
      </View>
      {t.change
        ? <Text style={body(big ? 8 : 7, { color: C.muted, marginTop: 2, maxLines: big ? 1 : 2, lineHeight: 1.25 })}><Text style={{ fontWeight: 700, color: C.ink }}>{t.change.text}</Text> {t.change.since}</Text>
        : <Text style={body(big ? 8 : 7, { color: C.muted, marginTop: 2, maxLines: big ? 1 : 2, lineHeight: 1.25 })}>{meta}</Text>}
      {moe.includes("caution") && <Text style={body(6.2, { color: C.amberInk, fontWeight: 600 })}>Use with caution</Text>}
      {t.compare && <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", justifyContent: "space-between", gap: 4 }}>
        <Text style={body(7, { color: C.muted, maxLines: 1, textOverflow: "ellipsis", flex: 1 })}>{t.compare.label}</Text>
        <Text style={body(7.4, { color: C.cmp, fontWeight: 700 })}>{t.compare.value}</Text>
      </View>}
    </View>
  );
}

/** The page's key figures in one row, divided by hairlines. */
function KeyFigures({ m, tiles }: { m: ReportModel; tiles: Tile[] }): ReactElement | null {
  if (!tiles.length) return null;
  const g = GEO[m.orientation];
  const w = g.W - g.L - g.R, pad = 11;
  const tw = w / tiles.length;
  const h = m.ctx.cmp ? 72 : 54;
  return (
    <View style={{ position: "absolute", left: g.L, top: g.kf, width: w, height: h, flexDirection: "row" }}>
      {tiles.map((t, i) => (
        <View key={t.label} style={{ width: tw, paddingLeft: i ? pad : 0, paddingRight: pad, borderLeftWidth: i ? 0.6 : 0, borderLeftColor: C.border }}>
          <TileView t={t} w={tw - pad - (i ? pad : 0)} h={h} rule={false} />
        </View>
      ))}
    </View>
  );
}

// ---- figures ------------------------------------------------------------------------------------------------------

function Chart({ data, w, h }: { data: PanelData; w: number; h: number }): ReactElement | null {
  switch (data.kind) {
    // The app's forms: a whole of two to five parts is a donut (a hue for each part, a compared area as the inner ring); ordered
    // bands, longer and sorted lists are horizontal bars; categories that run in time (decades built) are columns.
    case "bars": return <BarChart rows={data.rows} order={data.order} series={data.series} w={w} h={h} fmt={data.fmt} />;
    case "columns": return <ColumnChart rows={data.rows} order={data.order} series={data.series} w={w} h={h} fmt={data.fmt} />;
    case "donut": return new Set(data.rows.map((r) => r.category)).size <= 5
      ? <DonutChart rows={data.rows} order={data.order} series={data.series} w={w} h={h} fmt={data.fmt} />
      : <BarChart rows={data.rows} order={data.order} series={data.series} w={w} h={h} fmt={data.fmt} />;
    case "stacked": return <StackedChart rows={data.rows} order={data.order} series={data.series} w={w} h={h} fmt={data.fmt} plain={data.plain} />;
    case "line": return <LineChart series={data.series} w={w} h={h} fmt={data.fmt} tick={data.tick} highlight={data.highlight} zero={data.zero} />;
    case "pyramid": return <Pyramid rows={data.rows} other={data.other} ages={data.ages} w={w} h={h} otherLabel={data.otherLabel} />;
    case "map": return <ChoroplethMap w={w} h={h - 9} uid={data.uid} tracts={data.tracts} values={data.values} cuts={data.cuts} area={data.area} tick={data.tick} context={data.context} names={data.names} />;
    case "flow": return <FlowRouteMap w={w} h={h - (data.outside ? 16 : 0)} uid={data.uid || "flow"} frame={data.frame} context={data.context} shapes={data.shapes} focusId={data.focusId} places={data.places} flows={data.flows} names={(id) => data.names.get(id) ?? id} fmt={data.fmt} />;
    case "triple": return <TripleChart rows={data.rows} w={w} h={h} fmt={data.fmt} />;
    case "diverging": return <DivergingChart rows={data.rows} w={w} h={h} leftLabel={data.leftLabel} rightLabel={data.rightLabel} fmt={data.fmt} />;
    case "flowsum": return <FlowDiagram w={w} h={h} out={data.out} inn={data.inn} outTitle={data.outTitle} innTitle={data.innTitle} fmt={data.fmt} />;
    default: return null;
  }
}

const noteLines = (note: string | undefined, w: number) => (note ? Math.min(4, Math.ceil((note.length * 6 * 0.5) / w)) : 0);

/** A figure: a rule in its section's colour, its number and title, the chart, and the note and source at the foot. `fig` is its
 *  number ("3.2": the section, then the figure's place in it); `color` the section's colour. */
export function PanelView({ panel, w, h, fig, color = C.ink, kicker }: { panel: Panel; w: number; h: number; fig?: string; color?: string; kicker?: string }): ReactElement {
  const lines = noteLines(panel.note, w);
  const noteH = lines ? lines * 7.6 + 4 : 0;
  const d = panel.data;
  const extra = d.kind === "map" ? d.summary : d.kind === "flow" || d.kind === "flowsum" ? d.outside : "";
  const label = kicker ?? (fig ? `Figure ${fig}` : "");
  // A title too long for the line beside its number goes below it, on up to two lines of its own, rather than being cut short.
  const room = Math.floor((w - (label ? label.length * 4.6 + 8 : 0)) / 5.6);
  const stacked = panel.title.length > room;
  const titleLines = stacked ? Math.min(2, Math.ceil(panel.title.length / Math.max(1, Math.floor(w / 5.6)))) : 1;
  const headH = stacked ? 21 + 13 * titleLines : 21;
  const chartH = h - 8 - headH - noteH - (extra ? 9 : 0);
  const title = panel.title;
  return (
    <View style={{ width: w, height: h, borderTopWidth: 0.9, borderTopColor: color, paddingTop: 6 }}>
      <View style={{ flexDirection: stacked ? "column" : "row", alignItems: stacked ? "flex-start" : "flex-end", gap: stacked ? 2 : 7, height: headH }}>
        {label ? <Text style={body(7.6, { color, fontWeight: 700, paddingBottom: 1 })}>{label}</Text> : null}
        <Text style={display(10.4, { fontWeight: 800, color: C.ink, lineHeight: 1.2, maxLines: 2, textOverflow: "ellipsis" })}>{title}</Text>
      </View>
      {d.kind === "empty" ? (
        <View style={{ height: chartH, alignItems: "center", justifyContent: "center" }}><Text style={body(7.6, { color: C.muted })}>{d.text}</Text></View>
      ) : (
        <Chart data={d} w={w} h={chartH} />
      )}
      {extra ? <Text style={body(6, { color: C.muted, marginTop: 1 })}>{extra.length * 3 > w * (d.kind === "flow" ? 2 : 1) ? `${extra.slice(0, Math.floor((w * (d.kind === "flow" ? 2 : 1)) / 3) - 1)}…` : extra}</Text> : null}
      {panel.note ? <Text style={body(6, { color: C.faint, lineHeight: 1.3, position: "absolute", left: 0, right: 0, bottom: 0 })}>{panel.note}</Text> : null}
    </View>
  );
}

/** Whether a map's frame (where people live, maps.ts mapFrame) is taller than it is wide, for a map page's grid. */
function tall(frame: Feature | GeoJSON.FeatureCollection): boolean {
  const [[x0, y0], [x1, y1]] = geoPath(geoMercator().fitExtent([[0, 0], [1000, 1000]], frame as any)).bounds(frame as any);
  return y1 - y0 > (x1 - x0) * 1.15;
}

function GridPageView({ p, m, index, num, first }: { p: GridPage; m: ReportModel; index: number; num: number; first: number }): ReactElement {
  const g0 = GEO[m.orientation];
  // A map page of a tall area (a county strung along the Wasatch Front) in portrait takes three narrow columns of taller maps.
  const mapArea = p.panels.map((x) => x.data).find((d) => d.kind === "map");
  const grid = mapArea && mapArea.kind === "map" && m.orientation === "portrait" && tall(mapFrame(mapArea.area, mapArea.tracts)) ? { cols: 3, rows: 2 } : undefined;
  const g = grid ? { ...g0, ...grid, gap: 16 } : g0;
  const bw = g.W - g.L - g.R;
  const color = sectionColor(p.section);
  const top = p.tiles.length ? g.body + (m.ctx.cmp ? 20 : 0) : g.kf + 4;
  const gridH = g.H - g.bottom - top;
  const cw = (bw - g.gap * (g.cols - 1)) / g.cols, ch = (gridH - g.rowGap * (g.rows - 1)) / g.rows;
  const dropped: string[] = [];
  const placed = placePanels(p.panels, m.orientation, dropped, grid);
  if (dropped.length) console.warn(`report: no room on "${p.title}" for ${dropped.join(", ")}`);
  return (
    <Page size={[g.W, g.H]} style={{ backgroundColor: C.white }} bookmark={m.pages[index - 1]?.section !== p.section ? p.section : undefined}>
      <Furniture m={m} section={p.section} />
      <SectionHeading m={m} section={p.section} num={num} title={p.title} />
      <KeyFigures m={m} tiles={p.tiles} />
      {placed.map(({ panel, row, col, cs, rs }, k) => (
        <View key={panel.title} style={{ position: "absolute", left: g.L + col * (cw + g.gap), top: top + row * (ch + g.rowGap) }}>
          <PanelView panel={panel} w={cw * cs + g.gap * (cs - 1)} h={ch * rs + g.rowGap * (rs - 1)} fig={`${num}.${first + k}`} color={color} />
        </View>
      ))}
      <ThumbIndex m={m} active={p.section} />
    </Page>
  );
}

// ---- cover --------------------------------------------------------------------------------------------------------

/** The cover's locator: every county in the state in fine lines (the WFRC region's a little brighter), the area lit in amber, the
 *  compared area outlined in brine. An area too small to see at this scale is marked with a ring. */
export function Locator({ loc, w, h }: { loc: ReportModel["locator"]; w: number; h: number }): ReactElement | null {
  const { counties, area, cmp, state } = loc;
  const frame = state ?? (counties.length ? { type: "FeatureCollection", features: counties } : null);
  if (!frame) return null;
  const projection = geoMercator().fitExtent([[2, 2], [w - 2, h - 2]], frame as any);
  const path = geoPath(projection);
  const region = new Set(site.listed?.counties ?? []);
  const d = (f: Feature | null) => (f ? path(f as any) ?? "" : "");
  const small = area ? path.area(area as any) < 40 : false;
  const [cx, cy] = area ? path.centroid(area as any) : [0, 0];
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {counties.map((f) => {
        const lit = region.has(f.properties.id);
        return <Path key={f.properties.id} d={d(f)} fill={lit ? C.white : "none"} fillOpacity={lit ? 0.07 : 0} stroke={C.white} strokeOpacity={lit ? 0.45 : 0.22} strokeWidth={lit ? 0.8 : 0.6} strokeLinejoin="round" />;
      })}
      {cmp && <Path d={d(cmp)} fill="none" stroke={C.brineOnFrame} strokeWidth={1.2} strokeLinejoin="round" />}
      {area && <Path d={d(area)} fill={AMBER} stroke={C.white} strokeWidth={1.1} strokeLinejoin="round" />}
      {area && small && Number.isFinite(cx) && <Circle cx={cx} cy={cy} r={6.5} fill="none" stroke={AMBER} strokeWidth={1.6} />}
    </Svg>
  );
}

/** How to read the numbers: the three ways a figure is made, and the margins of error. */
function HowToRead({ m, w }: { m: ReportModel; w: number }): ReactElement {
  const way = (k: keyof typeof METHOD_STYLE, label: string, text: string) => (
    <View key={label} style={{ flexDirection: "row", gap: 5, marginBottom: 2.5 }}>
      <View style={{ width: 9, alignItems: "center", paddingTop: 0.5 }}><MethodChip method={k as Tile["method"]} /></View>
      <Text style={body(7, { lineHeight: 1.4, flex: 1 })}><Text style={{ fontWeight: 700 }}>{label}. </Text>{text}</Text>
    </View>
  );
  return (
    <View style={{ width: w }}>
      <Text style={display(10, { marginBottom: 5 })}>How to read the numbers</Text>
      {way("direct", "Published", "The Census Bureau publishes this value for exactly this area.")}
      {way("aggregated", "Aggregate", "An exact sum of whole Census blocks or block groups inside the area.")}
      {way("allocated", "Estimate", "A WFRC estimate from block groups only partly inside the area.")}
      <Text style={body(7, { lineHeight: 1.4, color: C.muted, marginTop: 2 })}>{`American Community Survey figures carry a 90 percent margin of error, marked use with caution when it is over 30 percent of the estimate. Change is measured from the last 5-year period that does not overlap ${m.ctx.v - 4}–${m.ctx.v}.`}</Text>
    </View>
  );
}

function LiveProfile({ m, qr = 70, dark = false }: { m: ReportModel; qr?: number; dark?: boolean }): ReactElement {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <Link src={m.ctx.url}><Qr url={m.ctx.url} size={qr} /></Link>
      <View style={{ width: 120 }}>
        <Text style={display(9, { color: dark ? C.white : C.frame })}>The live profile</Text>
        <Text style={body(7, { color: dark ? C.salt2 : C.muted, lineHeight: 1.4, marginTop: 2 })}>Every chart as a table and CSV, any map, and any area to compare.</Text>
      </View>
    </View>
  );
}

function Cover({ m }: { m: ReportModel }): ReactElement {
  const g = GEO[m.orientation];
  const { sel, cmp } = m.ctx;
  const portrait = m.orientation === "portrait";
  const words = sel.label.length;
  const tiles = m.coverTiles.slice(0, 6);
  const solo = !hasContents(m); // a one-section report has no contents page, so the cover carries how to read it
  if (portrait) {
    const lift = solo ? 70 : 0; // everything in the field moves up by this much when the field is shorter
    const field = 498 - lift;
    const nameSize = words > 24 ? 44 : words > 16 ? 58 : 76;
    const gw = g.W - g.L - g.R, gap = 20, tw = (gw - 2 * gap) / 3;
    return (
      <Page size={[g.W, g.H]} style={{ backgroundColor: C.white }}>
        <View style={{ position: "absolute", left: 0, top: 0, width: g.W, height: field, backgroundColor: C.frame }} />
        <View style={{ position: "absolute", left: g.L, top: 42 }}>
          <Text style={body(9.6, { color: C.white, fontWeight: 700 })}>Wasatch Front Regional Council</Text>
          <Text style={body(9, { color: "#9fb3ba", marginTop: 2 })}>Community profiles</Text>
        </View>
        <View style={{ position: "absolute", left: 336, top: 70 }}><Locator loc={m.locator} w={216} h={300 - lift} /></View>
        <View style={{ position: "absolute", left: g.L, top: 218 - lift, width: 300 }}>
          <Text style={body(11, { color: AMBER, fontWeight: 700, marginBottom: 6 })}>Community profile</Text>
          <Text style={body(nameSize, { color: C.white, fontWeight: 900, lineHeight: 0.92, letterSpacing: -2.4 })}>{sel.label}</Text>
        </View>
        <View style={{ position: "absolute", left: g.L, top: 404 - lift, width: 420 }}>
          <Text style={body(11, { color: C.salt2, lineHeight: 1.45 })}>{kindOf(sel.type)}{"\n"}{m.ctx.v - 4}–{m.ctx.v} American Community Survey and other sources</Text>
          {cmp && <Text style={body(11, { color: C.white, marginTop: 4 })}>Compared with <Text style={{ fontWeight: 700, color: C.brineOnFrame }}>{cmp.label}</Text></Text>}
        </View>
        <View style={{ position: "absolute", left: g.L, right: g.R + 4, top: 460 - lift, borderTopWidth: 0.6, borderTopColor: "#3a5866", paddingTop: 7, flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={body(8.4, { color: "#9fb3ba" })}>{site.state.name}'s counties, {sel.label} lit{cmp ? `, ${cmp.label} outlined` : ""}</Text>
          <Text style={body(8.4, { color: "#9fb3ba" })}>{m.generated}</Text>
        </View>
        <View style={{ position: "absolute", left: g.L, top: field + 30, width: gw }}>
          <Text style={display(11, { marginBottom: 10 })}>At a glance</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: gap, rowGap: 18 }}>
            {tiles.map((t) => <TileView key={t.label} t={t} w={tw} h={cmp ? 76 : 66} big />)}
          </View>
        </View>
        {solo && (
          <View style={{ position: "absolute", left: g.L, bottom: 26, width: gw, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
            <HowToRead m={m} w={gw - 220} />
            <LiveProfile m={m} qr={58} />
          </View>
        )}
        <ThumbIndex m={m} />
      </Page>
    );
  }
  // Landscape: the navy field is a column at the left with the name, the locator beneath it; the figures fill the right.
  const col = 300;
  const nameSize = words > 24 ? 36 : words > 16 ? 46 : 58;
  const x0 = col + 36, gw = g.W - g.R - x0, gap = 18, tw = (gw - 2 * gap) / 3;
  return (
    <Page size={[g.W, g.H]} style={{ backgroundColor: C.white }}>
      <View style={{ position: "absolute", left: 0, top: 0, width: col, height: g.H, backgroundColor: C.frame }} />
      <View style={{ position: "absolute", left: 32, top: 34 }}>
        <Text style={body(9.6, { color: C.white, fontWeight: 700 })}>Wasatch Front Regional Council</Text>
        <Text style={body(9, { color: "#9fb3ba", marginTop: 2 })}>Community profiles</Text>
      </View>
      <View style={{ position: "absolute", left: 32, top: 104, width: col - 56 }}>
        <Text style={body(10.5, { color: AMBER, fontWeight: 700, marginBottom: 5 })}>Community profile</Text>
        <Text style={body(nameSize, { color: C.white, fontWeight: 900, lineHeight: 0.92, letterSpacing: -1.8 })}>{sel.label}</Text>
        <Text style={body(10, { color: C.salt2, lineHeight: 1.45, marginTop: 12 })}>{kindOf(sel.type)}{"\n"}{m.ctx.v - 4}–{m.ctx.v} American Community Survey and other sources</Text>
        {cmp && <Text style={body(10, { color: C.white, marginTop: 4 })}>Compared with <Text style={{ fontWeight: 700, color: C.brineOnFrame }}>{cmp.label}</Text></Text>}
      </View>
      <View style={{ position: "absolute", left: 60, bottom: 46 }}><Locator loc={m.locator} w={180} h={240} /></View>
      <Text style={body(8, { color: "#9fb3ba", position: "absolute", left: 32, bottom: 22 })}>{m.generated}</Text>
      <View style={{ position: "absolute", left: x0, top: 52, width: gw }}>
        <Text style={display(11, { marginBottom: 10 })}>At a glance</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: gap, rowGap: 20 }}>
          {tiles.map((t) => <TileView key={t.label} t={t} w={tw} h={cmp ? 76 : 66} big />)}
        </View>
      </View>
      {solo ? (
        <View style={{ position: "absolute", left: x0, bottom: 30, width: gw, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <HowToRead m={m} w={gw - 220} />
          <LiveProfile m={m} qr={58} />
        </View>
      ) : (
        <View style={{ position: "absolute", left: x0, bottom: 34, width: gw }}>
          <Text style={display(11, { marginBottom: 8 })}>In this report</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: gap, rowGap: 6, borderTopWidth: 0.6, borderTopColor: C.border, paddingTop: 8 }}>
            {sectionList(m).map((sec, i) => (
              <View key={sec} style={{ width: tw, flexDirection: "row", alignItems: "center", gap: 7 }}>
                <View style={{ width: 15, height: 15, borderRadius: 2, backgroundColor: sectionColor(sec), alignItems: "center", justifyContent: "center" }}><Text style={body(7.4, { color: C.white, fontWeight: 800 })}>{i + 1}</Text></View>
                <Text style={body(8.6, { color: C.frame, fontWeight: 700 })}>{sec}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
      <ThumbIndex m={m} />
    </Page>
  );
}

// ---- contents -----------------------------------------------------------------------------------------------------

/** The pages chosen, grouped under their numbered sections, with the page each starts on. */
function contents(m: ReportModel): { num: number; section: string; items: { label: string; page: number }[] }[] {
  const list = sectionList(m), offset = hasContents(m) ? 3 : 2;
  const out: { num: number; section: string; items: { label: string; page: number }[] }[] = [];
  m.pages.forEach((p, i) => {
    const id = p.type === "table" ? "indicators" : p.id.startsWith("maps-") ? "maps" : p.id;
    const prev = m.pages[i - 1];
    const prevId = !prev ? "" : prev.type === "table" ? "indicators" : prev.id.startsWith("maps-") ? "maps" : prev.id;
    if (id === prevId) return;
    let grp = out.at(-1);
    if (!grp || grp.section !== p.section) { grp = { num: list.indexOf(p.section) + 1, section: p.section, items: [] }; out.push(grp); }
    grp.items.push({ label: id === "indicators" ? "American Community Survey indicators" : SECTIONS.find((s) => s.id === id)?.label ?? p.title, page: i + offset });
  });
  return out;
}

/** The page after the cover in a report of more than one section: the contents by numbered section, beside the sources the report
 *  is built from (each with its publisher and a link to the original), how to read the numbers and the QR code to the live profile. */
function ContentsPage({ m }: { m: ReportModel }): ReactElement {
  const g = GEO[m.orientation];
  const bw = g.W - g.L - g.R, gap = 30;
  const colW = (bw - gap) / 2;
  const portrait = m.orientation === "portrait";
  const groups = contents(m);
  const years: Record<string, string> = { acs: `${m.ctx.v - 4}–${m.ctx.v}`, lodes: String(m.ctx.lodes), qcew: String(m.ctx.qcew) };
  const tight = groups.reduce((n, grp) => n + grp.items.length, 0) > 14 || !portrait;
  return (
    <Page size={[g.W, g.H]} style={{ backgroundColor: C.white }}>
      <Furniture m={m} section="Contents" />
      <View style={{ position: "absolute", left: g.L, top: g.sec + 10, width: bw, flexDirection: "row", gap }}>
        <View style={{ width: colW }}>
          <Text style={display(23, { letterSpacing: -0.4, marginBottom: 12 })}>Contents</Text>
          {groups.map((grp) => (
            <View key={grp.section} wrap={false} style={{ flexDirection: "row", gap: 9, borderTopWidth: 0.6, borderTopColor: C.border, paddingVertical: tight ? 4 : 6 }}>
              <View style={{ width: 18, height: 18, borderRadius: 2.5, backgroundColor: sectionColor(grp.section), alignItems: "center", justifyContent: "center" }}>
                <Text style={body(8.4, { color: C.white, fontWeight: 800 })}>{grp.num}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={body(9, { fontWeight: 800, color: C.frame, marginBottom: 1.5 })}>{grp.section}</Text>
                {grp.items.map((it) => (
                  <View key={it.label} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 1 }}>
                    <Text style={body(8.2, { flex: 1 })}>{it.label}</Text>
                    <Text style={body(8.2, { color: C.muted, fontWeight: 600 })}>{it.page}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
        <View style={{ width: colW }}>
          <Text style={display(23, { letterSpacing: -0.4, marginBottom: 10 })}>About the data</Text>
          <Text style={body(7.6, { lineHeight: 1.45, color: C.ink, marginBottom: 6 })}>Each figure names its source beneath it. Estimates and projections come from the Kem C. Gardner Policy Institute where it publishes them, then the Census Bureau, then the Wasatch Front Regional Council. Housing units and the Wasatch Choice measures come from WFRC first.</Text>
          {m.sources.map((d) => {
            const link = d.links?.[0];
            return (
              <View key={d.id} wrap={false} style={{ borderTopWidth: 0.5, borderTopColor: C.border, paddingVertical: tight ? 2.6 : 3.6 }}>
                <Text style={body(7.4, { fontWeight: 700, color: C.ink, lineHeight: 1.3 })}>{d.title}{years[d.id] ? `, ${years[d.id]}` : ""}</Text>
                <Text style={body(6.8, { color: C.muted, lineHeight: 1.3 })}>{d.publisher}{link ? "   " : ""}{link ? <Link src={link.url} style={{ color: C.sel, textDecoration: "none" }}>{link.label}</Link> : null}</Text>
              </View>
            );
          })}
          <View style={{ borderTopWidth: 1.2, borderTopColor: C.frame, marginTop: 8, paddingTop: 8, flexDirection: portrait ? "column" : "row", gap: 12 }}>
            <HowToRead m={m} w={portrait ? colW : colW - 200} />
            <LiveProfile m={m} qr={portrait ? 58 : 54} />
          </View>
        </View>
      </View>
      <ThumbIndex m={m} />
    </Page>
  );
}

// ---- indicator table ----------------------------------------------------------------------------------------------

/** The section an appendix group belongs to, for its colour. */
const GROUP_SECTION: Record<string, string> = {
  Population: "People", "Households and housing": "Housing", "Income and education": "Income and poverty", Commuting: "Commute", Jobs: "Jobs and economy",
};

function TableView({ p, m, num }: { p: TablePage; m: ReportModel; num: number }): ReactElement {
  const g = GEO[m.orientation];
  const cmp = m.ctx.cmp;
  const cell = (w: number, align: "left" | "right" = "right") => ({ width: w, textAlign: align as "left" | "right", paddingHorizontal: 5 });
  const rowH = m.orientation === "portrait" ? 13.6 : 12.4;
  let stripe = 0; // alternate rows are shaded within each group
  return (
    <Page size={[g.W, g.H]} style={{ backgroundColor: C.white }} bookmark={p.part === 1 ? p.section : undefined}>
      <Furniture m={m} section={p.section} />
      <SectionHeading m={m} section={p.section} num={num} title={`American Community Survey indicators${p.parts > 1 ? `, ${p.part} of ${p.parts}` : ""}`} />
      <View style={{ position: "absolute", left: g.L, top: g.kf + 2, width: g.W - g.L - g.R }}>
        <View style={{ flexDirection: "row", borderBottomWidth: 1.1, borderBottomColor: C.frame, paddingBottom: 3, height: 15, alignItems: "flex-end" }}>
          <Text style={body(7, { color: C.muted, fontWeight: 700, flexGrow: 1, paddingLeft: 5 })}>Indicator</Text>
          <Text style={{ ...body(7, { color: C.muted, fontWeight: 700 }), ...cell(cmp ? 84 : 110) }}>{m.ctx.sel.label.slice(0, 22)}</Text>
          <Text style={{ ...body(7, { color: C.muted, fontWeight: 700 }), ...cell(72) }}>Margin of error</Text>
          <Text style={{ ...body(7, { color: C.muted, fontWeight: 700 }), ...cell(42) }}>Method</Text>
          {cmp && <Text style={{ ...body(7, { color: C.cmp, fontWeight: 700 }), ...cell(84) }}>{cmp.label.slice(0, 22)}</Text>}
        </View>
        {p.rows.map((r, i) => {
          if (!("label" in r)) {
            stripe = 0;
            const color = sectionColor(GROUP_SECTION[r.group] ?? "Appendix");
            return (
              <View key={`g${i}`} wrap={false} style={{ height: rowH + 4, justifyContent: "flex-end", paddingHorizontal: 5, paddingBottom: 2, borderBottomWidth: 0.8, borderBottomColor: color }}>
                <Text style={body(7.8, { color, fontWeight: 800 })}>{r.group}</Text>
              </View>
            );
          }
          const shade = stripe++ % 2 === 1;
          return (
            <View key={r.label} wrap={false} style={{ height: rowH, flexDirection: "row", alignItems: "center", backgroundColor: shade ? C.panel : C.white }}>
              <Text style={body(8, { flexGrow: 1, paddingLeft: 5 })}>{r.label.length > 62 ? `${r.label.slice(0, 61)}…` : r.label}</Text>
              <Text style={{ ...body(8, { fontWeight: 700 }), ...cell(cmp ? 84 : 110) }}>{r.value}</Text>
              <Text style={{ ...body(8, { color: C.muted }), ...cell(72) }}>{r.moe}</Text>
              <View style={{ ...cell(42), alignItems: "flex-end" }}><MethodChip method={r.method} /></View>
              {cmp && <Text style={{ ...body(8, { color: C.cmp, fontWeight: 700 }), ...cell(84) }}>{r.compare}</Text>}
            </View>
          );
        })}
        <Text style={body(7, { color: C.muted, marginTop: 7, lineHeight: 1.45 })}>{`Every value here is from the ${m.ctx.acs}. Some key figures in this report use other sources (population from the annual estimates, housing units from WFRC's inventory), so they can differ from the survey values here. P: published by the Census Bureau for this area. A: an exact aggregate of whole blocks or block groups. E: a WFRC estimate. Margins of error are 90 percent.`}</Text>
      </View>
      <ThumbIndex m={m} active={p.section} />
    </Page>
  );
}

// ---- QR -----------------------------------------------------------------------------------------------------------

export function Qr({ url, size }: { url: string; size: number }): ReactElement {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount(), quiet = 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${n + 2 * quiet} ${n + 2 * quiet}`}>
      <Rect x={0} y={0} width={n + 2 * quiet} height={n + 2 * quiet} fill="#ffffff" />
      <Path d={d} fill={C.ink} />
    </Svg>
  );
}

// ---- document -----------------------------------------------------------------------------------------------------

export function ReportDocument({ m }: { m: ReportModel }): ReactElement<DocumentProps> {
  const { sel, cmp } = m.ctx;
  const list = sectionList(m);
  // Figures are numbered within their section ("3.1", "3.2"...), running on across the section's pages.
  const firsts: number[] = [];
  m.pages.forEach((p, i) => {
    const prev = i && m.pages[i - 1].section === p.section ? m.pages[i - 1] : null;
    firsts.push(prev ? firsts[i - 1] + (prev.type === "grid" ? prev.panels.length : 0) : 1);
  });
  return (
    <Document title={`${sel.label}${cmp ? ` and ${cmp.label}` : ""}: community profile`} author="Wasatch Front Regional Council" subject="Community profile" creator="WFRC Community Profiles" language="en-US">
      <Cover m={m} />
      {hasContents(m) && <ContentsPage m={m} />}
      {m.pages.map((p, i) =>
        p.type === "grid" ? <GridPageView key={p.id} p={p} m={m} index={i} num={list.indexOf(p.section) + 1} first={firsts[i]} /> :
        <TableView key={p.id} p={p} m={m} num={list.indexOf(p.section) + 1} />,
      )}
    </Document>
  );
}
