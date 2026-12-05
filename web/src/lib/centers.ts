// Wasatch Choice centers and districts. The colours are WFRC's own: the renderer of CenterType on the
// WCV_Centers_and_Regional_Land_Uses layer (services1.arcgis.com/taguadKoI1XFwivx, FeatureServer/0). The WFRC brand file agrees on
// the four centers and has no colours for the retail, education and special districts, so the layer is the record.
import { dataUrl } from "./db";

export const CENTER_TYPES: { type: string; color: string; group: "Centers" | "Districts" }[] = [
  { type: "Metropolitan Center", color: "#a62966", group: "Centers" },
  { type: "Urban Center", color: "#e65937", group: "Centers" },
  { type: "City Center", color: "#f2a03e", group: "Centers" },
  { type: "Neighborhood Center", color: "#f8dc26", group: "Centers" },
  { type: "Employment District", color: "#f4abcd", group: "Districts" },
  { type: "Retail District", color: "#f4cacd", group: "Districts" },
  { type: "Industrial District", color: "#ded2e8", group: "Districts" },
  { type: "Education District", color: "#badad7", group: "Districts" },
  { type: "Special District", color: "#b2b2b2", group: "Districts" },
];
export const CENTER_SOURCE = "WFRC, Wasatch Choice Vision centers and regional land uses (WCV_Centers_and_Regional_Land_Uses)";

let cache: Promise<GeoJSON.FeatureCollection> | null = null;
export function centers(): Promise<GeoJSON.FeatureCollection> {
  cache ??= fetch(dataUrl("wfrc/centers.geojson")).then((r) => {
    if (!r.ok) throw new Error("No Wasatch Choice centers");
    return r.json();
  });
  return cache;
}
