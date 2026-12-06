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
  // Combinations of the raised tile and the halftone. Neighbour rings in screen space, for point-in-polygon tests.
  const nbr = feats.filter((f) => f.properties.id !== id && !String(f.properties.id).startsWith("other")).map((f) => ringsOf(f.geometry)).filter((rs) => rs.length && inView(rs));
  const nbrXY = nbr.map((rs) => rs.map((r) => r.map((p) => [X(p[0]), Y(p[1])])));
  const pip = (rings, x, y) => { let inside = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } return inside; };
  const which = (x, y) => nbrXY.findIndex((rs) => pip(rs, x, y));
  const grid = (gap, fn) => { const out = []; for (let y = gap / 2, row = 0; y < H; y += gap * 0.866, row++) for (let x = (row % 2 ? gap / 2 : 0) + gap / 4; x < W; x += gap) { const v = fn(x, y); if (v) out.push({ cx: f1(x), cy: f1(y), r: v.r.toFixed(2), o: (v.o ?? 0.5).toFixed(2) }); } return out; };
  // Distance to the nearest neighbour border, so dots can leave a channel along every boundary.
  const nseg = [];
  for (const rs of nbrXY) for (const r of rs) { let last = r[0]; for (let i = 1; i < r.length; i++) { const q = r[i]; if (i < r.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 2) continue; if (Math.min(last[0], q[0]) < W + 10 && Math.max(last[0], q[0]) > -10 && Math.min(last[1], q[1]) < H + 10 && Math.max(last[1], q[1]) > -10) nseg.push([...last, ...q]); last = q; } }
  const edge = (x, y) => { let best = Infinity; for (const [x1, y1, x2, y2] of nseg) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0; const d = (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
  // Each neighbour's distance (its centre) from the selected boundary, for lighting.
  const centre = (rs) => { const q = rs.flat(); return [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length]; };
  const nd = nbrXY.map((rs) => { const [x, y] = centre(rs); return dist(x, y); });
  // E: faint tiles, a halftone glow over everything outside the selected area.
  const E = { paths: others.map((d) => ({ d, s: "#10313f", so: "1", sw: "1.4", f: "rgba(255,255,255,0.06)" })),
    dots: grid(7, (x, y) => { const d = dist(x, y); if (d === 0 || edge(x, y) < 3.6) return null; const r = 0.55 + 1.7 * Math.max(0, 1 - d / 110); return { r, o: 0.22 + 0.4 * Math.max(0, 1 - d / 110) }; }) };
  // F: neighbours drawn as dots only, nearer ones brighter and larger; gaps between areas stay empty.
  const F = { paths: [], dots: grid(6.5, (x, y) => { const d = dist(x, y); if (d === 0) return null; const k = which(x, y); if (k < 0 || edge(x, y) < 3.6) return null; const t = Math.max(0, 1 - d / 150); return { r: 0.7 + 1.3 * t, o: 0.18 + 0.5 * t }; }) };
  // G: tiles lit by nearness to the selected area; dots only in land outside every area.
  const G = { paths: others.map((d, i) => ({ d, s: "#10313f", so: "1", sw: "1.4", f: `rgba(255,255,255,${(0.03 + 0.1 * Math.max(0, 1 - nd[i] / 160)).toFixed(3)})` })),
    dots: grid(7, (x, y) => { const d = dist(x, y); if (d === 0 || which(x, y) >= 0) return null; return { r: 0.6 + 1.2 * Math.max(0, 1 - d / 120), o: 0.35 }; }) };
  return { shape, A, B, C, D, E, F, G };
}

const data = AREAS.map(([t, id, name]) => ({ name, ...build(t, id) }));
const json = JSON.stringify(data);
const html = readFileSync("prototype/plate/template.html", "utf8").replace("__DATA__", json);
writeFileSync("prototype/plate/project/Main.dc.html", html);
writeFileSync(process.env.PLATE_JSON || "prototype/plate/data.json", json);
console.log("wrote", Math.round(html.length / 1024), "KB");
