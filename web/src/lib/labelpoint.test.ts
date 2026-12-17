import { describe, expect, it } from "vitest";
import { labelPoint, labelPoints } from "./labelpoint";

const square = (x: number, y: number, w: number) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]];
const inside = (p: [number, number], ring: number[][]) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > p[1]) !== (ring[j][1] > p[1]) && p[0] < ((ring[j][0] - ring[i][0]) * (p[1] - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
};

describe("label point", () => {
  it("sits in the middle of a plain area", () => {
    const p = labelPoint({ type: "Polygon", coordinates: [square(0, 40, 2)] })!;
    expect(p.at[0]).toBeCloseTo(1, 2);
    expect(p.at[1]).toBeCloseTo(41, 2);
  });

  it("stays inside a crescent, where the centroid would fall outside", () => {
    // A C shape: its centroid lies in the notch.
    const c = [[0, 40], [3, 40], [3, 41], [1, 41], [1, 42], [3, 42], [3, 43], [0, 43], [0, 40]];
    const p = labelPoint({ type: "Polygon", coordinates: [c] })!;
    expect(inside(p.at, c)).toBe(true);
  });

  it("names a multipart area once, in its largest piece", () => {
    const big = square(0, 40, 2), island = square(5, 40, 0.2);
    const fc = labelPoints({ type: "FeatureCollection", features: [{ type: "Feature", properties: { id: "a", name: "Davis" }, geometry: { type: "MultiPolygon", coordinates: [[island], [big]] } }] });
    expect(fc.features).toHaveLength(1);
    expect(inside((fc.features[0].geometry as any).coordinates, big)).toBe(true);
  });

  it("ranks larger areas first and skips areas with no name or no shape", () => {
    const fc = labelPoints({ type: "FeatureCollection", features: [
      { type: "Feature", properties: { id: "s", name: "Small" }, geometry: { type: "Polygon", coordinates: [square(0, 40, 0.1)] } },
      { type: "Feature", properties: { id: "l", name: "Large" }, geometry: { type: "Polygon", coordinates: [square(2, 40, 1)] } },
      { type: "Feature", properties: { id: "n" }, geometry: { type: "Polygon", coordinates: [square(4, 40, 1)] } },
      { type: "Feature", properties: { id: "x", name: "Nowhere" }, geometry: null as any },
    ] });
    expect(fc.features.map((f) => f.properties!.name)).toEqual(["Small", "Large"]);
    expect(fc.features[1].properties!.rank).toBeLessThan(fc.features[0].properties!.rank);
  });
});
