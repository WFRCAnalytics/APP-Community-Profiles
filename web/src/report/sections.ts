// What can go in a PDF report, and the presets. Kept apart from plan.ts (which pulls in the chart loaders) so the report panel can
// list the sections without loading any of the PDF code. report.test.ts checks that every page of plan.ts is listed here.
//
// The reader picks the sections and their order. The cover (the area, its key figures, how to read the report and a QR code to
// the live profile) always comes first, then the contents and sources when there is more than one section. The presets start
// from what WFRC's partners most often need: a two-page brief for a council meeting or a grant application, an economic
// development set, a housing set, and everything.

export interface SectionDef { id: string; label: string; group: string; pages: (o: "portrait" | "landscape", areas: number) => number }

const one = () => 1;
export const SECTIONS: SectionDef[] = [
  { id: "overview", label: "At a glance", group: "Overview", pages: one },
  { id: "people-age", label: "Age, sex and marital status", group: "People", pages: one },
  { id: "people-race", label: "Race, origin and moves", group: "People", pages: one },
  { id: "people-language", label: "Language and health", group: "People", pages: one },
  { id: "households", label: "Households and cars", group: "Households", pages: one },
  { id: "housing-stock", label: "Homes", group: "Housing", pages: one },
  { id: "housing-prices", label: "Rents, values and cost burden", group: "Housing", pages: one },
  { id: "income", label: "Income and poverty", group: "Income and poverty", pages: one },
  { id: "education", label: "Education", group: "Education", pages: one },
  { id: "jobs-workforce", label: "Workforce", group: "Jobs and economy", pages: one },
  { id: "jobs-industries", label: "Workers and employers", group: "Jobs and economy", pages: one },
  { id: "commute", label: "How people travel to work", group: "Commute", pages: one },
  { id: "commute-flows", label: "Where people commute", group: "Commute", pages: one },
  { id: "maps", label: "Neighborhood maps", group: "Maps", pages: (_o, areas) => 2 * areas },
  { id: "indicators", label: "Every indicator, as a table", group: "Appendix", pages: (o) => (o === "portrait" ? 2 : 3) },
];

export interface Preset { id: string; label: string; detail: string; sections: string[] }

export const PRESETS: Preset[] = [
  { id: "brief", label: "Two-page brief", detail: "The key figures, then the main charts on one page. For a council meeting or a grant application.", sections: ["overview"] },
  { id: "economy", label: "Economic development", detail: "Workforce, employers and wages, commute flows, income and housing costs.", sections: ["overview", "jobs-workforce", "jobs-industries", "commute-flows", "income", "housing-prices"] },
  { id: "housing", label: "Housing", detail: "Homes, rents and values, cost burden, households and income.", sections: ["overview", "housing-stock", "housing-prices", "households", "income"] },
  { id: "full", label: "Full profile", detail: "Every section, the neighborhood maps and the indicator table.", sections: SECTIONS.map((s) => s.id) },
];
export const DEFAULT_SECTIONS = PRESETS[0].sections;

/** Pages in a report of these sections: the cover, a contents page when there is more than one section, and each section's pages. */
export const pageCount = (ids: string[], o: "portrait" | "landscape", areas: number) =>
  1 + (ids.length > 1 ? 1 : 0) + ids.reduce((n, id) => n + (SECTIONS.find((s) => s.id === id)?.pages(o, areas) ?? 0), 0);
