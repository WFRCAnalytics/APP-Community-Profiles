// Colours and fonts for the PDF report. The PDF is drawn by react-pdf and cannot read CSS variables, so the app's light tokens
// (app.css) are written out as literal hex. The report is always light, whatever theme the reader is using. The face is the app's
// Overpass, as static .woff files bundled with the build, so a report renders the same offline.
import { Font } from "@react-pdf/renderer";
import ovRegular from "@fontsource/overpass/files/overpass-latin-400-normal.woff?url";
import ovItalic from "@fontsource/overpass/files/overpass-latin-400-italic.woff?url";
import ovMedium from "@fontsource/overpass/files/overpass-latin-500-normal.woff?url";
import ovSemibold from "@fontsource/overpass/files/overpass-latin-600-normal.woff?url";
import ovBold from "@fontsource/overpass/files/overpass-latin-700-normal.woff?url";
import ovHeavy from "@fontsource/overpass/files/overpass-latin-800-normal.woff?url";
import ovLight from "@fontsource/overpass/files/overpass-latin-300-normal.woff?url";
import ovBlack from "@fontsource/overpass/files/overpass-latin-900-normal.woff?url";

export const C = {
  ink: "#14232e",
  muted: "#56656e",
  faint: "#8b9a9f",
  border: "#dbe2e1",
  grid: "#e9eeed",
  panel: "#f1f5f4",
  // The basin frame of the app: the cover band and the headings.
  navy: "#10313f",
  frame: "#10313f",
  salt2: "#c4d1d4",
  brineOnFrame: "#ff9a8c",
  // Lake for the selected area, brine for the compared one, sage for every other area and reference lines.
  sel: "#1e5b8a",
  cmp: "#c2453d",
  sage: "#a4aea7",
  male: "#0072b2",
  female: "#cc79a7",
  white: "#ffffff",
  noData: "#dce0e3",
  amberBg: "#fff0d3",
  amberLine: "#efce86",
  amberInk: "#85560a",
} as const;

/** Each section's colour, from the Wasatch Choice palette (reference_wasatch-choice-colors), used only to find a section: its
 *  number, its figure numbers and its tab on the page edge. Charts keep the area colours above. */
export const SECTION_COLOR: Record<string, string> = {
  Overview: "#10313f", People: "#a62966", Households: "#e65937", Housing: "#e0901f", "Income and poverty": "#8e6bb8",
  Education: "#3d5a80", "Jobs and economy": "#116466", Commute: "#4c7a6b", Maps: "#7a8497", Appendix: "#56656e",
};
export const sectionColor = (section: string) => SECTION_COLOR[section] ?? C.frame;
/** The cover's accent: the area lit on the locator and the kicker above its name. */
export const AMBER = "#f2a03e";

/** Tones of one area's colour for the parts of a whole, strongest first (the app's 100 / 42 / 22 / 12 percent mixes with white). */
export function tones(hex: string, n: number): string[] {
  const steps = n <= 4 ? [1, 0.42, 0.22, 0.12] : Array.from({ length: n }, (_, i) => 1 - (0.88 * i) / (n - 1));
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  const mix = (c: number, t: number) => Math.round(255 + (c - 255) * t).toString(16).padStart(2, "0");
  return steps.slice(0, n).map((t) => `#${mix(r, t)}${mix(g, t)}${mix(b, t)}`);
}

export const RAMP = ["#FFFFCC", "#C2E699", "#78C679", "#31A354", "#006837"];
export const FLOW_RAMP = ["#78C679", "#31A354", "#006837", "#00441B"];

export const F = { display: "Overpass", body: "Overpass" } as const;

export const METHOD_STYLE: Record<string, { bg: string; ink: string; letter: string }> = {
  direct: { bg: "#e6ecea", ink: "#3c4d4f", letter: "P" },
  aggregated: { bg: "#e3edf5", ink: "#1e5b8a", letter: "A" },
  allocated: { bg: "#fbefd0", ink: "#85560a", letter: "E" },
  derived: { bg: "#fbefd0", ink: "#85560a", letter: "E" },
};

let registered = false;
export function registerFonts(): void {
  if (registered) return;
  registered = true;
  Font.register({
    family: F.body,
    fonts: [
      { src: ovRegular, fontWeight: 400 }, { src: ovItalic, fontWeight: 400, fontStyle: "italic" }, { src: ovMedium, fontWeight: 500 },
      { src: ovSemibold, fontWeight: 600 }, { src: ovBold, fontWeight: 700 }, { src: ovHeavy, fontWeight: 800 },
      { src: ovLight, fontWeight: 300 }, { src: ovBlack, fontWeight: 900 }, // section numbers; the cover's name
    ],
  });
  // Never split an area or category name across lines mid-word.
  Font.registerHyphenationCallback((word) => [word]);
}
