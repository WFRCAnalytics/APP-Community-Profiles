// Each tab's topics (the strip at the top of its sheet) and the shape of each page, shared by the tabs and the loading screen, which
// draws the page the address names before the data has arrived.

export interface Sub { id: string; label: string }

// Business (BLS QCEW) covers counties, the state, the WFRC region and Morgan RPO only.
export const QCEW_TYPES = ["county", "state", "aog", "rpo"];

export function subsFor(tab: string, type = ""): Sub[] {
  switch (tab) {
    case "people": return [{ id: "age", label: "Age" }, { id: "households", label: "Households" }, { id: "diversity", label: "Diversity" }, { id: "language", label: "Language and health" }];
    case "housing": return [{ id: "supply", label: "Supply" }, { id: "cost", label: "Cost" }, { id: "affordability", label: "Affordability" }];
    case "economy": return [
      { id: "jobs", label: "Jobs" }, { id: "industries", label: "Industries" }, { id: "workforce", label: "Workforce" },
      { id: "income", label: "Income" }, { id: "poverty", label: "Poverty" },
      ...(QCEW_TYPES.includes(type) ? [{ id: "business", label: "Business" }] : []),
    ];
    case "around": return [{ id: "travel", label: "How people travel" }, { id: "flows", label: "Where they go" }, { id: "cars", label: "Cars and internet" }];
    default: return [];
  }
}

// The page's layout, for the loading screen: a grid of cards (its columns, rows and whether the first card takes both rows), or one
// panel (the Map, the indicator table). Most topic pages are the "lead" grid of app.css (.g.lead); the exceptions are listed here
// and must follow the topic files (topics/Commute.svelte, topics/Jobs.svelte).
export type Shape = { kind: "grid"; cols: string; rows: number; tall: boolean; n: number } | { kind: "map" } | { kind: "table" };
const LEAD: Shape = { kind: "grid", cols: "minmax(0,1.25fr) minmax(0,1fr)", rows: 2, tall: true, n: 3 };

export function pageShape(tab: string, sub: string, type = ""): Shape {
  if (tab === "map") return { kind: "map" };
  if (tab === "indicators") return { kind: "table" };
  if (tab === "around" && sub === "flows") return { kind: "grid", cols: "minmax(0,1.75fr) minmax(0,1fr)", rows: 2, tall: true, n: 3 };
  if (tab === "economy" && sub === "industries") return QCEW_TYPES.includes(type)
    ? { kind: "grid", cols: "repeat(3,minmax(0,1fr))", rows: 1, tall: false, n: 3 }
    : { kind: "grid", cols: "minmax(0,1fr) minmax(0,1fr)", rows: 1, tall: false, n: 2 };
  return LEAD;
}
