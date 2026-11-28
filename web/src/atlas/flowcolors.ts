// The atlas's commute flow colours: the brick accent ramp, fewest jobs to most. Light mode deepens toward brick so thin flows read on a
// pale basemap; dark mode brightens toward peach so the busiest routes glow. Shared by the live map (stage.ts) and the SVG export.
export const ATLAS_FLOW_RAMPS = {
  light: ["#F6C9B4", "#EE9A74", "#E0663A", "#A8401C"],
  dark: ["#5A3A2C", "#9C4F2F", "#D9693B", "#FFB089"],
} as const;
