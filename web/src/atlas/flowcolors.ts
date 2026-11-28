// Commute flow colours: flowmap.gl's own default scheme, "Teal" (@flowmap.gl/data schemeTeal), fewest jobs to most. The live map passes
// the scheme by name, so flowmap.gl applies it (and reverses it in dark mode) as it does by default; the SVG and PNG exports use the same
// colours through window.ATLAS_FLOW. Green stays for the choropleth's meaning in the main app.
export const FLOW_SCHEME = "Teal";
const TEAL = ["#d1eeea", "#a8dbd9", "#85c4c9", "#68abb8", "#4f90a6", "#3b738f", "#2a5674"];
export const ATLAS_FLOW_RAMPS = { light: TEAL, dark: [...TEAL].reverse() };
