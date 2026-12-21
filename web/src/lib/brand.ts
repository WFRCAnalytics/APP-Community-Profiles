// The logo in the top bar. Every area shows the WFRC logo except the travel demand model region, which shows the model's own
// (WF-TDM brand, github.com/WFRCAnalytics/wf-tdm-brand): its color logo or its white one, whichever reads better on the bar.
export const TDM_ID = "tdm-tdm";

/** WCAG relative luminance of a "#rrggbb" color. */
export function luminance(hex: string): number {
  const c = hex.trim().replace("#", "");
  const v = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

/** WCAG contrast ratio between two "#rrggbb" colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// The ink of the color logo (its blue; the teal accent is lighter), and of the white one.
const COLOR_INK = "#3a5f92", WHITE_INK = "#ffffff";

/** Which of the two logos has more contrast with the bar's background color. */
export const logoOn = (bar: string): "white" | "color" => (contrast(WHITE_INK, bar) >= contrast(COLOR_INK, bar) ? "white" : "color");
