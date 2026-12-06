// Builds the plate-map prototype (prototype/plate/project/Main.dc.html): four treatments of the Overview plate's map, drawn from the
// real boundaries of three areas. Run from the repo root: node prototype/plate/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const { contours } = await import(new URL("../../web/node_modules/d3-contour/dist/d3-contour.min.mjs", import.meta.url).href);

const W = 560, H = 250, FILL = 0.5, CELL = 3;
const load = (t) => JSON.parse(readFileSync(`data/web/${t}.geojson`, "utf8")).features;
const ringsOf = (g) => (!g ? [] : g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);
const AREAS = [["county", "49035", "Salt Lake County"], ["place", "4943660", "Layton"], ["fws", "fws-northern-davis", "Northern Davis Co."]];
const f1 = (n) => n.toFixed(1);

function build(type, id) {
  const feats = load(type), me = feats.find((f) => f.properties.id === id);
  const own = ringsOf(me.geometry), pts = own.flat();
  const lon0 = Math.min(...pts.map((p) => p[0])), lon1 = Math.max(...pts.map((p) => p[0]));
  const lat0 = Math.min(...pts.map((p) => p[1])), lat1 = Math.max(...pts.map((p) => p[1]));
  const k = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const s = Math.min(W / ((lon1 - lon0) * k), H / (lat1 - lat0)) * FILL;
  const cx = (lon0 + lon1) / 2, cy = (lat0 + lat1) / 2;
  const X = (lon) => W / 2 + (lon - cx) * k * s, Y = (lat) => H / 2 - (lat - cy) * s;
  const path = (rs) => rs.map((r) => "M" + r.map((p) => `${f1(X(p[0]))},${f1(Y(p[1]))}`).join("L") + "Z").join("");
  const segs = [];
  for (const r of own) { let last = [X(r[0][0]), Y(r[0][1])]; for (let i = 1; i < r.length; i++) { const q = [X(r[i][0]), Y(r[i][1])]; if (i < r.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 1.5) continue; segs.push([...last, ...q]); last = q; } }
  const dist = (x, y) => { let inside = false, best = Infinity; for (const [x1, y1, x2, y2] of segs) { if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside; const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0; const d = (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2; if (d < best) best = d; } return inside ? 0 : Math.sqrt(best); };
  const nx = Math.ceil(W / CELL), ny = Math.ceil(H / CELL), field = new Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[j * nx + i] = -dist((i + 0.5) * CELL, (j + 0.5) * CELL);
  const ring = (levels) => contours().size([nx, ny]).thresholds(levels.map((d) => -d))(field).map((c) => c.coordinates.flat().map((r) => "M" + r.map((p) => `${f1(p[0] * CELL)},${f1(p[1] * CELL)}`).join("L") + "Z").join(""));
  const inView = (rs) => rs.some((r) => r.some((p) => { const x = X(p[0]), y = Y(p[1]); return x > -40 && x < W + 40 && y > -40 && y < H + 40; }));
  const others = feats.filter((f) => f.properties.id !== id && !String(f.properties.id).startsWith("other")).map((f) => ringsOf(f.geometry)).filter((rs) => rs.length && inView(rs)).map(path);
  const shape = path(own);

  // A: refined rings: seven, spaced wider outward, fading fast.
  const aLv = Array.from({ length: 7 }, (_, i) => 6 * 1.45 ** i);
  const A = { paths: ring(aLv).map((d, i) => ({ d, s: "#ffffff", so: (0.34 * 0.7 ** i).toFixed(3), sw: "0.8", f: "none" })) };
  // B: halftone: dots on a staggered grid shrinking with distance from the boundary.
  const dots = [], g = 8;
  for (let y = g / 2, row = 0; y < H; y += g * 0.866, row++) for (let x = (row % 2 ? g / 2 : 0) + g / 4; x < W; x += g) {
    const d = dist(x, y); if (d === 0) continue; const r = 2.3 * (1 - d / 95); if (r < 0.35) continue;
    dots.push({ cx: f1(x), cy: f1(y), r: r.toFixed(2) });
  }
  const B = { dots, paths: others.map((d) => ({ d, s: "#ffffff", so: "0.10", sw: "0.6", f: "none" })) };
  // C: raised tile: neighbours as faint tiles, no rings.
  const C = { paths: others.map((d) => ({ d, s: "#10313f", so: "1", sw: "1.6", f: "rgba(255,255,255,0.07)" })) };
  // D: echo: three close outlines.
  const D = { paths: ring([5, 11, 19]).map((d, i) => ({ d, s: "#ffffff", so: ["0.36", "0.2", "0.1"][i], sw: "0.9", f: "none" })).concat(others.map((d) => ({ d, s: "#ffffff", so: "0.09", sw: "0.6", f: "none" }))) };
  return { shape, A, B, C, D };
}

const data = AREAS.map(([t, id, name]) => ({ name, ...build(t, id) }));
const json = JSON.stringify(data);
const html = readFileSync("prototype/plate/template.html", "utf8").replace("__DATA__", json);
writeFileSync("prototype/plate/project/Main.dc.html", html);
console.log("wrote", Math.round(html.length / 1024), "KB");
