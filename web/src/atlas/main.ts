// Entry for atlas.html. Loads the atlas data built by `uv run profiles atlas` (served from data/web/atlas/),
// then starts the atlas. The first version runs the prototype's code (legacy.js) unchanged on that data;
// it is being replaced by Svelte components one part at a time.
import "./atlas.css";
import * as d3 from "d3";
import JSZip from "jszip";
import { SELECTED } from "../lib/classes";
import { ATLAS_FLOW_RAMPS } from "./flowcolors";

const DATA_URL = new URL("data/web/atlas/", document.baseURI);

function block(id: string, text: string): void {
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = id;
  el.textContent = text;
  document.body.appendChild(el);
}

// A remembered theme is applied before anything draws; with none, the page follows the system (CSS prefers-color-scheme).
try { const th = localStorage.getItem("atlas-theme"); if (th === "dark" || th === "light") document.documentElement.dataset.theme = th; } catch { /* storage blocked: follow the system */ }

async function start(): Promise<void> {
  // flowmap.gl's default Teal flow colours, so the live commute map and its exports match.
  Object.assign(window, { d3, JSZip, ATLAS_FLOW: { ramps: ATLAS_FLOW_RAMPS, sel: SELECTED } });
  const [data, geo] = await Promise.all(
    ["data.json", "geo.json"].map(async (f) => {
      const r = await fetch(new URL(f, DATA_URL));
      if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
      return r.text();
    }),
  );
  block("cp-data", data);
  block("cp-geo", geo);
  await import("./legacy.js");
  // The MapLibre stage draws every view but the plot. It loads after the atlas so the page is usable while MapLibre starts.
  const { AtlasStage } = await import("./stage");
  const w = window as any, root = document.documentElement;
  const mode = (root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) as "light" | "dark";
  w.ATLAS_GL = new AtlasStage(document.querySelector("#mapgl") as HTMLElement, { places: w.GEO.places, counties: w.GEO.counties }, mode, {
    hover: (hit, e) => w.__atlasHover(hit, e),
    click: (id) => w.select(id),
  });
  w.glSync(true);
  // The PDF profile (same as the main app's Report button); its data engine and PDF code load on first use.
  w.ATLAS_PDF = async (r: import("./report").ReportRequest) => (await import("./report")).buildPdf(r);
}

start().catch((e: unknown) => {
  const box = document.querySelector("#dossier");
  if (box) box.innerHTML = `<p class="loading">The atlas data did not load (${String(e)}). Run <code>uv run profiles atlas</code> and reload.</p>`;
  console.error(e);
});
