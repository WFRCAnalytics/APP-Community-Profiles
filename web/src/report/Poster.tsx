// Lays out the poster: one page of 24 by 36 inches, in the document's identity. A navy band carries the area's name set large, the
// state's counties with the area lit (as on the document's cover) and the QR code to the live profile; two ruled rows of key figures
// follow; then the panels, each topped by a rule in its topic's color and named by its topic (the document's section colors). The
// page is designed on a canvas half the sheet's size (CANVAS in posterBuild.ts) and scaled up by ZOOM, so every figure, chart and
// map written for the document is reused and comes out at poster size.
import { Document, Link, Page, Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { Locator, PanelView, Qr, TileView, kindOf } from "./Doc";
import { CANVAS, GRID, SHEET, ZOOM, type PosterModel } from "./posterBuild";
import { AMBER, C, F, sectionColor } from "./theme";
import { profileBasis } from "../lib/sources";

const M = 24, GAP = 12, ROW_GAP = 12, FOOT = 26;
const body = (size: number, extra: object = {}) => ({ fontFamily: F.body, fontSize: size, color: C.ink, ...extra });

function Poster({ m }: { m: PosterModel }): ReactElement {
  const o = m.orientation;
  const { W, H } = CANVAS[o];
  const { cols, rows } = GRID[o];
  const { sel, cmp } = m.ctx;
  const bw = W - 2 * M;
  const head = o === "portrait" ? 170 : 150;
  const url = m.ctx.url;
  const portrait = o === "portrait";
  // The name: as large as fits beside the locator and the QR code, on one or two lines.
  const qr = 74, locW = portrait ? 110 : 150, locH = head - 34;
  const nameW = bw - locW - qr - 190;
  const nameSize = Math.max(30, Math.min(62, (nameW * 1.6) / Math.max(8, sel.label.length)));
  // Key figures: two ruled rows of six, divided by hairlines.
  const perRow = 6;
  const rowH = cmp ? 68 : 52;
  const tileRows = Math.ceil(m.tiles.length / perRow);
  const tilesTop = head + 18;
  const tw = bw / perRow, pad = 10;
  const gridTop = tilesTop + tileRows * rowH + (tileRows - 1) * 14 + 22;
  const gridH = H - FOOT - 12 - gridTop;
  const cw = (bw - GAP * (cols - 1)) / cols, ch = (gridH - ROW_GAP * (rows - 1)) / rows;
  return (
    <View style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${ZOOM})`, transformOrigin: "top left" }}>
      <View style={{ position: "absolute", left: 0, top: 0, width: W, height: head, backgroundColor: C.frame }} />
      <View style={{ position: "absolute", left: M, top: 20, width: nameW + 40 }}>
        <Text style={body(8.6, { color: C.white, fontWeight: 700 })}>Wasatch Front Regional Council</Text>
        <Text style={body(10, { color: AMBER, fontWeight: 700, marginTop: portrait ? 22 : 14 })}>Community profile</Text>
        <Text style={body(nameSize, { color: C.white, fontWeight: 900, lineHeight: 0.95, letterSpacing: -1.6, marginTop: 3 })}>{sel.label}</Text>
        <Text style={body(9, { color: C.salt2, marginTop: 6 })}>{kindOf(sel.type)} · {profileBasis(m.ctx.v)}{cmp ? "" : "."}</Text>
        {cmp && <Text style={body(9, { color: C.white, marginTop: 2 })}>Compared with <Text style={{ fontWeight: 700, color: C.brineOnFrame }}>{cmp.label}</Text>: {sel.label} in blue, {cmp.label} in red.</Text>}
      </View>
      <View style={{ position: "absolute", left: M + nameW + 60, top: 17 }}><Locator loc={m.locator} w={locW} h={locH} /></View>
      <View style={{ position: "absolute", right: M, top: 20, width: qr + 110, flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <View style={{ width: 100, paddingTop: 4 }}>
          <Text style={body(9, { color: C.white, fontWeight: 800, textAlign: "right" })}>The live profile</Text>
          <Text style={body(7, { color: C.salt2, textAlign: "right", lineHeight: 1.35, marginTop: 2 })}>Every indicator, any map, trends and comparisons.</Text>
        </View>
        <Link src={url}><Qr url={url} size={qr} /></Link>
      </View>

      {Array.from({ length: tileRows }, (_, r) => (
        <View key={r} style={{ position: "absolute", left: M, top: tilesTop + r * (rowH + 14), width: bw, height: rowH, flexDirection: "row" }}>
          {m.tiles.slice(r * perRow, r * perRow + perRow).map((t, i) => (
            <View key={t.label} style={{ width: tw, paddingLeft: i ? pad : 0, paddingRight: pad, borderLeftWidth: i ? 0.6 : 0, borderLeftColor: C.border }}>
              <TileView t={t} w={tw - pad - (i ? pad : 0)} h={rowH} rule={false} />
            </View>
          ))}
        </View>
      ))}

      {m.cells.map(({ panel, col, row, cs, rs, topic }) => (
        <View key={`${col}-${row}`} style={{ position: "absolute", left: M + col * (cw + GAP), top: gridTop + row * (ch + ROW_GAP) }}>
          <PanelView panel={panel} w={cw * cs + GAP * (cs - 1)} h={ch * rs + ROW_GAP * (rs - 1)} color={sectionColor(topic)} kicker={topic} />
        </View>
      ))}

      <View style={{ position: "absolute", left: M, right: M, top: H - FOOT, height: FOOT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 0.8, borderTopColor: C.frame }}>
        <Link src={url} style={body(7.4, { color: C.sel, fontWeight: 600 })}>{url}</Link>
        <Text style={body(7.4, { color: C.muted })}>Wasatch Front Regional Council, {m.generated}</Text>
      </View>
    </View>
  );
}

export function PosterDocument({ m }: { m: PosterModel }): ReactElement<DocumentProps> {
  const { sel, cmp } = m.ctx;
  const { W, H } = SHEET[m.orientation];
  return (
    <Document title={`${sel.label}${cmp ? ` and ${cmp.label}` : ""}: community profile poster`} author="Wasatch Front Regional Council" subject="Community profile poster" creator="WFRC Community Profiles" language="en-US">
      <Page size={[W, H]} style={{ backgroundColor: C.white }}><Poster m={m} /></Page>
    </Document>
  );
}
