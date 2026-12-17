// Where an area's name goes: one point per area, so a name is drawn once however many pieces (islands, tile edges) the outline has.
// The point is the pole of inaccessibility of the area's largest piece: the spot farthest from every edge, which stays inside a
// crescent or a bent area where the centroid would fall outside it. Pure, so it is unit tested.
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

type Ring = number[][];

/** Twice the signed shoelace area of a ring (the sign is the winding). */
const shoelace = (r: Ring) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0);

/** Distance from (x, y) to a polygon's edges: positive inside the polygon, negative outside. */
function signedDistance(x: number, y: number, rings: Ring[]): number {
  let inside = false, min = Infinity;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      let px = ax, py = ay, dx = bx - px, dy = by - py;
      if (dx || dy) {
        const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
        px += dx * t; py += dy * t;
      }
      min = Math.min(min, (x - px) ** 2 + (y - py) ** 2);
    }
  }
  return (inside ? 1 : -1) * Math.sqrt(min);
}

/** Polylabel: the point of a polygon (outer ring first, then holes) farthest from its edges, to within `precision`. */
function poleOf(rings: Ring[], precision: number): [number, number] {
  const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const size = Math.min(maxX - minX, maxY - minY);
  if (size === 0) return [minX, minY];
  type Cell = { x: number; y: number; h: number; d: number; max: number };
  const cell = (x: number, y: number, h: number): Cell => { const d = signedDistance(x, y, rings); return { x, y, h, d, max: d + h * Math.SQRT2 }; };
  let h = size / 2;
  const queue: Cell[] = [];
  for (let x = minX; x < maxX; x += size) for (let y = minY; y < maxY; y += size) queue.push(cell(x + h, y + h, h));
  let best = cell((minX + maxX) / 2, (minY + maxY) / 2, 0);
  for (const c of queue) if (c.d > best.d) best = c;
  while (queue.length) {
    queue.sort((a, b) => a.max - b.max);
    const c = queue.pop()!;
    if (c.d > best.d) best = c;
    if (c.max - best.d <= precision) continue;
    h = c.h / 2;
    queue.push(cell(c.x - h, c.y - h, h), cell(c.x + h, c.y - h, h), cell(c.x - h, c.y + h, h), cell(c.x + h, c.y + h, h));
  }
  return [best.x, best.y];
}

/** The label point of a polygon or multipolygon, in [lon, lat], and the size of the piece it sits in (for ranking labels). */
export function labelPoint(g: Polygon | MultiPolygon | null | undefined): { at: [number, number]; size: number } | null {
  if (!g || (g.type !== "Polygon" && g.type !== "MultiPolygon")) return null;
  const pieces: Ring[][] = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  let main: Ring[] | null = null, big = -1;
  for (const rings of pieces) {
    if (!rings.length || rings[0].length < 4) continue;
    const a = Math.abs(shoelace(rings[0]));
    if (a > big) { big = a; main = rings; }
  }
  if (!main) return null;
  // Longitude degrees are shorter than latitude degrees, so the search runs on a map squeezed to true proportions.
  const k = Math.cos((main[0][0][1] * Math.PI) / 180);
  const flat = main.map((r) => r.map(([x, y]) => [x * k, y]));
  const xs = flat[0].map((q) => q[0]), ys = flat[0].map((q) => q[1]);
  // A name needs the spot only to within a fraction of the area's width, so the search stops there.
  const [x, y] = poleOf(flat, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.005);
  return { at: [x / k, y], size: big };
}

/** One point per area, carrying its name and a sort key that puts larger areas first, for MapLibre's label collision. */
export function labelPoints(fc: FeatureCollection): FeatureCollection {
  const features: Feature[] = [];
  for (const f of fc.features) {
    const name = f.properties?.name;
    const p = name ? labelPoint(f.geometry as Polygon | MultiPolygon) : null;
    if (p) features.push({ type: "Feature", geometry: { type: "Point", coordinates: p.at }, properties: { id: f.properties?.id, name, rank: -p.size } });
  }
  return { type: "FeatureCollection", features };
}
