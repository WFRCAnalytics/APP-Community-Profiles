// The picture on the area plate: the area's own boundary, contour rings around it (lines of equal distance from the boundary, like an
// elevation map), the neighbouring areas of the same kind, and the compared area. The rings are traced from a distance field with
// d3-contour, so they follow the area's real shape at any size, from a town to the region.
import { contours } from "d3-contour";

type Ring = number[][];
const ringsOf = (g: any): Ring[] => (!g ? [] : g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);

export interface Plate { width: number; height: number; rings: { d: string; i: number }[]; shape: string; others: string[]; compare: string | null }

export function plate({ shape, neighbours = [], compare = null, width = 640, height = 270, fill = 0.66, step = 11, count = 14 }: {
  shape: any; neighbours?: any[]; compare?: any; width?: number; height?: number; fill?: number; step?: number; count?: number;
}): Plate | null {
  const own = ringsOf(shape);
  if (!own.length) return null;
  const pts = own.flat();
  const lon0 = Math.min(...pts.map((p) => p[0])), lon1 = Math.max(...pts.map((p) => p[0]));
  const lat0 = Math.min(...pts.map((p) => p[1])), lat1 = Math.max(...pts.map((p) => p[1]));
  const k = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const s = Math.min(width / ((lon1 - lon0) * k || 1e-9), height / (lat1 - lat0 || 1e-9)) * fill;
  const cx = (lon0 + lon1) / 2, cy = (lat0 + lat1) / 2;
  const X = (lon: number) => width / 2 + (lon - cx) * k * s, Y = (lat: number) => height / 2 - (lat - cy) * s;
  const path = (rs: Ring[]) => rs.map((r) => "M" + r.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("L") + "Z").join("");

  // Distance from every cell of a coarse grid to the boundary (zero inside), then contours of it at equal steps.
  const cell = 4, nx = Math.ceil(width / cell), ny = Math.ceil(height / cell);
  const segs: number[][] = [];
  for (const r of own) {
    const xy = r.map((p) => [X(p[0]), Y(p[1])]);
    // Thin the boundary to about a pixel apart: plenty for rings, and keeps the field fast for detailed outlines.
    let last = xy[0];
    for (let i = 1; i < xy.length; i++) {
      const q = xy[i];
      if (i < xy.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 1.5) continue;
      segs.push([last[0], last[1], q[0], q[1]]);
      last = q;
    }
  }
  const field = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * cell, y = (j + 0.5) * cell;
    let inside = false, best = Infinity;
    for (const [x1, y1, x2, y2] of segs) {
      if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
      const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
      const d = (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2;
      if (d < best) best = d;
    }
    field[j * nx + i] = inside ? 0 : -Math.sqrt(best); // negative, so each contour is the area within a distance of the boundary
  }
  const levels = Array.from({ length: count }, (_, i) => -(i + 1) * step);
  const rings = contours().size([nx, ny]).thresholds(levels)(Array.from(field)).map((c, i) => ({
    i,
    d: c.coordinates.flat().map((r) => "M" + r.map((p) => `${(p[0] * cell).toFixed(1)},${(p[1] * cell).toFixed(1)}`).join("L") + "Z").join(""),
  }));

  // Neighbours: only those that reach into the picture.
  const inView = (rs: Ring[]) => rs.some((r) => r.some((p) => { const x = X(p[0]), y = Y(p[1]); return x > -20 && x < width + 20 && y > -20 && y < height + 20; }));
  const others = neighbours.map(ringsOf).filter((rs) => rs.length && inView(rs)).map(path);
  const cmp = ringsOf(compare);
  return { width, height, rings, shape: path(own), others, compare: cmp.length && inView(cmp) ? path(cmp) : null };
}
