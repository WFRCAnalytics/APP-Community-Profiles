// The picture on the area plate: the area's own boundary, the neighbouring areas of the same kind, and the compared area, fitted to
// the plate. Contour rings around the boundary (lines of equal distance, traced from a distance field with d3-contour) are still
// available with `count`, but the plate now draws none: it shows the area as a raised tile among its neighbours.
import { contours } from "d3-contour";
import { geojson } from "./data";

type Ring = number[][];
const ringsOf = (g: any): Ring[] => (!g ? [] : g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);

// `near`, one per neighbour in `others`: 1 for a neighbour touching the area, falling to 0 for one far from it (about one area-size
// away), so the context thins out around the area's own shape instead of at the picture's edge.
// `size`: the area's larger side on screen, for scaling effects around it (the plate's halo).
export interface Plate { width: number; height: number; rings: { d: string; i: number }[]; shape: string; others: string[]; near: number[]; compare: string | null; size: number }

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

  // Distance from every cell of a coarse grid to the boundary (zero inside), then contours of it at equal steps. Skipped with no rings.
  // How near each neighbour comes to the area: its closest point to the area's box on screen, against the area's size.
  const bx0 = X(lon0), bx1 = X(lon1), by0 = Y(lat1), by1 = Y(lat0), size = Math.max(bx1 - bx0, by1 - by0);
  const nearness = (rs: Ring[]) => {
    let best = Infinity;
    for (const r of rs) for (const p of r) { const x = X(p[0]), y = Y(p[1]); const dx = Math.max(bx0 - x, 0, x - bx1), dy = Math.max(by0 - y, 0, y - by1); best = Math.min(best, Math.hypot(dx, dy)); }
    return Math.max(0, 1 - best / (size * 0.9));
  };
  // In view when its bounding box overlaps the picture: a large, simple shape (a rural county) can cover the picture with every corner
  // outside it, so testing its points alone would drop it.
  const visible = (rs: Ring[]) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const r of rs) for (const p of r) { const x = X(p[0]), y = Y(p[1]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 > -20 && x0 < width + 20 && y1 > -20 && y0 < height + 20;
  };
  const kept = neighbours.map(ringsOf).filter((rs) => rs.length && visible(rs));
  const nbrPaths = kept.map(path), near = kept.map(nearness);
  if (count <= 0) {
    const cmp0 = ringsOf(compare);
    return { width, height, rings: [], shape: path(own), others: nbrPaths, near, compare: cmp0.length && visible(cmp0) ? path(cmp0) : null, size };
  }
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
  const cmp = ringsOf(compare);
  return { width, height, rings, shape: path(own), others: nbrPaths, near, compare: cmp.length && visible(cmp) ? path(cmp) : null, size };
}

// An area's feature in a type's GeoJSON (data/web/<type>.geojson), or null.
export const feature = (fc: any, id: string) => fc?.features.find((f: any) => f.properties.id === id) ?? null;

// The Overview plate's picture of an area, as the header (ContextBar) and the loading screen draw it. Areas of one or two polygons
// (the region, the MPO, the RPOs) sit among the counties, as on the map; others among the areas of their kind, except the catch-all
// "rest of" areas and anything too fine to read (block groups, tracts).
export async function areaPlate(sel: { id: string; type: string }, cmp: { id: string; type: string } | null = null): Promise<Plate | null> {
  const wide = ["aog", "mpo", "rpo"].includes(sel.type);
  const [shapes, others, counties] = await Promise.all([geojson(sel.type), cmp && cmp.type !== "state" ? geojson(cmp.type) : null, wide ? geojson("county") : null]);
  const shape = feature(shapes, sel.id);
  if (!shape) return null;
  const neighbours = wide ? counties.features.map((f: any) => f.geometry)
    : ["place", "county", "fws", "center"].includes(sel.type) ? shapes.features.filter((f: any) => f.properties.id !== sel.id && !String(f.properties.id).startsWith("other")).map((f: any) => f.geometry) : [];
  return plate({ shape: shape.geometry, neighbours, compare: cmp ? feature(others, cmp.id)?.geometry : null, width: 720, height: 250, fill: 0.66, count: 0 });
}
