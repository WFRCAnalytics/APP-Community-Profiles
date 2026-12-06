// Lays the report out as a PDF with react-pdf, in the app's look: the basin frame as a band at the head of every page and as the
// cover, Overpass throughout, figures without boxes, and panels divided by rules. Every page is positioned in points from the
// geometry below, so the same data can be set in portrait or landscape; the grid is 2 columns by 3 rows in portrait and 3 by 2 in
// landscape (the dashboard's own three-column layout).
import { Document, Image, Link, Page, Path, Rect, Svg, Text, View, type DocumentProps } from "@react-pdf/renderer";
import qrcode from "qrcode-generator";
import type { ReactElement } from "react";
import logoWhite from "../assets/wfrc-white.png";
import { TYPE_LABEL } from "../lib/indicators";
import { plate } from "../lib/plate";
import type { GridPage, Page as ReportPage, ReportModel, TablePage } from "./build";
import { BarChart, ColumnChart, DivergingChart, DonutChart, TripleChart, LineChart, Pyramid, StackedChart } from "./charts";
import { ChoroplethMap, FlowDiagram, FlowRouteMap } from "./maps";
import { placePanels } from "./layout";
import type { Orientation, Panel, PanelData, Tile } from "./model";
import { SECTIONS } from "./sections";
import { C, F, METHOD_STYLE } from "./theme";

const SIZE: Record<Orientation, { W: number; H: number }> = { portrait: { W: 612, H: 792 }, landscape: { W: 792, H: 612 } };
const M = 36, BAND = 26, TOP = 42, BOTTOM = 38, GAP = 16, ROW_GAP = 12, TILE_H = 58;

const body = (size: number, extra: object = {}) => ({ fontFamily: F.body, fontSize: size, color: C.ink, ...extra });
const display = (size: number, extra: object = {}) => ({ fontFamily: F.display, fontSize: size, color: C.frame, fontWeight: 800 as const, ...extra });
/** The kind of area in plain words ("City or town"), without the region's name repeated. */
export const kindOf = (type: string) => (TYPE_LABEL[type] ?? type).replace(/^WFRC region \((.*)\)$/, "$1");

// ---- running furniture --------------------------------------------------------------------------------------------

function Furniture({ m, section }: { m: ReportModel; section: string }): ReactElement {
  const { W } = SIZE[m.orientation];
  const { cmp, sel } = m.ctx;
  return (
    <>
      <View style={{ position: "absolute", left: 0, top: 0, width: W, height: BAND, backgroundColor: C.frame, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: M }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Image src={logoWhite} style={{ width: 22, height: 12.5 }} />
          <Text style={body(7, { color: C.white, fontWeight: 700 })}>{sel.label}{cmp ? ` and ${cmp.label}` : ""}</Text>
          <Text style={body(7, { color: C.salt2 })}>Community profile, {m.ctx.v - 4}–{m.ctx.v}</Text>
        </View>
        <Text style={body(7, { color: C.salt2, fontWeight: 600 })}>{section}</Text>
      </View>
      <View style={{ position: "absolute", left: M, right: M, bottom: 16, flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={body(6.2, { color: C.muted })}>Wasatch Front Regional Council, {m.generated}</Text>
        <Text style={body(6.2, { color: C.muted, fontWeight: 600 })} render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
      </View>
    </>
  );
}

/** Which colour stands for which area: a filled dot for the selected area and a ring for the compared one, as in the app. */
function AreaKey({ m }: { m: ReportModel }): ReactElement | null {
  const { sel, cmp } = m.ctx;
  if (!cmp) return null;
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ width: 6.5, height: 6.5, borderRadius: 3.25, backgroundColor: C.sel }} /><Text style={body(7, { color: C.sel, fontWeight: 700 })}>{sel.label}</Text></View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ width: 6.5, height: 6.5, borderRadius: 3.25, borderWidth: 1.4, borderColor: C.cmp }} /><Text style={body(7, { color: C.cmp, fontWeight: 700 })}>{cmp.label}</Text></View>
    </View>
  );
}

function Heading({ m, title, w }: { m: ReportModel; title: string; w: number }): ReactElement {
  return (
    <View style={{ position: "absolute", left: M, top: TOP, width: w, height: 30, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
      <Text style={display(20, { lineHeight: 1.05, letterSpacing: -0.3, flexShrink: 1 })}>{title}</Text>
      <View style={{ paddingBottom: 4 }}><AreaKey m={m} /></View>
    </View>
  );
}

// ---- figures ------------------------------------------------------------------------------------------------------

function MethodChip({ method }: { method: Tile["method"] }): ReactElement | null {
  if (!method) return null;
  const s = METHOD_STYLE[method];
  return <View style={{ backgroundColor: s.bg, borderRadius: 2, paddingHorizontal: 2.4, height: 8, justifyContent: "center" }}><Text style={body(5.2, { fontWeight: 700, color: s.ink, lineHeight: 1 })}>{s.letter}</Text></View>;
}

/** One key figure, as on the app's plate: its label (with how it was made in the corner), the value and its margin, the change since
 * the last non-overlapping 5-year estimate, and the compared area's value in brine. No box: a rule above each figure. */
export function TileView({ t, w, h }: { t: Tile; w: number; h: number }): ReactElement {
  const moe = t.meta.startsWith("±") ? t.meta : "";
  const meta = moe ? "" : t.meta;
  const size = Math.max(10, Math.min(16, (w - 8) / (t.value.length * 0.6 + (moe ? moe.length * 0.25 : 0) + 0.6)));
  return (
    <View style={{ width: w, height: h, borderTopWidth: 1.25, borderTopColor: C.frame, paddingTop: 5 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4, height: 15 }}>
        <Text style={body(6.2, { color: C.muted, fontWeight: 600, lineHeight: 1.2, maxLines: 2, textOverflow: "ellipsis", flex: 1 })}>{t.label}</Text>
        <MethodChip method={t.method} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, marginTop: 2 }}>
        <Text style={display(size, { color: C.ink, lineHeight: 1.1, letterSpacing: -0.2 })}>{t.value}</Text>
        {moe ? <Text style={body(5.8, { color: C.muted, paddingBottom: 2 })}>{moe.replace(", use with caution", "")}</Text> : null}
      </View>
      {t.change
        ? <Text style={body(6, { color: C.muted, marginTop: 1, maxLines: 1 })}><Text style={{ fontWeight: 700, color: C.ink }}>{t.change.text}</Text> {t.change.since}</Text>
        : <Text style={body(6, { color: C.muted, marginTop: 1, maxLines: 1 })}>{meta}</Text>}
      {moe.includes("caution") && <Text style={body(5.6, { color: C.amberInk, fontWeight: 600 })}>Use with caution</Text>}
      {t.compare && <View style={{ position: "absolute", left: 0, right: 0, bottom: 2, flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={body(6, { color: C.muted, maxLines: 1, textOverflow: "ellipsis", flex: 1 })}>{t.compare.label}</Text>
        <Text style={body(6.4, { color: C.cmp, fontWeight: 700 })}>{t.compare.value}</Text>
      </View>}
    </View>
  );
}

function Tiles({ tiles, w, top }: { tiles: Tile[]; w: number; top: number }): ReactElement | null {
  if (!tiles.length) return null;
  const gap = 10;
  const tw = (w - gap * (tiles.length - 1)) / tiles.length;
  return (
    <View style={{ position: "absolute", left: M, top, width: w, height: TILE_H, flexDirection: "row", gap }}>
      {tiles.map((t) => <TileView key={t.label} t={t} w={tw} h={TILE_H} />)}
    </View>
  );
}

// ---- panels -------------------------------------------------------------------------------------------------------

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

const noteLines = (note: string | undefined, w: number) => (note ? Math.min(4, Math.ceil((note.length * 5.4 * 0.5) / w)) : 0);

/** A panel: no box, a hairline above, the title, the chart, and the note and source at the foot. */
export function PanelView({ panel, w, h }: { panel: Panel; w: number; h: number }): ReactElement {
  const inner = w;
  const lines = noteLines(panel.note, inner);
  const noteH = lines ? lines * 7.2 + 3 : 0;
  const d = panel.data;
  const extra = d.kind === "map" ? d.summary : d.kind === "flow" || d.kind === "flowsum" ? d.outside : "";
  const chartH = h - 8 - 17 - noteH - (extra ? 9 : 0);
  return (
    <View style={{ width: w, height: h, borderTopWidth: 0.75, borderTopColor: C.border, paddingTop: 7 }}>
      <Text style={display(9.6, { fontWeight: 700, color: C.ink, height: 17 })}>{panel.title.length * 5 > inner ? `${panel.title.slice(0, Math.floor(inner / 5) - 1)}…` : panel.title}</Text>
      {d.kind === "empty" ? (
        <View style={{ height: chartH, alignItems: "center", justifyContent: "center" }}><Text style={body(7, { color: C.muted })}>{d.text}</Text></View>
      ) : (
        <Chart data={d} w={inner} h={chartH} />
      )}
      {extra ? <Text style={body(5.6, { color: C.muted, marginTop: 1 })}>{extra.length * 2.8 > inner * (d.kind === "flow" ? 2 : 1) ? `${extra.slice(0, Math.floor((inner * (d.kind === "flow" ? 2 : 1)) / 2.8) - 1)}…` : extra}</Text> : null}
      {panel.note ? <Text style={body(5.4, { color: C.muted, lineHeight: 1.3, position: "absolute", left: 0, right: 0, bottom: 0 })}>{panel.note}</Text> : null}
    </View>
  );
}

function GridPageView({ p, m, index }: { p: GridPage; m: ReportModel; index: number }): ReactElement {
  const o = m.orientation, { W, H } = SIZE[o];
  const bw = W - 2 * M;
  const cols = o === "portrait" ? 2 : 3, rows = o === "portrait" ? 3 : 2;
  const tilesTop = TOP + 40;
  const gridTop = p.tiles.length ? tilesTop + TILE_H + 14 : tilesTop;
  const gridH = H - BOTTOM - gridTop;
  const cw = (bw - GAP * (cols - 1)) / cols, ch = (gridH - ROW_GAP * (rows - 1)) / rows;
  const dropped: string[] = [];
  const placed = placePanels(p.panels, o, dropped);
  if (dropped.length) console.warn(`report: no room on "${p.title}" for ${dropped.join(", ")}`);
  return (
    <Page size={[W, H]} style={{ backgroundColor: C.white }} bookmark={m.pages[index - 1]?.section !== p.section ? p.section : undefined}>
      <Furniture m={m} section={p.section} />
      <Heading m={m} title={p.title} w={bw} />
      <Tiles tiles={p.tiles} w={bw} top={tilesTop} />
      {placed.map(({ panel, row, col, cs, rs }) => (
        <View key={panel.title} style={{ position: "absolute", left: M + col * (cw + GAP), top: gridTop + row * (ch + ROW_GAP) }}>
          <PanelView panel={panel} w={cw * cs + GAP * (cs - 1)} h={ch * rs + ROW_GAP * (rs - 1)} />
        </View>
      ))}
    </Page>
  );
}

// ---- cover --------------------------------------------------------------------------------------------------------

/** The area plate of the app, for the cover: the area's outline with contour rings around it, its neighbours, the compared area. */
function CoverPlate({ locator, w, h }: { locator: ReportModel["locator"]; w: number; h: number }): ReactElement | null {
  if (!locator.area) return null;
  const pic = plate({ shape: locator.area.geometry, neighbours: locator.neighbours.map((f) => f.geometry), compare: locator.cmp?.geometry ?? null, width: w, height: h, fill: 0.62, step: 10, count: 7 });
  if (!pic) return null;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {pic.others.map((d, i) => <Path key={`o${i}`} d={d} fill="none" stroke={C.white} strokeOpacity={0.14} strokeWidth={0.6} />)}
      {pic.rings.map((r) => <Path key={`r${r.i}-${r.d.length}`} d={r.d} fill="none" stroke={C.white} strokeOpacity={Math.max(0.04, 0.24 - r.i * 0.03)} strokeWidth={r.i % 3 === 2 ? 1 : 0.6} />)}
      {pic.compare && <Path d={pic.compare} fill={C.brineOnFrame} fillOpacity={0.12} stroke={C.brineOnFrame} strokeWidth={1.1} />}
      <Path d={pic.shape} fill={C.white} fillOpacity={0.08} stroke={C.white} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
}

/** The sections chosen, with the page each starts on. */
function contents(m: ReportModel): { label: string; page: number }[] {
  const out: { label: string; page: number }[] = [];
  m.pages.forEach((p, i) => {
    const id = p.type === "table" ? "indicators" : p.id.startsWith("maps-") ? "maps" : p.id;
    const prev = m.pages[i - 1];
    const prevId = !prev ? "" : prev.type === "table" ? "indicators" : prev.id.startsWith("maps-") ? "maps" : prev.id;
    if (id === prevId) return;
    out.push({ label: SECTIONS.find((s) => s.id === id)?.label ?? p.title, page: i + 2 });
  });
  return out;
}

/** In this report, how to read it, and the QR code to the live profile. */
function CoverAbout({ m, w }: { m: ReportModel; w: number }): ReactElement {
  const qr = 92;
  const list = contents(m);
  const textW = w - qr - 22;
  const colW = list.length > 1 ? (textW - 18) / 2 : textW;
  const h = (s: string) => <Text style={display(8.6, { fontWeight: 700, color: C.ink, marginBottom: 4, marginTop: 8 })}>{s}</Text>;
  const t = (s: string) => <Text style={body(6.6, { lineHeight: 1.4, marginBottom: 2, color: C.ink })}>{s}</Text>;
  const way = (k: keyof typeof METHOD_STYLE, label: string, text: string) => (
    <View key={label} style={{ flexDirection: "row", gap: 5, marginBottom: 2.5 }}>
      <View style={{ width: 9, alignItems: "center", paddingTop: 0.5 }}><MethodChip method={k as Tile["method"]} /></View>
      <Text style={body(6.6, { lineHeight: 1.4, flex: 1 })}><Text style={{ fontWeight: 700 }}>{label}. </Text>{text}</Text>
    </View>
  );
  const url = m.ctx.url;
  return (
    <View style={{ width: w, flexDirection: "row", gap: 22 }}>
      {list.length > 1 && (
        <View style={{ width: colW }}>
          {h("In this report")}
          {list.map((c) => (
            <View key={c.label} style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 0.5, borderBottomColor: C.border, paddingVertical: 2.6 }}>
              <Text style={body(6.8, { flex: 1 })}>{c.label}</Text>
              <Text style={body(6.8, { color: C.muted, fontWeight: 600 })}>{c.page}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ width: colW }}>
        {h("How to read the numbers")}
        {way("direct", "Published", "The Census Bureau publishes this value for exactly this area.")}
        {way("aggregated", "Aggregate", "An exact sum of whole Census blocks or block groups inside the area.")}
        {way("allocated", "Estimate", "A WFRC estimate from block groups only partly inside the area.")}
        {t("American Community Survey figures carry a 90 percent margin of error, marked use with caution when it is over 30 percent of the estimate. Change is measured from the last 5-year period that does not overlap this one.")}
        {t(`Sources: American Community Survey 5-year estimates, ${m.ctx.v - 4}\u2013${m.ctx.v}; population estimates from the Kem C. Gardner Policy Institute (2020 on) and the Census Bureau; LEHD LODES8, ${m.ctx.lodes}; BLS QCEW, ${m.ctx.qcew}.`)}
      </View>
      <View style={{ width: qr, alignItems: "center", paddingTop: 8 }}>
        <Link src={url}><Qr url={url} size={qr} /></Link>
        <Text style={display(8, { fontWeight: 700, color: C.ink, textAlign: "center", marginTop: 6, lineHeight: 1.2 })}>The live profile</Text>
        <Text style={body(6.2, { color: C.muted, textAlign: "center", marginTop: 2, lineHeight: 1.35 })}>Every chart as a table and CSV, any map, and any area to compare.</Text>
      </View>
    </View>
  );
}

function Cover({ m }: { m: ReportModel }): ReactElement {
  const { W, H } = SIZE[m.orientation];
  const { sel, cmp } = m.ctx;
  const portrait = m.orientation === "portrait";
  const nameSize = sel.label.length > 22 ? (portrait ? 30 : 26) : portrait ? 42 : 34;
  const name = (
    <View>
      <Text style={body(9, { color: C.salt2, fontWeight: 600 })}>Community profile</Text>
      <Text style={display(nameSize, { color: C.white, lineHeight: 1.02, marginTop: 6, letterSpacing: -0.6 })}>{sel.label}</Text>
      <Text style={body(9.5, { color: C.salt2, marginTop: 8, lineHeight: 1.45 })}>{kindOf(sel.type)}{"\n"}{m.ctx.v - 4}–{m.ctx.v} American Community Survey</Text>
      {cmp && <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 9 }}>
        <View style={{ width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5, borderColor: C.brineOnFrame }} />
        <Text style={body(9.5, { color: C.white })}>Compared with <Text style={{ fontWeight: 700 }}>{cmp.label}</Text></Text>
      </View>}
    </View>
  );
  const tiles = m.coverTiles;
  const tcols = 3, gap = 14;
  const area = portrait ? W - 2 * M : W - 300 - 2 * M;
  const tw = (area - gap * (tcols - 1)) / tcols;
  const tileGrid = (
    <View>
      <Text style={display(12, { marginBottom: 8 })}>Key figures</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: gap, rowGap: 12, width: area }}>
        {tiles.map((t) => <TileView key={t.label} t={t} w={tw} h={64} />)}
      </View>
    </View>
  );
  const rowsH = Math.ceil(tiles.length / tcols) * 76 + 26;
  if (portrait) {
    const band = 292;
    return (
      <Page size={[W, H]} style={{ backgroundColor: C.white }}>
        <View style={{ position: "absolute", left: 0, top: 0, width: W, height: band, backgroundColor: C.frame }} />
        <View style={{ position: "absolute", right: 18, top: 28 }}><CoverPlate locator={m.locator} w={300} h={band - 40} /></View>
        <Image src={logoWhite} style={{ position: "absolute", left: M, top: 30, width: 50, height: 28 }} />
        <View style={{ position: "absolute", left: M, top: 108, width: W - 2 * M - 250 }}>{name}</View>
        <View style={{ position: "absolute", left: M, top: band + 26 }}>{tileGrid}</View>
        <View style={{ position: "absolute", left: M, top: band + 26 + rowsH + 6 }}><CoverAbout m={m} w={W - 2 * M} /></View>
        <Text style={body(6.2, { color: C.muted, position: "absolute", left: M, bottom: 16 })}>Wasatch Front Regional Council, {m.generated}</Text>
      </Page>
    );
  }
  return (
    <Page size={[W, H]} style={{ backgroundColor: C.white }}>
      <View style={{ position: "absolute", left: 0, top: 0, width: 300, height: H, backgroundColor: C.frame }} />
      <Image src={logoWhite} style={{ position: "absolute", left: 32, top: 30, width: 50, height: 28 }} />
      <View style={{ position: "absolute", left: 32, top: 110, width: 240 }}>{name}</View>
      <View style={{ position: "absolute", left: 10, bottom: 20 }}><CoverPlate locator={m.locator} w={280} h={250} /></View>
      <View style={{ position: "absolute", left: 300 + M, top: 40 }}>{tileGrid}</View>
      <View style={{ position: "absolute", left: 300 + M, top: 40 + rowsH + 4 }}><CoverAbout m={m} w={area} /></View>
      <Text style={body(6.2, { color: C.muted, position: "absolute", left: 300 + M, bottom: 16 })}>Wasatch Front Regional Council, {m.generated}</Text>
    </Page>
  );
}

// ---- indicator table ----------------------------------------------------------------------------------------------

function TableView({ p, m }: { p: TablePage; m: ReportModel }): ReactElement {
  const { W, H } = SIZE[m.orientation];
  const cmp = m.ctx.cmp;
  const cell = (w: number, align: "left" | "right" = "right") => ({ width: w, textAlign: align as "left" | "right", paddingHorizontal: 4 });
  return (
    <Page size={[W, H]} style={{ backgroundColor: C.white }} bookmark={p.part === 1 ? p.section : undefined}>
      <Furniture m={m} section={p.section} />
      <Heading m={m} title={`Indicators${p.parts > 1 ? `, ${p.part} of ${p.parts}` : ""}`} w={W - 2 * M} />
      <View style={{ position: "absolute", left: M, top: TOP + 40, width: W - 2 * M }}>
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.frame, paddingBottom: 3, height: 15, alignItems: "flex-end" }}>
          <Text style={body(5.8, { color: C.muted, fontWeight: 700, flexGrow: 1 })}>Indicator</Text>
          <Text style={{ ...body(5.8, { color: C.muted, fontWeight: 700 }), ...cell(cmp ? 80 : 110) }}>{m.ctx.sel.label.slice(0, 22)}</Text>
          <Text style={{ ...body(5.8, { color: C.muted, fontWeight: 700 }), ...cell(70) }}>Margin of error</Text>
          <Text style={{ ...body(5.8, { color: C.muted, fontWeight: 700 }), ...cell(40) }}>Method</Text>
          {cmp && <Text style={{ ...body(5.8, { color: C.cmp, fontWeight: 700 }), ...cell(80) }}>{cmp.label.slice(0, 22)}</Text>}
        </View>
        {p.rows.map((r, i) =>
          !("label" in r) ? (
            <View key={`g${i}`} wrap={false} style={{ height: 15, backgroundColor: C.panel, justifyContent: "center", paddingHorizontal: 4 }}>
              <Text style={body(6.4, { color: C.navy, fontWeight: 700 })}>{r.group}</Text>
            </View>
          ) : (
            <View key={r.label} wrap={false} style={{ height: 15, flexDirection: "row", alignItems: "center", borderBottomWidth: 0.5, borderBottomColor: C.border }}>
              <Text style={body(7, { flexGrow: 1, paddingLeft: 4 })}>{r.label.length > 62 ? `${r.label.slice(0, 61)}…` : r.label}</Text>
              <Text style={{ ...body(7, { fontWeight: 600 }), ...cell(cmp ? 80 : 110) }}>{r.value}</Text>
              <Text style={{ ...body(7, { color: C.muted }), ...cell(70) }}>{r.moe}</Text>
              <View style={{ ...cell(40), alignItems: "flex-end" }}><MethodChip method={r.method} /></View>
              {cmp && <Text style={{ ...body(7, { color: C.cmp, fontWeight: 600 }), ...cell(80) }}>{r.compare}</Text>}
            </View>
          ),
        )}
        <Text style={body(6, { color: C.muted, marginTop: 6 })}>P: published by the Census Bureau for this area. A: an exact aggregate of whole blocks or block groups. E: a WFRC estimate. Margins of error are 90 percent.</Text>
      </View>
    </Page>
  );
}

// ---- methods and closing ------------------------------------------------------------------------------------------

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
  return (
    <Document title={`${sel.label}${cmp ? ` and ${cmp.label}` : ""}: community profile`} author="Wasatch Front Regional Council" subject="Community profile" creator="WFRC Community Profiles" language="en-US">
      <Cover m={m} />
      {m.pages.map((p, i) =>
        p.type === "grid" ? <GridPageView key={p.id} p={p} m={m} index={i} /> :
        <TableView key={p.id} p={p} m={m} />,
      )}
    </Document>
  );
}

